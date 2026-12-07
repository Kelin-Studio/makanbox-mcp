# Other clients

Any client that speaks MCP over Streamable HTTP can use `https://www.makanbox.com/mcp`. The server is stateless and needs no sign-in for the public tools.

## VS Code

`.vscode/mcp.json`:

```json
{
  "servers": {
    "makanbox": {
      "type": "http",
      "url": "https://www.makanbox.com/mcp"
    }
  }
}
```

## Cline

Cline can read [llms-install.md](../llms-install.md) and set itself up. By hand, in `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "makanbox": {
      "url": "https://www.makanbox.com/mcp",
      "type": "streamableHttp"
    }
  }
}
```

## Gemini CLI

```bash
gemini extensions install https://github.com/Kelin-Studio/makanbox-mcp --ref release
```

## Clients that only speak stdio

Use a bridge such as `mcp-remote`:

```json
{
  "mcpServers": {
    "makanbox": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://www.makanbox.com/mcp"]
    }
  }
}
```

## Check it works

```bash
curl -s https://www.makanbox.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

The server card is at `https://www.makanbox.com/.well-known/mcp/server-card.json`.
