/**
 * Flat layouts (dielines) for four common box styles, from plain geometry.
 *
 * Everything is in millimetres, y points down, and the sheet starts at 0,0.
 * Sizes are INSIDE dimensions. The layouts are standard panel arrangements for
 * each style, so they suit quotes, mock-ups and learning; a production die for
 * a specific board and press needs the printer's own tooling rules.
 */

export const STYLES = ['rsc', 'straight-tuck-end', 'reverse-tuck-end', 'sleeve'] as const;
export type StyleId = (typeof STYLES)[number];

export interface StyleInfo {
  id: StyleId;
  name: string;
  family: 'corrugated' | 'folding carton';
  fefco?: string;
  summary: string;
}

export const STYLE_INFO: Record<StyleId, StyleInfo> = {
  rsc: {
    id: 'rsc',
    name: 'Regular slotted container',
    family: 'corrugated',
    fefco: '0201',
    summary: 'The standard shipping carton: four body panels, a glue flap, and slotted flaps top and bottom that meet in the middle.',
  },
  'straight-tuck-end': {
    id: 'straight-tuck-end',
    name: 'Straight tuck end carton',
    family: 'folding carton',
    summary: 'A folding carton whose lid and bottom both open from the back panel; both tuck flaps point the same way.',
  },
  'reverse-tuck-end': {
    id: 'reverse-tuck-end',
    name: 'Reverse tuck end carton',
    family: 'folding carton',
    summary: 'A folding carton whose lid opens from the back panel and whose bottom closes from the front panel, so the tucks point opposite ways.',
  },
  sleeve: {
    id: 'sleeve',
    name: 'Sleeve',
    family: 'folding carton',
    summary: 'Four panels and a glue flap, open at both ends. It slides over a tray or wraps a product.',
  },
};

type Point = [number, number];
type Polyline = Point[];

export interface DielineInput {
  style: StyleId;
  /** Inside length (front panel), mm. */
  length: number;
  /** Inside width (side panel), mm. */
  width: number;
  /** Inside height, mm. */
  height: number;
  /** Board thickness in mm. Sets the slot width on a corrugated box. */
  caliper?: number;
  /** Glue flap width in mm. */
  glue?: number;
  /** Tuck flap depth in mm (tuck end styles). */
  tuck?: number;
}

export interface Dieline {
  style: StyleId;
  inside: { length: number; width: number; height: number };
  flat: { width: number; height: number };
  /** Lines to cut. */
  cuts: Polyline[];
  /** Lines to score and fold. */
  creases: Polyline[];
  cutLengthMm: number;
  creaseLengthMm: number;
  svg: string;
}

export const LIMITS = { min: 10, max: 2000 };

const pathLength = (lines: Polyline[]): number =>
  lines.reduce(
    (sum, line) =>
      sum + line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1]), 0),
    0,
  );

const f2 = (n: number) => String(Math.round(n * 100) / 100);

function toSvg(style: StyleId, flat: { width: number; height: number }, cuts: Polyline[], creases: Polyline[]): string {
  const margin = 10;
  const d = (lines: Polyline[]) =>
    lines.map((l) => 'M' + l.map((p) => `${f2(p[0])} ${f2(p[1])}`).join(' L')).join(' ');
  const w = flat.width + margin * 2;
  const h = flat.height + margin * 2;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${f2(w)}mm" height="${f2(h)}mm" viewBox="0 0 ${f2(w)} ${f2(h)}">`,
    `<title>${STYLE_INFO[style].name} dieline</title>`,
    `<desc>Millimetres, 1 unit = 1 mm. Red solid = cut. Blue dashed = crease.</desc>`,
    `<g transform="translate(${margin} ${margin})" fill="none" stroke-linejoin="round" stroke-linecap="round">`,
    `<path id="cut" d="${d(cuts)}" stroke="#e4002b" stroke-width="0.35"/>`,
    `<path id="crease" d="${d(creases)}" stroke="#0072ce" stroke-width="0.35" stroke-dasharray="4 2"/>`,
    `</g>`,
    `</svg>`,
  ].join('\n');
}

/** x positions of the four body panels: front, side, back, side. */
function panelEdges(length: number, width: number, glue: number): number[] {
  return [glue, glue + length, glue + length + width, glue + 2 * length + width, glue + 2 * length + 2 * width];
}

/** Glue flap hinged at x = glue, with both outer corners bevelled. */
function glueFlap(glue: number, top: number, bottom: number): Polyline {
  const bevel = Math.min(6, (bottom - top) / 4, glue / 2);
  return [
    [glue, top],
    [0, top + bevel],
    [0, bottom - bevel],
    [glue, bottom],
  ];
}

