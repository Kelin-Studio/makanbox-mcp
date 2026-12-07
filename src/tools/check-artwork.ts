import { readFile, stat } from 'node:fs/promises';
import { ToolError, needNum, num, round, str } from '../lib/args.js';
import { readImageInfo, type ColourMode, type ImageInfo } from '../lib/image-header.js';
import { PURE, type Tool } from './types.js';

const BLOCK_DPI = 150;
const MAX_READ_BYTES = 200 * 1024 * 1024;

interface Finding {
  level: 'block' | 'warn' | 'pass';
  message: string;
}

/** Judge an image against the panel it will print on. Pure: no file access. */
export function judgeArtwork(
  info: ImageInfo,
  panelWidthMm: number,
  panelHeightMm: number,
  opts: { bleedMm: number; safeMm: number; targetDpi: number; fileBytes?: number },
) {
  const findings: Finding[] = [];
  const fullW = panelWidthMm + 2 * opts.bleedMm;
  const fullH = panelHeightMm + 2 * opts.bleedMm;
  const wantAspect = fullW / fullH;

  let effectiveDpi: number | undefined;
  if (info.widthPx && info.heightPx) {
    effectiveDpi = Math.min(info.widthPx / (fullW / 25.4), info.heightPx / (fullH / 25.4));
    const needW = Math.ceil((fullW / 25.4) * opts.targetDpi);
    const needH = Math.ceil((fullH / 25.4) * opts.targetDpi);
    if (effectiveDpi < BLOCK_DPI) {
      findings.push({ level: 'block', message: `Resolution is ${Math.round(effectiveDpi)} dpi at print size. Under ${BLOCK_DPI} dpi prints visibly soft. Supply at least ${needW} x ${needH} px.` });
    } else if (effectiveDpi < opts.targetDpi) {
      findings.push({ level: 'warn', message: `Resolution is ${Math.round(effectiveDpi)} dpi at print size, below the ${opts.targetDpi} dpi target. Fine for large flat artwork, soft for fine detail. ${needW} x ${needH} px reaches ${opts.targetDpi}.` });
    } else {
      findings.push({ level: 'pass', message: `Resolution is ${Math.round(effectiveDpi)} dpi at print size.` });
    }
  } else if (info.format === 'svg') {
    findings.push({ level: 'pass', message: 'Vector artwork has no resolution limit. Convert text to outlines and embed or outline any fonts.' });
  }

  if (info.aspect !== undefined) {
    const off = Math.abs(info.aspect / wantAspect - 1);
    if (off > 0.02) {
      findings.push({ level: 'warn', message: `Proportions are ${round(info.aspect, 3)}:1 but the panel with ${opts.bleedMm} mm bleed is ${round(wantAspect, 3)}:1 (${round(fullW, 1)} x ${round(fullH, 1)} mm). The file will be stretched, cropped or padded to fit.` });
    } else {
      findings.push({ level: 'pass', message: `Proportions match the panel with ${opts.bleedMm} mm bleed.` });
    }
  }

  if (info.physicalMm) {
    const { width, height } = info.physicalMm;
    if (width + 0.5 < fullW || height + 0.5 < fullH) {
      findings.push({ level: 'block', message: `The SVG is ${round(width, 1)} x ${round(height, 1)} mm, smaller than the ${round(fullW, 1)} x ${round(fullH, 1)} mm needed with bleed.` });
    }
  }

  const mode: ColourMode = info.colourMode;
  if (mode === 'RGB') findings.push({ level: 'warn', message: 'RGB file. Print converts to CMYK, and bright blues, greens and oranges shift. Convert to CMYK first to see the result.' });
  if (mode === 'Indexed') findings.push({ level: 'warn', message: 'Indexed colour (palette) image. Convert to RGB or CMYK to avoid banding.' });
  if (mode === 'CMYK') findings.push({ level: 'pass', message: 'CMYK file.' });

  if (info.declaredDpi !== undefined && effectiveDpi !== undefined && info.declaredDpi >= 250 && effectiveDpi < BLOCK_DPI) {
    findings.push({ level: 'warn', message: `The file says ${info.declaredDpi} dpi, but that does not match its pixel count at print size. Trust the ${Math.round(effectiveDpi)} dpi figure.` });
  }
  if (opts.fileBytes !== undefined && opts.fileBytes > 50 * 1024 * 1024) {
    findings.push({ level: 'warn', message: `File is ${round(opts.fileBytes / 1048576, 0)} MB. Many upload forms stop at 25 to 50 MB.` });
  }

  const verdict = findings.some((f) => f.level === 'block') ? 'blocked' : findings.some((f) => f.level === 'warn') ? 'warnings' : 'ready';
  return {
    verdict,
    effective_dpi: effectiveDpi === undefined ? null : Math.round(effectiveDpi),
    findings,
    panel_with_bleed_mm: { width: round(fullW, 1), height: round(fullH, 1) },
    safe_area_mm: {
      width: round(panelWidthMm - 2 * opts.safeMm, 1),
      height: round(panelHeightMm - 2 * opts.safeMm, 1),
      note: `Keep logos and text inside this area, ${opts.safeMm} mm in from the trim edge. This check cannot see inside the image, so it does not test it.`,
    },
  };
}

