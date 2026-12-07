<p align="center">
  <img src="assets/logo.png" alt="Makan Box" width="120" height="120">
</p>

<h1 align="center">Makan Box</h1>

<p align="center">
  Food packaging for ChatGPT, Claude, Claude Code, Codex, Gemini CLI, Cursor and Cline.
</p>

Makan Box makes custom printed food boxes. This repo lets your AI assistant work with it: ask for a box style, get a dieline, check your artwork before it prints, and open the Makan Box designer with your size filled in. There is also a set of free packaging tools that run on your own machine, with no account and no network call.

<p align="center">
  <a href="https://chatgpt.com/#settings/Connectors"><img alt="Add to ChatGPT" src="https://img.shields.io/badge/Add%20to-ChatGPT-10a37f?style=for-the-badge&logo=openai&logoColor=white"></a>
  <a href="https://claude.ai/settings/connectors"><img alt="Add to Claude" src="https://img.shields.io/badge/Add%20to-Claude-d97757?style=for-the-badge&logo=anthropic&logoColor=white"></a>
  <a href="https://cursor.com/install-mcp?name=makanbox&config=eyJ1cmwiOiJodHRwczovL3d3dy5tYWthbmJveC5jb20vbWNwIn0%3D"><img alt="Add to Cursor" src="https://img.shields.io/badge/Add%20to-Cursor-000000?style=for-the-badge&logo=cursor&logoColor=white"></a>
  <a href="https://insiders.vscode.dev/redirect/mcp/install?name=makanbox&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fwww.makanbox.com%2Fmcp%22%7D"><img alt="Add to VS Code" src="https://img.shields.io/badge/Add%20to-VS%20Code-007acc?style=for-the-badge&logo=visualstudiocode&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://github.com/Kelin-Studio/makanbox-mcp/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/Kelin-Studio/makanbox-mcp?label=release"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-blue"></a>
  <a href="https://registry.modelcontextprotocol.io/v0/servers?search=com.makanbox/mcp"><img alt="Official MCP Registry" src="https://img.shields.io/badge/MCP%20Registry-com.makanbox%2Fmcp-5b3df5"></a>
  <a href="https://glama.ai/mcp/servers/Kelin-Studio/makanbox-mcp"><img alt="Glama" src="https://glama.ai/mcp/servers/Kelin-Studio/makanbox-mcp/badges/score.svg"></a>
</p>

## Install

| Client | How |
| --- | --- |
| **ChatGPT** | Settings, Connectors, add a custom connector, paste `https://www.makanbox.com/mcp`. Steps in [docs/chatgpt.md](docs/chatgpt.md). |
| **Claude** (web and desktop) | Settings, Connectors, Add custom connector, paste `https://www.makanbox.com/mcp`. Steps in [docs/claude.md](docs/claude.md). |
| **Claude Code** | `/plugin marketplace add Kelin-Studio/makanbox-mcp#release` then `/plugin install makanbox@makanbox` |
| **Codex** | `codex mcp add makanbox --url https://www.makanbox.com/mcp`. More in [docs/codex.md](docs/codex.md). |
| **Gemini CLI** | `gemini extensions install https://github.com/Kelin-Studio/makanbox-mcp --ref release` |
| **Cursor** | Click the Cursor button above, or see [docs/cursor.md](docs/cursor.md). |
| **VS Code** | Click the VS Code button above, or add the server to `.vscode/mcp.json`. |
| **Cline and others** | Point any MCP client at `https://www.makanbox.com/mcp` (Streamable HTTP). See [docs/other-clients.md](docs/other-clients.md). |
| **Agent skills** | `npx skills add Kelin-Studio/makanbox-mcp` |
| **Free tools only, offline** | `npx -y makanbox-mcp` (a local stdio server, see below) |

Cline can also read [llms-install.md](llms-install.md) and set itself up.

## Try it

Say any of these to your assistant once Makan Box is added.

