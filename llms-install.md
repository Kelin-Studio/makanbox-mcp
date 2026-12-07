# Install Makan Box (for AI agents such as Cline)

Add the hosted server. No API key is needed for the public tools.

```json
{
  "mcpServers": {
    "makanbox": {
      "type": "streamable-http",
      "url": "https://www.makanbox.com/mcp"
    }
  }
}
```

For Cline, put it in `cline_mcp_settings.json` with `"url"` and `"type": "streamableHttp"`.

To also get the free local tools (no network, no account):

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

After install, call `list_box_styles` to check the hosted server and `convert_units` with `{"value":3,"from":"mm","to":"px","dpi":300}` to check the local one. The first returns box styles. The second returns about 35.43.

The account tools (`get_order_status`, `get_order_files`) are on `https://www.makanbox.com/mcp/account` and need the person to sign in. Do not add that endpoint unless they ask.
