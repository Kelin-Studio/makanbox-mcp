---
name: makanbox-free-tools
description: Run the free local Makan Box packaging tools (dieline, artwork check, press sheet layout, container volume, food box size, colour and unit conversion) from a shell with no account and no network. Use when you need packaging geometry or print maths done exactly, or when asked to run, test or rebuild these tools.
---

# Makan Box free tools

Seven small tools, written in TypeScript with no runtime dependencies. They never call a server.

| Tool | Use it for |
| --- | --- |
| `make_dieline` | Flat layout and SVG for a regular slotted container, straight tuck end, reverse tuck end or sleeve |
| `check_artwork` | Judge a PNG, JPEG or SVG header for resolution, colour mode and bleed |
| `plan_sheet_layout` | Blanks per press sheet, rotation, waste, sheets to buy |
| `container_volume` | Volume and portions for a round, square or rectangular container |
| `food_box_size` | Inside size from a cake size, a grid of items or a volume |
| `convert_colour` | RGB, hex and CMYK with total ink |
| `convert_units` | mm, cm, m, in, pt, pica, px |

## Run a tool

```bash
scripts/run.sh list
scripts/run.sh make_dieline '{"style":"rsc","length":300,"width":200,"height":150}'
scripts/run.sh convert_units '{"value":3,"from":"mm","to":"px","dpi":300}'
```

`scripts/run.sh` uses `npx -y makanbox-mcp call <tool> '<json>'`. Inside a clone of the repo, run `npm install`, `npm run build`, then `node dist/src/cli.js call <tool> '<json>'`.

## As an MCP server

Add `{"command":"npx","args":["-y","makanbox-mcp"]}` to your client's MCP config to get all seven as tools.

## Rebuild or change a tool

`AGENTS.md` in the repo root lists each tool's rule in one line, enough to recreate it. Change a tool and its test in `test/` together. Expected values in tests come from hand calculation.

## Limits

A dieline from these tools is for quotes, mock-ups and learning. A production die needs the printer's own tooling rules. Colour conversion is a device estimate, not a press profile.
