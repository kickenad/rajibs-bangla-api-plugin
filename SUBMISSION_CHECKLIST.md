# Cursor Marketplace submission: rajibs-bangla-api

Status: prepared, NOT submitted. Submitting needs the owner's explicit go-ahead.

Route: Cursor Marketplace (https://cursor.com/marketplace/publish). The owner, Rajib Roy, owns Rajibs.
Flow from the docs (cursor.com/docs/plugins and cursor.com/docs/reference/plugins, read 17 Dec 2026):
1. Create the plugin with a valid root `plugin.json` (Agent Plugin).
2. Push it to a public Git repository, with the logo committed.
3. Submit the repository link on the Marketplace publish page.
4. The team reviews every plugin manually before listing. Plugins must be open source.

## Prepared submission fields

| Field | Value |
| --- | --- |
| Plugin name | `rajibs-bangla-api` |
| Display name | Rajib's Bangla API |
| Description | Bangla AI tools from Rajib's Bangla API: Bangla and English translation, Banglish and Bangla transliteration, smart multi-model chat, and Bangla text-to-speech. Uses your rb_ API key; each call is billed in paisa from a prepaid BDT wallet. |
| Repository URL | https://github.com/kickenad/rajibs-bangla-api-plugin |
| Plugin path in repo | repository root |
| Homepage | https://bangla.rajibsai.com |
| Author | Rajibs (https://rajibsai.com) |
| Support contact | support@rajibsai.com |
| License | MIT |
| Logo | `assets/logo.png` (512x512), fallback `assets/logo-256.png` (256x256). Raw URL after push: https://raw.githubusercontent.com/kickenad/rajibs-bangla-api-plugin/main/assets/logo.png |
| Category (suggested) | Productivity, or AI / Language if the form offers it. The publish form loads client-side, so its category list was not visible. |
| Keywords / tags | bangla, bengali, translation, transliteration, tts, chat, mcp |
| Configuration the user must provide | `BANGLA_API_KEY` (required, secret). `BANGLA_API_BASE_URL` (optional, default https://bangla.rajibsai.com). |
| Components | 1 stdio MCP server (`bangla-api`, 4 tools), 1 skill (`bangla-api`) |

## Checklist

- [x] Valid root `plugin.json` (Agent Plugins 1.0.0 schema, Ajv 2020)
- [x] Valid `mcp.json` (Agent Plugins 1.0.0 schema)
- [x] `mcp.json` uses `args: ["server.mjs"]` with no `cwd` and no `${PLUGIN_ROOT}`, so it works where the host does not expand `${PLUGIN_ROOT}` (the Cursor docs say it expands `${CURSOR_PLUGIN_ROOT}` instead). Both specs start the server in the plugin root when `cwd` is omitted.
- [x] Name lowercase kebab-case
- [x] Skill has name and description frontmatter
- [x] README documents setup, variables, support contact, license
- [x] Variables declared; only `${VAR}` placeholders in `mcp.json`; no key in the tree
- [x] Logo committed at `assets/logo.png`
- [x] MIT LICENSE, copyright 2026 Rajibs
- [x] Public repository with the plugin on `main`
- [x] Tested locally over stdio (list-only proof after the path change; full 4-tool proof against the preview earlier)
- [ ] Submitted (not done, awaiting approval)

## Still missing

1. A working live API key for https://bangla.rajibsai.com, or confirmation that outside developers can sign up and create an `rb_` key there. The current test key gets 401 on live.
2. The owner's approval to submit.
3. Install test inside Cursor IDE itself. The stdio launch was simulated on this box; Cursor IDE was not available here.
