# Add Makan Box to Codex

Add the hosted server:

```bash
codex mcp add makanbox --url https://www.makanbox.com/mcp
```

Or put it in `~/.codex/config.toml`:

```toml
[mcp_servers.makanbox]
url = "https://www.makanbox.com/mcp"
```

For the free local tools:

```toml
[mcp_servers.makanbox-free-tools]
command = "npx"
args = ["-y", "makanbox-mcp"]
```

Agent skills for Codex and other skills-aware clients:

```bash
npx skills add Kelin-Studio/makanbox-mcp
```
