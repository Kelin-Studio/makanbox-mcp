import { ToolError, needNum, needOneOf, num, round } from '../lib/args.js';
import { PURE, type Tool } from './types.js';

const KINDS = ['cake', 'item_grid'] as const;

export const foodBoxSizeTool: Tool = {
  name: 'food_box_size',
  title: 'Size a box for food',
  description:
    'Inside box size for food. kind=cake: a cake of a given width (round diameter or square side) and height on a cake board, with clearance around it. kind=item_grid: a tray of identical items (pastries, kuih, cookies, mooncakes) in columns and rows with gaps. Returns the inside length, width and height in mm to give to make_dieline. Rules of thumb with adjustable clearances.',
  inputSchema: {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: [...KINDS] },
      cake_size_mm: { type: 'number', minimum: 30, maximum: 1000, description: 'cake: diameter of a round cake or side of a square one.' },
      cake_height_mm: { type: 'number', minimum: 10, maximum: 600, description: 'cake: height of the cake.' },
      board_mm: { type: 'number', minimum: 0, maximum: 50, description: 'cake: cake board thickness. Default 10.' },
      item_length_mm: { type: 'number', minimum: 5, maximum: 500, description: 'item_grid: one item, length.' },
      item_width_mm: { type: 'number', minimum: 5, maximum: 500, description: 'item_grid: one item, width.' },
      item_height_mm: { type: 'number', minimum: 3, maximum: 300, description: 'item_grid: one item, height.' },
      columns: { type: 'integer', minimum: 1, maximum: 50, description: 'item_grid: items along the length.' },
      rows: { type: 'integer', minimum: 1, maximum: 50, description: 'item_grid: items along the width.' },
      gap_mm: { type: 'number', minimum: 0, maximum: 50, description: 'item_grid: space between items. Default 5.' },
      clearance_mm: { type: 'number', minimum: 0, maximum: 60, description: 'Space between the food and each side wall. Default 12.5 for cake, 5 for items.' },
      headroom_mm: { type: 'number', minimum: 0, maximum: 100, description: 'Space between the top of the food and the lid. Default 25 for cake, 5 for items.' },
    },
    required: ['kind'],
    additionalProperties: false,
  },
  annotations: { title: 'Size a box for food', ...PURE },
  run(args) {
    const kind = needOneOf(args, 'kind', KINDS);
    let length: number;
    let width: number;
    let height: number;
    let basis: string;

    if (kind === 'cake') {
      const size = needNum(args, 'cake_size_mm', { min: 30, max: 1000 });
      const cakeHeight = needNum(args, 'cake_height_mm', { min: 10, max: 600 });
      const board = num(args, 'board_mm', { min: 0, max: 50 }) ?? 10;
      const clear = num(args, 'clearance_mm', { min: 0, max: 60 }) ?? 12.5;
      const head = num(args, 'headroom_mm', { min: 0, max: 100 }) ?? 25;
      length = width = size + 2 * clear;
      height = cakeHeight + board + head;
      basis = `${size} mm cake + ${clear} mm clearance each side; ${cakeHeight} mm cake + ${board} mm board + ${head} mm headroom`;
    } else {
      const il = needNum(args, 'item_length_mm', { min: 5, max: 500 });
      const iw = needNum(args, 'item_width_mm', { min: 5, max: 500 });
      const ih = needNum(args, 'item_height_mm', { min: 3, max: 300 });
      const cols = needNum(args, 'columns', { min: 1, max: 50, int: true });
      const rows = needNum(args, 'rows', { min: 1, max: 50, int: true });
      const gap = num(args, 'gap_mm', { min: 0, max: 50 }) ?? 5;
      const clear = num(args, 'clearance_mm', { min: 0, max: 60 }) ?? 5;
      const head = num(args, 'headroom_mm', { min: 0, max: 100 }) ?? 5;
      length = cols * il + (cols - 1) * gap + 2 * clear;
      width = rows * iw + (rows - 1) * gap + 2 * clear;
      height = ih + head;
      basis = `${cols} x ${rows} items of ${il} x ${iw} x ${ih} mm, ${gap} mm gaps, ${clear} mm clearance, ${head} mm headroom`;
    }
    if (length > 2000 || width > 2000 || height > 2000) throw new ToolError('That comes to more than 2000 mm in one direction.');

    return {
      kind,
      inside_mm: { length: round(length, 1), width: round(width, 1), height: round(height, 1) },
      volume_ml: round((length * width * height) / 1000, 0),
      basis,
      next: 'Pass inside_mm to make_dieline to draw the flat layout.',
    };
  },
};
