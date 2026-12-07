import { ToolError, needOneOf, num, round } from '../lib/args.js';
import { PURE, type Tool } from './types.js';

const SHAPES = ['box', 'cylinder'] as const;
const ML_PER_US_FL_OZ = 29.5735;
const ML_PER_METRIC_CUP = 250;

export const containerVolumeTool: Tool = {
  name: 'container_volume',
  title: 'Food container volume and portions',
  description:
    'Volume of a food box or round tub from its inside size, how much it holds at a fill level, and how many portions of a given size that is. Or the reverse: give target_ml and a height, and get the inside size that holds it. Sizes in mm, volumes in millilitres.',
  inputSchema: {
    type: 'object',
    properties: {
      shape: { type: 'string', enum: [...SHAPES] },
      length_mm: { type: 'number', minimum: 5, maximum: 2000, description: 'Box inside length.' },
      width_mm: { type: 'number', minimum: 5, maximum: 2000, description: 'Box inside width.' },
      diameter_mm: { type: 'number', minimum: 5, maximum: 2000, description: 'Tub inside diameter.' },
      height_mm: { type: 'number', minimum: 5, maximum: 2000, description: 'Inside height.' },
      fill_pct: { type: 'number', minimum: 10, maximum: 100, description: 'How full the container is filled. Default 90, leaving headspace.' },
      portion_ml: { type: 'number', minimum: 1, maximum: 5000, description: 'Size of one portion, to count portions.' },
      target_ml: { type: 'number', minimum: 1, maximum: 1000000, description: 'Reverse mode: the volume to hold at the fill level. Needs height_mm.' },
      aspect: { type: 'number', minimum: 0.2, maximum: 5, description: 'Reverse mode, box: length divided by width. Default 1 (square).' },
    },
    required: ['shape', 'height_mm'],
    additionalProperties: false,
  },
  annotations: { title: 'Food container volume and portions', ...PURE },
  run(args) {
    const shape = needOneOf(args, 'shape', SHAPES);
    const height = num(args, 'height_mm', { min: 5, max: 2000 });
    if (height === undefined) throw new ToolError('height_mm is required');
    const fill = (num(args, 'fill_pct', { min: 10, max: 100 }) ?? 90) / 100;
    const portion = num(args, 'portion_ml', { min: 1, max: 5000 });
    const target = num(args, 'target_ml', { min: 1, max: 1_000_000 });

    let length = num(args, 'length_mm', { min: 5, max: 2000 });
    let width = num(args, 'width_mm', { min: 5, max: 2000 });
    let diameter = num(args, 'diameter_mm', { min: 5, max: 2000 });

    if (target !== undefined) {
      // Footprint in mm2 that holds the target at this fill level: ml = cm3 = mm3 / 1000.
      const area = (target * 1000) / (fill * height);
      if (shape === 'cylinder') {
        diameter = Math.sqrt((4 * area) / Math.PI);
      } else {
        const aspect = num(args, 'aspect', { min: 0.2, max: 5 }) ?? 1;
        length = Math.sqrt(area * aspect);
        width = area / length;
      }
    }

    let footprint: number;
    if (shape === 'cylinder') {
      if (diameter === undefined) throw new ToolError('diameter_mm is required for a cylinder (or give target_ml)');
      footprint = (Math.PI * diameter ** 2) / 4;
    } else {
      if (length === undefined || width === undefined) throw new ToolError('length_mm and width_mm are required for a box (or give target_ml)');
      footprint = length * width;
    }

    const brim = (footprint * height) / 1000;
    const usable = brim * fill;
    return {
      shape,
      inside_mm: shape === 'cylinder' ? { diameter: round(diameter!, 1), height } : { length: round(length!, 1), width: round(width!, 1), height },
      brim_volume_ml: round(brim, 0),
      fill_pct: round(fill * 100, 0),
      usable_volume_ml: round(usable, 0),
      usable_litres: round(usable / 1000, 3),
      usable_us_fl_oz: round(usable / ML_PER_US_FL_OZ, 1),
      usable_metric_cups: round(usable / ML_PER_METRIC_CUP, 2),
      portions: portion === undefined ? null : Math.floor(usable / portion),
      note: 'Volume is the empty space inside. Real fill depends on the food: it settles, leaves gaps, and a lid or liner takes some height.',
    };
  },
};