- "What box styles does Makan Box have for a 12 inch pizza?"
- "Give me the dieline for a straight tuck end box, 120 x 80 x 40 mm, as an SVG."
- "Check this logo file for print on a Makan Box carton: https://example.com/logo.png"
- "How many 200 x 150 mm blanks fit on a 720 x 1020 mm sheet, and how much board is wasted?"
- "I sell 450 ml laksa. What size should the tub be, and how many portions is that?"

## Free tools (run locally, no account)

These run on your machine. They never call Makan Box or any other server, and they cost nothing. Start the local server with `npx -y makanbox-mcp`, or call a tool from a shell with `npx -y makanbox-mcp call <tool> '<json>'`.

| Tool | What it does |
| --- | --- |
| `make_dieline` | Flat layout and SVG for a regular slotted container, straight tuck end, reverse tuck end or sleeve, from inside L x W x H. |
| `check_artwork` | Reads a PNG, JPEG or SVG header and judges resolution, colour mode and bleed against print thresholds. |
| `plan_sheet_layout` | How many blanks fit on a press sheet, whether to rotate them, and how much board is wasted. Also sheets to buy with spoilage. |
| `container_volume` | Volume of a round, square or rectangular food container, and how many portions it holds. |
| `food_box_size` | Inside dimensions for a food box from a cake size, a grid of items or a target volume. |
| `convert_colour` | RGB, hex and CMYK conversion with total ink coverage. A device estimate, not a press profile. |
| `convert_units` | mm, cm, m, in, pt, pica and pixels, with a resolution for pixels. |

The code is small TypeScript modules with tests and no runtime dependencies. [AGENTS.md](AGENTS.md) explains how to run each tool and how to rebuild it from scratch.

## Hosted tools (Makan Box server)

The hosted server at `https://www.makanbox.com/mcp` has no sign-in for the public tools. The two order tools use the account endpoint at `https://www.makanbox.com/mcp/account` and ask you to sign in.

| Tool | What it does | Sign-in |
| --- | --- | --- |
| `list_box_styles` | Box styles Makan Box makes, with the sizes and uses that suit each. | No |
| `list_materials_and_finishes` | Boards, finishes and print methods, and which are published. | No |
| `get_dieline` | A dieline for a style and size, from the Makan Box templates. SVG or PDF link. | No |
| `check_artwork` | Fetches a file you link to and checks it for print. | No |
| `get_design_link` | A link to open the designer with your size, or a prefilled quote request. | No |
| `get_order_status` | Where one of your orders is, by order number. Read only. | Yes |
| `get_order_files` | Proof and artwork links for one of your orders. Read only. | Yes |

Nothing here places an order or takes a payment. There is no instant price tool yet. To get a price, use `get_design_link` and Makan Box replies with a quote.

## Pricing

The free tools and the public hosted tools are free. Orders are priced by Makan Box when you ask for a quote.

## Privacy and what leaves your machine

- The local free tools send nothing anywhere.
- The hosted public tools receive only what you give them: a style, a size, or a link to a file you want checked. `check_artwork` fetches that link from the Makan Box server and reads only the file header. Public tools are rate limited per IP address.
- The account tools use your sign-in and can only see your own orders.
- No tool writes to your account, places an order or takes payment.

## Versions and development

Current version: see [Releases](https://github.com/Kelin-Studio/makanbox-mcp/releases). The `release` branch always holds the latest tagged version, and `main` is where work happens.

```bash
npm install
npm test
npm run build
```

Tests use `node:test` and run after `tsc`.

## Support

- Website: https://www.makanbox.com
- Developers page: https://www.makanbox.com/developers
- Email: social@makanbox.com
- Issues: https://github.com/Kelin-Studio/makanbox-mcp/issues

## More

[AGENTS.md](AGENTS.md) for agents, [GEMINI.md](GEMINI.md) for Gemini CLI context, [llms-install.md](llms-install.md) for self-install, [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for open source we surveyed.

Made by [Kelin Studio](https://www.kelin.studio). MIT licence.
