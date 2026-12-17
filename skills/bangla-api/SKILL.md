---
name: bangla-api
description: Use when the user wants Bangla text translated to or from English, Banglish converted to Bangla script (or back), Bangla text spoken aloud, a chat reply, or a Bangladesh law lookup from Rajib's Bangla API. Each tool call is billed in paisa from the user's prepaid BDT wallet.
---

# Bangla API

Tools: `bangla_translate`, `bangla_transliterate`, `smart_chat`, `bangla_tts`, `bd_law_search`.

- Translate Bangla and English: `bangla_translate` with `from` and `to` set to `bn` or `en`.
- Banglish to Bangla script ("ami tomake bhalobashi"): `bangla_transliterate` with `direction: "banglish_to_bangla"`.
- Speak Bangla text: `bangla_tts`. It returns base64 WAV audio in the JSON result. If the input is Banglish, transliterate first.
- Answer with Bangla-tuned models: `smart_chat` with `messages`.
- Find a Bangladesh act or section: `bd_law_search` with `query`. It is legal information, not a substitute for a lawyer.

Rules:
1. Call a tool only when the user asked for that output. Each call costs wallet credit.
2. Return the tool's text unchanged.
3. For `bangla_tts`, do not claim how the audio sounds.
4. If the error mentions an API key or 401, tell the user to set `BANGLA_API_KEY` in the plugin settings. Never ask them to paste a key into chat.
5. If the error says the wallet is empty, tell the user to top up in the Bangla API dashboard. Do not retry in a loop.
