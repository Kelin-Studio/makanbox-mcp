# AGENTS.md

This repo is Makan Box's open agent package: a hosted MCP server entry, plus free packaging tools you can run, test and rebuild locally.

## What is here

- `src/lib/`: pure functions, no I/O. `units.ts`, `colour.ts`, `image-header.ts`, `dieline.ts`, `sheet-layout.ts`, `args.ts`.
- `src/tools/`: one file per MCP tool. Each exports a `ToolDef` (`name`, `title`, `description`, `inputSchema`, `annotations`, `run`). `src/tools/index.ts` lists them all.
- `src/server.ts`: a stdio JSON-RPC MCP server (initialize, ping, tools/list, tools/call).
- `src/cli.ts`: `makanbox-mcp` (stdio server), `makanbox-mcp list`, `makanbox-mcp call <tool> '<json>'`, `--version`.
- `test/`: `node:test` tests. `test/fixtures.ts` builds tiny PNG and JPEG buffers.
- `skills/`: agent skills (`makanbox-packaging-brief`, `makanbox-free-tools`).

No runtime dependencies. Dev dependencies are `typescript` and `@types/node` only.

## Install, run, test

```bash
npm install
npm test            # tsc, then node --test dist/test/
npm run build
node dist/src/cli.js list
node dist/src/cli.js call make_dieline '{"style":"rsc","length":300,"width":200,"height":150}'
```

## Free tools and how to rebuild each

Each tool is small enough to recreate from this description alone.

| Tool | Inputs | Rule |
| --- | --- | --- |
| `convert_units` | value, from, to, dpi (default 300) | mm per unit: cm 10, m 1000, in 25.4, pt 25.4/72, pc 25.4/6. px uses mm = px x 25.4 / dpi. |
| `convert_colour` | hex or rgb or cmyk | Device formula. k = 1 - max(r,g,b). c = (1-r-k)/(1-k), same for m and y. Total ink is c+m+y+k. A press profile gives different numbers. |
| `make_dieline` | style, length, width, height, caliper, glue, tuck | Panels left to right: glue flap, front (L), side (W), back (L), side (W). Millimetres, y down. Cut lines red, crease lines blue dashed. RSC flap depth is W/2 and slot is max(3, 2 x caliper). Tuck styles have lid depth W plus a tuck flap. Sleeve is four panels and a glue flap. |
| `plan_sheet_layout` | blank size, sheet (preset or size), margin, gap, quantity | Per axis: floor((usable + gap) / (size + gap)). Try upright and rotated, keep the higher count. Waste is 100 minus used area over sheet area. Sheets to buy are ceil(quantity / ups) plus spoilage percent plus makeready sheets. |
| `check_artwork` | size in mm or px, dpi, colour mode, bleed | 300 dpi target, under 150 dpi blocks, 3 mm bleed, CMYK or spot preferred. Header only: PNG IHDR and pHYs, JPEG SOF and JFIF, SVG width, height and viewBox. |
| `container_volume` | shape, dimensions, portion size | Volume from geometry, 90 percent usable fill, portions are floor(usable / portion). |
| `food_box_size` | cake size, grid of items, or volume | Adds clearance around the product to give inside L x W x H. |

When changing a tool, change its test in the same commit. Expected values in `test/` come from hand calculation, not from the code under test.

## Rules for contributors and agents

- Keep tools pure and offline. A free tool must never call a network.
- Hosted tool descriptions in the README match `tools/list` on `https://www.makanbox.com/mcp`. Do not invent hosted tools.
- The Makan Box production dieline engine and cost model are not in this repo and are never published. These tools are written fresh from public geometry, so they suit quotes, mock-ups and learning. A production die needs the printer's tooling rules.
- No em or en dashes in any file.
- Licence is MIT. Anything copied from other open source needs a line in `THIRD_PARTY_NOTICES.md`. GPL and AGPL code is never read or copied.

## Hosted server

`https://www.makanbox.com/mcp` speaks Streamable HTTP, stateless. `https://www.makanbox.com/mcp/account` needs a Bearer token (OAuth, resource metadata at `/.well-known/oauth-protected-resource/mcp/account`). Server card: `https://www.makanbox.com/.well-known/mcp/server-card.json`. Registry name: `com.makanbox/mcp`.
