# Add Makan Box to Claude

## Claude on the web and desktop

1. Open Settings, then Connectors.
2. Choose Add custom connector.
3. Name it `Makan Box` and paste `https://www.makanbox.com/mcp`.
4. Save. No sign-in is needed for the public tools.

## Claude Code

```bash
claude mcp add --transport http makanbox https://www.makanbox.com/mcp
```

Or use the plugin, which adds the server and the two skills:

```text
/plugin marketplace add Kelin-Studio/makanbox-mcp#release
/plugin install makanbox@makanbox
```

## Free local tools

To get the free tools in Claude Code as well:

```bash
claude mcp add makanbox-free-tools -- npx -y makanbox-mcp
```

Try: "Give me the dieline for a straight tuck end box, 120 x 80 x 40 mm, as an SVG."
