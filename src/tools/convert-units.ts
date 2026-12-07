import { needNum, needOneOf, num, round } from '../lib/args.js';
import { convertLength, UNITS } from '../lib/units.js';
import { PURE, type Tool } from './types.js';

export const convertUnitsTool: Tool = {
  name: 'convert_units',
  title: 'Convert print units',
  description:
    'Convert a length between mm, cm, m, inches, points, picas and pixels. Pixels need a resolution in dpi (default 300). Use it for bleed, trim and artwork sizes.',
  inputSchema: {
    type: 'object',
    properties: {
      value: { type: 'number', description: 'The length to convert.' },
      from: { type: 'string', enum: [...UNITS] },
      to: { type: 'string', enum: [...UNITS] },
      dpi: { type: 'number', minimum: 1, maximum: 5000, description: 'Pixels per inch, used only when from or to is px. Default 300.' },
    },
    required: ['value', 'from', 'to'],
    additionalProperties: false,
  },
  annotations: { title: 'Convert print units', ...PURE },
  run(args) {
    const value = needNum(args, 'value');
    const from = needOneOf(args, 'from', UNITS);
    const to = needOneOf(args, 'to', UNITS);
    const dpi = num(args, 'dpi', { min: 1, max: 5000 }) ?? 300;
    return { value, from, to, dpi, result: round(convertLength(value, from, to, dpi), 4) };
  },
};
