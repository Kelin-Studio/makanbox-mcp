import type { Args } from '../lib/args.js';

/** What a tool tells a client about how safe it is to call. */
export interface ToolAnnotations {
  title: string;
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}

/** One tool: a name, a JSON Schema for its input, and a function. */
export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: ToolAnnotations;
  run(args: Args): unknown | Promise<unknown>;
}

/** Annotations for a tool that only computes and touches nothing outside its inputs. */
export const PURE: Omit<ToolAnnotations, 'title'> = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
