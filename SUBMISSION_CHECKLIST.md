# Submission checklist (local working copy, not pushed)

Marketplace review asked for two fixes:
1. Add `.cursor-plugin/plugin.json`: added (name, version 0.2.0, logo assets/logo.png, variables BANGLA_API_KEY).
2. Every MCP server needs a public https URL: `mcp.json` now points `bangla-api` at `https://bangla.rajibsai.com/mcp` with `Authorization: Bearer ${BANGLA_API_KEY}`; local `server.mjs` removed.

- [x] `.cursor-plugin/plugin.json` present, name lowercase kebab-case
- [x] mcp.json: https URL only, no command/stdio server
- [x] Every variable placeholder in mcp.json declared in the manifest variables
- [x] Logo committed at assets/logo.png, referenced by relative path
- [x] README documents setup and the variable
- [ ] Live https://bangla.rajibsai.com/mcp initialize + tools/list with a valid live rb_ key (blocked: no working live key; the test key gets 401 "Invalid or revoked API key")
- [ ] Install test in Cursor / Grok Build
- [ ] Push and resubmit (needs Producer's yes)
