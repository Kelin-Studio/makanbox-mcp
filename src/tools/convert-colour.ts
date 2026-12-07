import { ToolError, round, str } from '../lib/args.js';
import { cmykToRgb, parseHex, rgbToCmyk, rgbToHsl, toHex, totalInk, type Cmyk, type Rgb } from '../lib/colour.js';
import { PURE, type Tool } from './types.js';

function readTuple(value: unknown, key: string, length: number, max: number): number[] {
  if (!Array.isArray(value) || value.length !== length) throw new ToolError(`${key} must be a list of ${length} numbers`);
  return value.map((v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > max) throw new ToolError(`${key} values must be between 0 and ${max}`);
    return n;
  });
}

export const convertColourTool: Tool = {
  name: 'convert_colour',
  title: 'Convert colours for print',
  description:
    'Convert one colour between hex, RGB, CMYK and HSL, and report total ink coverage. Give exactly one of hex, rgb (0 to 255) or cmyk (0 to 100). The CMYK result is a plain device estimate with no colour profile: use it for a first look, and ask the printer for a proof of brand colours.',
  inputSchema: {
    type: 'object',
    properties: {
      hex: { type: 'string', description: 'For example #E4002B or E02.' },
      rgb: { type: 'array', items: { type: 'number', minimum: 0, maximum: 255 }, minItems: 3, maxItems: 3 },
      cmyk: { type: 'array', items: { type: 'number', minimum: 0, maximum: 100 }, minItems: 4, maxItems: 4, description: 'Percentages: cyan, magenta, yellow, black.' },
    },
    additionalProperties: false,
  },
  annotations: { title: 'Convert colours for print', ...PURE },
  run(args) {
    const given = ['hex', 'rgb', 'cmyk'].filter((k) => args[k] !== undefined);
    if (given.length !== 1) throw new ToolError('Give exactly one of hex, rgb or cmyk');

    let rgb: Rgb;
    let cmyk: Cmyk;
    const hex = str(args, 'hex');
    if (hex !== undefined) {
      const parsed = parseHex(hex);
      if (!parsed) throw new ToolError('hex must look like #E4002B or #E02');
      rgb = parsed;
      cmyk = rgbToCmyk(rgb);
    } else if (args.rgb !== undefined) {
      rgb = readTuple(args.rgb, 'rgb', 3, 255) as Rgb;
      cmyk = rgbToCmyk(rgb);
    } else {
      cmyk = readTuple(args.cmyk, 'cmyk', 4, 100) as Cmyk;
      rgb = cmykToRgb(cmyk);
    }

    const ink = totalInk(cmyk);
    const notes = ['CMYK here is a device estimate with no ICC profile; a press will print it differently.'];
    if (ink > 300) notes.push(`Total ink is ${round(ink, 0)} percent. Many printers cap it at 240 to 320 percent: ask yours.`);
    if (cmyk[3] >= 95 && cmyk[0] + cmyk[1] + cmyk[2] < 30) notes.push('Near-black made mostly of K. Fine for text; large areas often use a richer black, so ask your printer for theirs.');
    return {
      hex: toHex(rgb),
      rgb: rgb.map((v) => Math.round(v)),
      cmyk: cmyk.map((v) => round(v, 1)),
      hsl: rgbToHsl(rgb).map((v) => round(v, 1)),
      total_ink_percent: round(ink, 1),
      notes,
    };
  },
};