function rsc(L: number, W: number, H: number, caliper: number, glue: number): { cuts: Polyline[]; creases: Polyline[]; flat: Dieline['flat'] } {
  const xs = panelEdges(L, W, glue);
  const right = xs[4]!;
  const flap = W / 2;
  const slot = Math.max(3, 2 * caliper);
  const top = flap;
  const bottom = flap + H;
  const total = 2 * flap + H;

  const cuts: Polyline[] = [glueFlap(glue, top, bottom), [[right, top], [right, bottom]]];
  for (let i = 0; i < 4; i++) {
    const a = xs[i]! + slot / 2;
    const b = i === 3 ? right : xs[i + 1]! - slot / 2;
    cuts.push([[a, top], [a, 0], [b, 0], [b, top]]);
    cuts.push([[a, bottom], [a, total], [b, total], [b, bottom]]);
  }
  const creases: Polyline[] = [
    ...[0, 1, 2, 3].map((i): Polyline => [[xs[i]!, top], [xs[i]!, bottom]]),
    [[glue, top], [right, top]],
    [[glue, bottom], [right, bottom]],
  ];
  return { cuts, creases, flat: { width: right, height: total } };
}

function tuckEnd(
  L: number,
  W: number,
  H: number,
  glue: number,
  tuck: number,
  reverse: boolean,
): { cuts: Polyline[]; creases: Polyline[]; flat: Dieline['flat'] } {
  const xs = panelEdges(L, W, glue);
  const right = xs[4]!;
  const lid = W;
  const dust = W / 2;
  const top = lid + tuck;
  const bottom = top + H;
  const total = bottom + lid + tuck;
  const cuts: Polyline[] = [glueFlap(glue, top, bottom), [[right, top], [right, bottom]]];
  const creases: Polyline[] = [0, 1, 2, 3].map((i): Polyline => [[xs[i]!, top], [xs[i]!, bottom]]);

  /** A lid and tuck flap above (dir -1) or below (dir +1) the body edge at y. */
  const closure = (panel: number, y: number, dir: 1 | -1) => {
    const a = xs[panel]!;
    const b = xs[panel + 1]!;
    const hinge2 = y + dir * lid;
    const inset = 1.5;
    const bevel = Math.min(tuck * 0.6, 8);
    cuts.push([[a, y], [a, hinge2]], [[b, y], [b, hinge2]]);
    cuts.push([[a + inset, hinge2], [a + inset + bevel, hinge2 + dir * tuck], [b - inset - bevel, hinge2 + dir * tuck], [b - inset, hinge2]]);
    creases.push([[a, y], [b, y]], [[a, hinge2], [b, hinge2]]);
  };
  /** A dust flap on a side panel. */
  const dustFlap = (panel: number, y: number, dir: 1 | -1) => {
    const a = xs[panel]!;
    const b = xs[panel + 1]!;
    cuts.push([[a, y], [a + 3, y + dir * dust], [b - 3, y + dir * dust], [b, y]]);
    creases.push([[a, y], [b, y]]);
  };

  const topPanel = 2;
  const bottomPanel = reverse ? 0 : 2;
  for (const [y, dir, panel] of [[top, -1, topPanel], [bottom, 1, bottomPanel]] as const) {
    closure(panel, y, dir);
    // The other long panel ends in a plain cut edge.
    const plain = panel === 2 ? 0 : 2;
    cuts.push([[xs[plain]!, y], [xs[plain + 1]!, y]]);
    dustFlap(1, y, dir);
    dustFlap(3, y, dir);
  }
  return { cuts, creases, flat: { width: right, height: total } };
}

function sleeve(L: number, W: number, H: number, glue: number): { cuts: Polyline[]; creases: Polyline[]; flat: Dieline['flat'] } {
  const xs = panelEdges(L, W, glue);
  const right = xs[4]!;
  return {
    cuts: [glueFlap(glue, 0, H), [[glue, 0], [right, 0]], [[glue, H], [right, H]], [[right, 0], [right, H]]],
    creases: [0, 1, 2, 3].map((i): Polyline => [[xs[i]!, 0], [xs[i]!, H]]),
    flat: { width: right, height: H },
  };
}

/** Draw one dieline. Throws RangeError for a size that cannot be drawn. */
export function makeDieline(input: DielineInput): Dieline {
  const { style, length, width, height } = input;
  for (const [name, v] of [['length', length], ['width', width], ['height', height]] as const) {
    if (!Number.isFinite(v) || v < LIMITS.min || v > LIMITS.max) {
      throw new RangeError(`${name} must be between ${LIMITS.min} and ${LIMITS.max} mm`);
    }
  }
  const caliper = input.caliper ?? (STYLE_INFO[style].family === 'corrugated' ? 3 : 0.4);
  const glue = input.glue ?? (STYLE_INFO[style].family === 'corrugated' ? 35 : 15);
  const tuck = Math.min(input.tuck ?? 15, width);

  const layout =
    style === 'rsc'
      ? rsc(length, width, height, caliper, glue)
      : style === 'sleeve'
        ? sleeve(length, width, height, glue)
        : tuckEnd(length, width, height, glue, tuck, style === 'reverse-tuck-end');

  return {
    style,
    inside: { length, width, height },
    flat: layout.flat,
    cuts: layout.cuts,
    creases: layout.creases,
    cutLengthMm: pathLength(layout.cuts),
    creaseLengthMm: pathLength(layout.creases),
    svg: toSvg(style, layout.flat, layout.cuts, layout.creases),
  };
}