export const checkArtworkTool: Tool = {
  name: 'check_artwork',
  title: 'Check artwork for print',
  description:
    'Check a local PNG, JPEG or SVG file against the box panel it will print on: resolution at print size, proportions with bleed, colour mode (RGB or CMYK) and file size. Give the panel size in mm (from make_dieline, or the printable face). Reads only the file header on this computer; nothing is uploaded. Returns ready, warnings or blocked, with reasons.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'Path to a PNG, JPEG or SVG file on this computer.' },
      panel_width_mm: { type: 'number', minimum: 5, maximum: 3000, description: 'Trim width of the panel the art covers.' },
      panel_height_mm: { type: 'number', minimum: 5, maximum: 3000, description: 'Trim height of the panel the art covers.' },
      bleed_mm: { type: 'number', minimum: 0, maximum: 20, description: 'Bleed on each edge. Default 3.' },
      safe_zone_mm: { type: 'number', minimum: 0, maximum: 30, description: 'Safe margin inside the trim. Default 4.' },
      target_dpi: { type: 'number', minimum: 72, maximum: 1200, description: 'Resolution you want. Default 300.' },
    },
    required: ['path', 'panel_width_mm', 'panel_height_mm'],
    additionalProperties: false,
  },
  annotations: { title: 'Check artwork for print', ...PURE },
  async run(args) {
    const path = str(args, 'path', { max: 1000 });
    if (!path) throw new ToolError('path is required');
    let fileBytes: number;
    try {
      fileBytes = (await stat(path)).size;
    } catch {
      throw new ToolError(`Cannot read ${path}. Check the path and that the file exists.`);
    }
    if (fileBytes > MAX_READ_BYTES) throw new ToolError('That file is over 200 MB.');
    const bytes = new Uint8Array(await readFile(path));
    const info = readImageInfo(bytes);
    if (!info) {
      throw new ToolError('Not a PNG, JPEG or SVG file. For PDF or AI artwork, export a PNG, JPEG or SVG of each panel first.');
    }
    return {
      file: path,
      format: info.format,
      colour_mode: info.colourMode,
      size_px: info.widthPx && info.heightPx ? { width: info.widthPx, height: info.heightPx } : null,
      declared_dpi: info.declaredDpi ?? null,
      ...judgeArtwork(info, needNum(args, 'panel_width_mm'), needNum(args, 'panel_height_mm'), {
        bleedMm: num(args, 'bleed_mm', { min: 0, max: 20 }) ?? 3,
        safeMm: num(args, 'safe_zone_mm', { min: 0, max: 30 }) ?? 4,
        targetDpi: num(args, 'target_dpi', { min: 72, max: 1200 }) ?? 300,
        fileBytes,
      }),
    };
  },
};
