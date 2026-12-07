# Makan Box

Makan Box makes custom printed food boxes. This extension connects Gemini CLI to the Makan Box MCP server.

Use these tools when the person asks about food packaging:

- `list_box_styles` for the box styles and what each suits.
- `list_materials_and_finishes` for boards, finishes and print methods.
- `get_dieline` for a flat layout (SVG or PDF) from a style and inside size in millimetres.
- `check_artwork` to check a linked PNG, JPEG or SVG for print.
- `get_design_link` to hand the person a link that opens the designer with their size, or a prefilled quote request.

Rules:

- There is no instant price tool. Never state a price. For pricing, call `get_design_link` and say Makan Box replies with a quote.
- Sizes are inside dimensions in millimetres. Ask for length, width and height if missing.
- Nothing here places an order or takes payment.
- Order tools (`get_order_status`, `get_order_files`) need the person to sign in. Ask for their order number, format `MB-YY-NNNNN`.
- A dieline from these tools is for quotes and mock-ups. Say that a production die needs Makan Box's own tooling.
