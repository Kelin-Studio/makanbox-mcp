# Add Makan Box to Cursor

## One click

Use the Add to Cursor button in the [README](../README.md).

## By hand

Open Cursor Settings, then MCP, then Add new MCP server, or edit `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "makanbox": {
      "url": "https://www.makanbox.com/mcp"
    }
  }
}
```

For the free local tools as well:

```json
{
  "mcpServers": {
    "makanbox-free-tools": {
      "command": "npx",
      "args": ["-y", "makanbox-mcp"]
    }
  }
}
```
