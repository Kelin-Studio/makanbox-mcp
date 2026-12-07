---
name: makanbox-packaging-brief
description: Turn a food product (cake, pizza, pastry, takeaway meal, gift set) into a packaging brief for custom printed boxes from Makan Box, then get a dieline, check artwork and hand over a design or quote link. Use when someone asks what box to use for a food product, wants a dieline, or asks to get food packaging printed.
---

# Makan Box packaging brief

Use this when a person needs custom printed food boxes. It works with the hosted Makan Box MCP server (`https://www.makanbox.com/mcp`) and, for sizing maths, the free local tools.

## Steps

1. **Ask for the product and how it is packed.** What food, how many items per box, and whether it is hot, cold, oily or dry. Ask once, in one message.
2. **Find the style.** Call `list_box_styles`. Pick the style that suits the product. Say why in one line.
3. **Size the box.** If the person gives inside size, use it. If they give a cake size, a grid of items or a volume, use the local `food_box_size` tool (see the `makanbox-free-tools` skill). Sizes are inside dimensions in millimetres.
4. **Get the dieline.** Call `get_dieline` with the style and size. Give the person the SVG or PDF link. Say it is for quotes and mock-ups.
5. **Check artwork** if they have a file. Call `check_artwork` with the file URL and report resolution, colour mode and bleed in plain words.
6. **Hand over.** Call `get_design_link` so they can open the designer with their size, or send a prefilled quote request.

## Rules

- Never state a price. There is no instant price tool. A quote request gets a reply from Makan Box with a price.
- Never promise a delivery date.
- Nothing here places an order or takes payment.
- If `list_materials_and_finishes` says a board or finish is not yet published, say so and do not offer it.
- Keep answers short. List the size, the style and the next step.
