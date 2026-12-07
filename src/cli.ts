#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { ToolError } from './lib/args.js';
import { serveStdio, type ServerInfo } from './server.js';
import { TOOLS } from './tools/index.js';

const version = (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }).version;

const INFO: ServerInfo = {
  name: 'com.makanbox/local-tools',
  title: 'Makan Box free tools',
  version,
  instructions:
    'Free packaging tools that run on this computer. make_dieline draws a flat box layout from inside sizes in mm. food_box_size turns a cake or a tray of items into inside sizes. plan_sheet_layout counts blanks per press sheet. check_artwork checks a local PNG, JPEG or SVG for print. convert_colour and convert_units are helpers. Nothing is uploaded and no account is needed. For Makan Box prices, orders and printing, use the hosted server at https://www.makanbox.com/mcp.',
};

const USAGE = `makanbox-mcp ${version}

  makanbox-mcp                       run as an MCP server over stdio
  makanbox-mcp list                  list the tools
  makanbox-mcp call <tool> '<json>'  run one tool and print the result

Example:
  makanbox-mcp call make_dieline '{"style":"rsc","length_mm":300,"width_mm":200,"height_mm":150}'`;

async function main(argv: string[]): Promise<number> {
  const [command, name, json] = argv;
  if (command === undefined) {
    serveStdio(TOOLS, INFO);
    return -1;
  }
  if (command === '--version' || command === '-v') {
    console.log(version);
    return 0;
  }
  if (command === 'list') {
    for (const t of TOOLS) console.log(`${t.name}\t${t.title}`);
    return 0;
  }
  if (command === 'call' && name) {
    const tool = TOOLS.find((t) => t.name === name);
    if (!tool) {
      console.error(`Unknown tool: ${name}. Run "makanbox-mcp list".`);
      return 2;
    }
    try {
      const out = (await tool.run(json ? (JSON.parse(json) as Record<string, unknown>) : {})) as Record<string, unknown>;
      console.log(JSON.stringify(out, null, 2));
      return 0;
    } catch (e) {
      console.error(e instanceof ToolError || e instanceof SyntaxError ? e.message : (e as Error).message);
      return 1;
    }
  }
  console.error(USAGE);
  return command === '--help' || command === '-h' ? 0 : 2;
}

main(process.argv.slice(2)).then((code) => {
  if (code >= 0) process.exitCode = code;
});
