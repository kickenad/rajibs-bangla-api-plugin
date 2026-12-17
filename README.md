# Rajib's Bangla API (Agent Plugin)

<p><img src="assets/logo.png" alt="Rajib's logo" width="128" height="128"></p>

Bangla and English translation, Banglish and Bangla transliteration, smart multi-model chat, and Bangla text-to-speech, from one `rb_` API key. Each call is billed in integer paisa (1 BDT = 100 paisa) from a prepaid BDT wallet.

Homepage: https://bangla.rajibsai.com · Support: support@rajibsai.com

## Setup

1. Sign in at https://bangla.rajibsai.com and create an `rb_` API key in the API keys tab.
2. Install the plugin and set the `BANGLA_API_KEY` plugin variable to that key.
3. Leave `BANGLA_API_BASE_URL` empty to use `https://bangla.rajibsai.com`.

Requires Node 18 or newer on the machine.

## Data shape

```
Request   POST <BANGLA_API_BASE_URL>/v1/{translate|transliterate|chat|tts}
Auth      Authorization: Bearer rb_...
OK        { data: {...}, usage: { costPaisa, walletPaisa, latencyMs } }
Error     { error: { code, message } }    401 400 402 429 502
```

| Tool | Endpoint | Input | data |
| --- | --- | --- | --- |
| `bangla_translate` | `POST /v1/translate` | `text`, `from` bn/en, `to` bn/en, `tone?` formal/casual | `{ text }` |
| `bangla_transliterate` | `POST /v1/transliterate` | `text`, `direction` banglish_to_bangla/bangla_to_banglish | `{ text }` |
| `bangla_chat` | `POST /v1/chat` | `messages[{role, content}]`, `tier?` fast/smart/auto | `{ reply, provider, model }` |
| `bangla_tts` | `POST /v1/tts` | `text`, `voice?`, `style?` | `{ audioFile, mimeType, durationSec }` (WAV saved to a temp file) |

Prices from the public OpenAPI spec: transliterate 5 paisa, translate 10 paisa, TTS 15 paisa per 100 characters, chat 15 paisa fast or 75 paisa smart.

## Layout

```
plugin.json                  Agent Plugins manifest; variables under extensions["com.cursor.plugin"]
mcp.json                     stdio server: node server.mjs (cwd defaults to the plugin root)
server.mjs                   zero-dependency MCP server (Node 18+)
skills/bangla-api/SKILL.md   when to use the tools
assets/logo.png              512x512 logo (assets/logo-256.png is the 256x256 version)
test/prove.mjs               stdio proof harness
LICENSE                      MIT
```

## Variables

| Variable | Secret | Meaning |
| --- | --- | --- |
| `BANGLA_API_KEY` | yes | Your `rb_` key from the Bangla API dashboard. |
| `BANGLA_API_BASE_URL` | no | Optional API origin. Defaults to `https://bangla.rajibsai.com`. |

## Test

```
node test/prove.mjs --list-only
BANGLA_API_KEY=... BANGLA_API_BASE_URL=https://... node test/prove.mjs
```

`--list-only` runs initialize, tools/list and the no-key check, and spends nothing. The full proof calls each tool once and spends wallet credit, so run it sparingly.

## License

MIT. Copyright (c) 2026 Rajibs.
