import { ToolError } from './lib/args.js';
import type { Tool } from './tools/types.js';

/** Protocol versions this server can speak, newest first. */
export const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'] as const;

export interface ServerInfo {
  name: string;
  title: string;
  version: string;
  instructions: string;
}

interface Request {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const error = (id: Request['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
const result = (id: Request['id'], value: unknown) => ({ jsonrpc: '2.0', id: id ?? null, result: value });

/** Answer one JSON-RPC message. Returns null for a notification. */
export async function handleMessage(msg: Request, tools: Tool[], info: ServerInfo): Promise<object | null> {
  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return error(msg.id, -32600, 'Invalid JSON-RPC request');
  const params = msg.params ?? {};

  switch (msg.method) {
    case 'initialize': {
      const asked = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
      const protocolVersion = (PROTOCOLS as readonly string[]).includes(asked) ? asked : PROTOCOLS[0];
      return result(msg.id, {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: info.name, title: info.title, version: info.version },
        instructions: info.instructions,
      });
    }
    case 'ping':
      return result(msg.id, {});
    case 'tools/list':
      return result(msg.id, {
        tools: tools.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })),
      });
    case 'tools/call': {
      const name = typeof params.name === 'string' ? params.name : '';
      const tool = tools.find((t) => t.name === name);
      if (!tool) return error(msg.id, -32602, `Unknown tool: ${name}`);
      const args = params.arguments && typeof params.arguments === 'object' ? (params.arguments as Record<string, unknown>) : {};
      try {
        const data = await tool.run(args);
        return result(msg.id, { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], structuredContent: data, isError: false });
      } catch (e) {
        const message = e instanceof ToolError ? e.message : `${name} failed: ${(e as Error).message}`;
        return result(msg.id, { content: [{ type: 'text', text: message }], isError: true });
      }
    }
    default:
      if (msg.id === undefined || msg.method.startsWith('notifications/')) return null;
      return error(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

/** Serve over stdio: one JSON message per line in, one per line out. */
export function serveStdio(tools: Tool[], info: ServerInfo): void {
  let buffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    buffer += chunk;
    let newline: number;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let msg: Request;
      try {
        msg = JSON.parse(line) as Request;
      } catch {
        process.stdout.write(JSON.stringify(error(null, -32700, 'Parse error')) + '\n');
        continue;
      }
      void handleMessage(msg, tools, info).then((reply) => {
        if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
      });
    }
  });
}
