import { checkArtworkTool } from './check-artwork.js';
import { containerVolumeTool } from './container-volume.js';
import { convertColourTool } from './convert-colour.js';
import { convertUnitsTool } from './convert-units.js';
import { foodBoxSizeTool } from './food-box-size.js';
import { makeDielineTool } from './make-dieline.js';
import { planSheetLayoutTool } from './plan-sheet-layout.js';
import type { Tool } from './types.js';

/** Every free local tool. One file each; add a tool by adding it here. */
export const TOOLS: Tool[] = [
  makeDielineTool,
  checkArtworkTool,
  planSheetLayoutTool,
  foodBoxSizeTool,
  containerVolumeTool,
  convertColourTool,
  convertUnitsTool,
];

export type { Tool } from './types.js';
