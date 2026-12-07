# Add Makan Box to ChatGPT

Makan Box works as a custom connector in ChatGPT. The public tools need no sign-in.

1. Open ChatGPT and go to Settings, then Connectors. Turn on developer mode under Advanced settings if your plan asks for it.
2. Choose Create, or Add custom connector.
3. Name it `Makan Box` and paste the server URL: `https://www.makanbox.com/mcp`
4. Authentication: none for the public tools.
5. Save, then start a chat and add Makan Box from the tools menu.

Try: "What box styles does Makan Box have for a 12 inch pizza?"

The order tools (`get_order_status`, `get_order_files`) are on a second endpoint, `https://www.makanbox.com/mcp/account`, and need you to sign in. Add it only if you want them.

Availability of custom connectors depends on your ChatGPT plan. If you cannot find the setting, see OpenAI's help page for connectors and developer mode.
