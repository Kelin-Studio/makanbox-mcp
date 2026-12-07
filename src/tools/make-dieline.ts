import { ToolError, needNum, needOneOf, num, round } from '../lib/args.js';
import { LIMITS, STYLES, STYLE_INFO, makeDieline, type Dieline } from '../lib/dieline.js';
import { PURE, type Tool } from './types.js';

export const makeDielineTool: Tool = {
  name: 'make_dieline',
  title: 'Make a box dieline',
  description:
    'Draw the flat layout (dieline) of a standard box at an exact inside size in millimetres. Styles: rsc (FEFCO 0201 shipping carton), straight-tuck-end, reverse-tuck-end, sleeve. Returns an SVG (red cut lines, blue dashed creases), the flat sheet size and cut and crease lengths. Standard geometry for quotes and mock-ups; ask the printer for their die rules before production.',
  inputSchema: {
    type: 'object',
    properties: {
      style: { type: 'string', enum: [...STYLES], description: 'Box style.' },
      length_mm: { type: 'number', minimum: LIMITS.min, maximum: LIMITS.max, description: 'Inside length (front panel).' },
      width_mm: { type: 'number', minimum: LIMITS.min, maximum: LIMITS.max, description: 'Inside width (side panel).' },
      height_mm: { type: 'number', minimum: LIMITS.min, maximum: LIMITS.max, description: 'Inside height.' },
      caliper_mm: { type: 'number', minimum: 0.1, maximum: 12, description: 'Board thickness. Sets the slot width on corrugated styles. Default 3 for corrugated, 0.4 for cartons.' },
      glue_flap_mm: { type: 'number', minimum: 5, maximum: 80, description: 'Glue flap width. Default 35 corrugated, 15 carton.' },
      tuck_mm: { type: 'number', minimum: 5, maximum: 60, description: 'Tuck flap depth on tuck end styles. Default 15.' },
    },
    required: ['style', 'length_mm', 'width_mm', 'height_mm'],
    additionalProperties: false,
  },
  annotations: { title: 'Make a box dieline', ...PURE },
  run(args) {
    const style = needOneOf(args, 'style', STYLES);
    let dieline: Dieline;
    try {
      dieline = makeDieline({
        style,
        length: needNum(args, 'length_mm'),
        width: needNum(args, 'width_mm'),
        height: needNum(args, 'height_mm'),
        caliper: num(args, 'caliper_mm', { min: 0.1, max: 12 }),
        glue: num(args, 'glue_flap_mm', { min: 5, max: 80 }),
        tuck: num(args, 'tuck_mm', { min: 5, max: 60 }),
      });
    } catch (e) {
      if (e instanceof RangeError) throw new ToolError(e.message);
      throw e;
    }
    const info = STYLE_INFO[style];
    return {
      style,
      name: info.name,
      fefco: info.fefco ?? null,
      inside_mm: dieline.inside,
      flat_sheet_mm: { width: round(dieline.flat.width, 1), height: round(dieline.flat.height, 1) },
      cut_length_m: round(dieline.cutLengthMm / 1000, 3),
      crease_length_m: round(dieline.creaseLengthMm / 1000, 3),
      cut_lines: dieline.cuts.length,
      crease_lines: dieline.creases.length,
      svg: dieline.svg,
    };
  },
};
