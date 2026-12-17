# Rajib's Bangla API (Plugin)

<p><img src="assets/logo.png" alt="Rajib's logo" width="128" height="128"></p>

Bangla and English translation, Banglish and Bangla transliteration, smart multi-model chat, Bangla text-to-speech, and Bangladesh law search, from one `rb_` API key. The plugin connects to the hosted MCP server at `https://bangla.rajibsai.com/mcp`; nothing runs locally. Each tool call is billed in integer paisa (1 BDT = 100 paisa) from a prepaid BDT wallet.

Homepage: https://bangla.rajibsai.com · Support: support@rajibsai.com

## Setup

1. Sign in at https://bangla.rajibsai.com and create an `rb_` API key in the API keys tab.
2. Install the plugin and set the `BANGLA_API_KEY` plugin variable to that key (Plugins → Configure). The plugin sends it as `Authorization: Bearer <key>`.

## Tools

All tools are JSON-RPC `tools/call` requests to `POST https://bangla.rajibsai.com/mcp`.

| Tool | Input | Result |
| --- | --- | --- |
| `bangla_translate` | `text`, `from` bn/en, `to` bn/en, `tone?` formal/casual | translated text |
| `bangla_transliterate` | `text`, `direction` banglish_to_bangla/bangla_to_banglish | converted text |
| `smart_chat` | `messages[{role, content}]`, `tier?` fast/smart/auto | chat reply |
| `bangla_tts` | `text`, `voice?`, `style?` | Bangla speech as base64 WAV audio |
| `bd_law_search` | `query` | matching Bangladesh acts and sections |

Each result is returned as JSON text: `{ data: {...}, usage: { costPaisa, walletPaisa, latencyMs } }`.

Prices from the public OpenAPI spec: transliterate 5 paisa, translate 10 paisa, law search 10 paisa, TTS 15 paisa per 100 characters, chat 15 paisa fast or 75 paisa smart.

## Layout

```
.cursor-plugin/plugin.json   plugin manifest; declares the BANGLA_API_KEY variable
plugin.json                  Agent Plugins (open standard) manifest, kept for compatibility
mcp.json                     hosted MCP server: https://bangla.rajibsai.com/mcp
skills/bangla-api/SKILL.md   when to use the tools
assets/logo.png              512x512 logo (assets/logo-256.png is the 256x256 version)
test/prove.mjs               HTTP proof harness
LICENSE                      MIT
```

## Variables

| Variable | Secret | Meaning |
| --- | --- | --- |
| `BANGLA_API_KEY` | yes | Your `rb_` key from the Bangla API dashboard. |

## Test

```
node test/prove.mjs
BANGLA_API_KEY=... node test/prove.mjs --with-key
```

Without `--with-key`, the harness checks the JSON files and confirms the hosted endpoint answers (401 without a key). With `--with-key`, it also runs `initialize` and `tools/list` using `BANGLA_API_KEY`. Neither mode calls a tool, so nothing is billed.

## License

MIT. Copyright (c) 2026 Rajibs.
