/**
 * Argument helpers for tools. A bad argument throws ToolError, which the
 * server reports to the agent as a tool error it can fix by changing the call.
 */

export type Args = Record<string, unknown>;

/** A problem with the arguments of a call, written for an agent to act on. */
export class ToolError extends Error {}

export function str(args: Args, key: string, opts: { max?: number } = {}): string | undefined {
  const v = args[key];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') throw new ToolError(`${key} must be a string`);
  if (v.length > (opts.max ?? 2000)) throw new ToolError(`${key} is too long`);
  return v.trim();
}

export function num(
  args: Args,
  key: string,
  opts: { min?: number; max?: number; int?: boolean } = {},
): number | undefined {
  const v = args[key];
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) throw new ToolError(`${key} must be a number`);
  if (opts.int && !Number.isInteger(n)) throw new ToolError(`${key} must be a whole number`);
  if (opts.min !== undefined && n < opts.min) throw new ToolError(`${key} must be at least ${opts.min}`);
  if (opts.max !== undefined && n > opts.max) throw new ToolError(`${key} must be at most ${opts.max}`);
  return n;
}

/** Like num, but the value must be present. */
export function needNum(args: Args, key: string, opts: { min?: number; max?: number; int?: boolean } = {}): number {
  const n = num(args, key, opts);
  if (n === undefined) throw new ToolError(`${key} is required`);
  return n;
}

export function oneOf<T extends string>(args: Args, key: string, allowed: readonly T[]): T | undefined {
  const v = str(args, key);
  if (v === undefined) return undefined;
  if (!(allowed as readonly string[]).includes(v)) throw new ToolError(`${key} must be one of: ${allowed.join(', ')}`);
  return v as T;
}

export function needOneOf<T extends string>(args: Args, key: string, allowed: readonly T[]): T {
  const v = oneOf(args, key, allowed);
  if (v === undefined) throw new ToolError(`${key} is required (one of: ${allowed.join(', ')})`);
  return v;
}

export const round = (n: number, places = 2): number => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};
