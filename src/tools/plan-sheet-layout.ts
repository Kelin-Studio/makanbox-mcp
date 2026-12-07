import { ToolError, needNum, num, round, str } from '../lib/args.js';
import { SHEET_PRESETS, bestLayout, sheetsNeeded } from '../lib/sheet-layout.js';
import { PURE, type Tool } from './types.js';

export const planSheetLayoutTool: Tool = {
  name: 'plan_sheet_layout',
  title: 'Plan blanks on a press sheet',
  description:
    'Work out how many flat box blanks fit on a press sheet (turning them 90 degrees if that fits more), the board wasted, and for a quantity the sheets to buy and their weight. Give the blank size from make_dieline (flat_sheet_mm). Sheet presets: 720x1020, B1, SRA1, A1, 31x43in, or pass sheet_width_mm and sheet_height_mm. Simple grid layout; a printer may nest tighter.',
  inputSchema: {
    type: 'object',
    properties: {
      blank_width_mm: { type: 'number', minimum: 1, maximum: 3000 },
      blank_height_mm: { type: 'number', minimum: 1, maximum: 3000 },
      sheet: { type: 'string', enum: Object.keys(SHEET_PRESETS), description: 'A sheet preset. Default 720x1020.' },
      sheet_width_mm: { type: 'number', minimum: 50, maximum: 5000 },
      sheet_height_mm: { type: 'number', minimum: 50, maximum: 5000 },
      margin_mm: { type: 'number', minimum: 0, maximum: 100, description: 'Unusable margin on every edge. Default 10.' },
      gap_mm: { type: 'number', minimum: 0, maximum: 50, description: 'Space between blanks. Default 3.' },
      quantity: { type: 'integer', minimum: 1, maximum: 10000000, description: 'Boxes needed. Optional.' },
      spoilage_pct: { type: 'number', minimum: 0, maximum: 100, description: 'Extra sheets for spoilage. Default 5.' },
      makeready_sheets: { type: 'integer', minimum: 0, maximum: 5000, description: 'Sheets used to set up the press. Default 0.' },
      gsm: { type: 'number', minimum: 20, maximum: 2000, description: 'Board weight in grams per square metre. Optional, gives total kg.' },
    },
    required: ['blank_width_mm', 'blank_height_mm'],
    additionalProperties: false,
  },
  annotations: { title: 'Plan blanks on a press sheet', ...PURE },
  run(args) {
    const preset = str(args, 'sheet');
    if (preset !== undefined && !SHEET_PRESETS[preset]) throw new ToolError(`sheet must be one of: ${Object.keys(SHEET_PRESETS).join(', ')}`);
    const base = SHEET_PRESETS[preset ?? '720x1020']!;
    const sheetWidth = num(args, 'sheet_width_mm', { min: 50, max: 5000 }) ?? base.width;
    const sheetHeight = num(args, 'sheet_height_mm', { min: 50, max: 5000 }) ?? base.height;
    const blankWidth = needNum(args, 'blank_width_mm', { min: 1, max: 3000 });
    const blankHeight = needNum(args, 'blank_height_mm', { min: 1, max: 3000 });

    const layout = bestLayout({
      blankWidth,
      blankHeight,
      sheetWidth,
      sheetHeight,
      margin: num(args, 'margin_mm', { min: 0, max: 100 }) ?? 10,
      gap: num(args, 'gap_mm', { min: 0, max: 50 }) ?? 3,
    });
    if (layout.ups === 0) {
      throw new ToolError(`A ${blankWidth} x ${blankHeight} mm blank does not fit on a ${sheetWidth} x ${sheetHeight} mm sheet with those margins. Try a larger sheet or smaller margin.`);
    }

    const sheetAreaM2 = (sheetWidth * sheetHeight) / 1e6;
    const result: Record<string, unknown> = {
      sheet_mm: { width: sheetWidth, height: sheetHeight },
      boxes_per_sheet: layout.ups,
      columns: layout.columns,
      rows: layout.rows,
      blank_turned_90_degrees: layout.rotated,
      utilisation_pct: round(layout.utilisationPct, 1),
      waste_pct: round(layout.wastePct, 1),
      board_per_box_m2: round(sheetAreaM2 / layout.ups, 4),
    };

    const quantity = num(args, 'quantity', { min: 1, int: true });
    if (quantity !== undefined) {
      const sheets = sheetsNeeded({
        quantity,
        ups: layout.ups,
        spoilagePct: num(args, 'spoilage_pct', { min: 0, max: 100 }) ?? 5,
        makereadySheets: num(args, 'makeready_sheets', { min: 0, int: true }) ?? 0,
      });
      result.quantity = quantity;
      result.sheets_for_run = sheets.base;
      result.sheets_to_buy = sheets.total;
      result.board_area_m2 = round(sheets.total * sheetAreaM2, 2);
      const gsm = num(args, 'gsm', { min: 20, max: 2000 });
      if (gsm !== undefined) result.board_weight_kg = round((sheets.total * sheetAreaM2 * gsm) / 1000, 1);
    }
    return result;
  },
};
