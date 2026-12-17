#!/usr/bin/env node
// Rajib's Bangla API: zero-dependency stdio MCP server (Node 18+).
// Data shape: POST <base>/v1/{translate|transliterate|chat|tts}, Authorization: Bearer rb_...
//   ok    { data: {...}, usage: { costPaisa, walletPaisa, latencyMs } }
//   error { error: { code, message } }  401 400 402 429 502

import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SERVER_INFO = { name: 'rajibs-bangla-api', version: '0.1.0' };
const DEFAULT_BASE_URL = 'https://bangla.rajibsai.com';
const TIMEOUT_MS = 120000;

const TOOLS = [
  {
    name: 'bangla_translate',
    description: 'Translate between Bangla (bn) and English (en), optional formal/casual tone. Returns { data: { text }, usage }. Billed 10 paisa per call.',
    path: '/v1/translate',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 1, maxLength: 5000, description: 'Source text.' },
        from: { type: 'string', enum: ['bn', 'en'], description: 'Source language.' },
        to: { type: 'string', enum: ['bn', 'en'], description: 'Target language.' },
        tone: { type: 'string', enum: ['formal', 'casual'], description: 'Optional tone.' },
      },
      required: ['text', 'from', 'to'],
      additionalProperties: false,
    },
  },
  {
    name: 'bangla_transliterate',
    description: 'Convert Banglish (Romanized Bengali) to Bangla script, or Bangla script to Banglish. Returns { data: { text }, usage }. Billed 5 paisa per call.',
    path: '/v1/transliterate',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 1, maxLength: 4000, description: 'Text to transliterate.' },
        direction: { type: 'string', enum: ['banglish_to_bangla', 'bangla_to_banglish'], description: 'Conversion direction.' },
      },
      required: ['text', 'direction'],
      additionalProperties: false,
    },
  },
  {
    name: 'bangla_chat',
    description: 'Chat completion routed across Gemini, OpenAI and Claude models. Returns { data: { reply, provider, model }, usage }. Billed 15 paisa (fast) or 75 paisa (smart) per call.',
    path: '/v1/chat',
    inputSchema: {
      type: 'object',
      properties: {
        messages: {
          type: 'array',
          minItems: 1,
          maxItems: 40,
          description: 'Conversation, oldest first.',
          items: {
            type: 'object',
            properties: {
              role: { type: 'string', enum: ['system', 'user', 'assistant'] },
              content: { type: 'string', minLength: 1, maxLength: 12000 },
            },
            required: ['role', 'content'],
            additionalProperties: false,
          },
        },
        tier: { type: 'string', enum: ['fast', 'smart', 'auto'], description: 'Optional routing tier (default auto).' },
      },
      required: ['messages'],
      additionalProperties: false,
    },
  },
  {
    name: 'bangla_tts',
    description: 'Bangla text-to-speech. Saves a WAV file and returns its path with mimeType and durationSec (audio base64 is not returned). Billed 15 paisa per 100 characters.',
    path: '/v1/tts',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 1, maxLength: 3000, description: 'Bangla text to speak.' },
        voice: { type: 'string', enum: ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'], description: 'Optional voice (default Kore).' },
        style: { type: 'string', maxLength: 200, description: 'Optional speaking style, e.g. "Warm news anchor".' },
      },
      required: ['text'],
      additionalProperties: false,
    },
  },
];

function readEnv(name) {
  const v = process.env[name];
  if (typeof v !== 'string') return '';
  const t = v.trim();
  return !t || t === '${' + name + '}' ? '' : t;
}

function baseUrl() {
  const raw = readEnv('BANGLA_API_BASE_URL') || DEFAULT_BASE_URL;
  let u;
  try { u = new URL(raw); } catch { return { error: 'BANGLA_API_BASE_URL is not a valid URL.' }; }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) {
    return { error: 'BANGLA_API_BASE_URL must use https (http only for localhost).' };
  }
  return { url: u.origin + u.pathname.replace(/\/+$/, '') };
}

const write = (m) => process.stdout.write(JSON.stringify(m) + '\n');
const toolError = (text) => ({ content: [{ type: 'text', text }], isError: true });

function statusMessage(status, apiMsg) {
  if (status === 401) return 'Bangla API rejected the key (401). Set a valid rb_ key in the BANGLA_API_KEY plugin variable.' + (apiMsg ? ' Server: ' + apiMsg : '');
  if (status === 402) return 'Insufficient wallet credit (402). Top up the BDT wallet in the Bangla API dashboard.';
  if (status === 429) return 'Rate limited by the Bangla API (429). Wait a moment and retry.';
  return 'Bangla API request failed with HTTP ' + status + (apiMsg ? ': ' + apiMsg : '.');
}

function saveWav(base64, mimeType) {
  const ext = mimeType === 'audio/mpeg' ? 'mp3' : 'wav';
  const file = join(tmpdir(), 'bangla-tts-' + Date.now() + '.' + ext);
  writeFileSync(file, Buffer.from(base64, 'base64'));
  return file;
}

async function callTool(name, args) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return toolError('Unknown tool: ' + name);
  const key = readEnv('BANGLA_API_KEY');
  if (!key) return toolError('Set BANGLA_API_KEY in the plugin settings (your rb_ key from the Bangla API dashboard).');
  const base = baseUrl();
  if (base.error) return toolError(base.error);

  let res;
  try {
    res = await fetch(base.url + tool.path, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(args ?? {}),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    return toolError('Could not reach the Bangla API at ' + base.url + ': ' + (e && e.message ? e.message : String(e)));
  }
  if (res.status >= 300 && res.status < 400) return toolError('The Bangla API redirected (HTTP ' + res.status + '). Check BANGLA_API_BASE_URL.');
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* non-JSON */ }
  const apiMsg = body && body.error && typeof body.error.message === 'string' ? body.error.message.slice(0, 300) : '';
  if (!res.ok) return toolError(statusMessage(res.status, apiMsg));
  if (!body || typeof body !== 'object') return toolError('The Bangla API did not return JSON. Check BANGLA_API_BASE_URL.');

  let data = body.data;
  if (tool.name === 'bangla_tts' && data && typeof data.audioBase64 === 'string') {
    const { audioBase64, ...rest } = data;
    data = { ...rest, audioFile: saveWav(audioBase64, rest.mimeType) };
  }
  const out = { data, usage: body.usage };
  return {
    content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
    isError: false,
    ...(body.usage ? { _meta: { usage: body.usage } } : {}),
  };
}

async function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => id !== undefined && write({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: (params && params.protocolVersion) || '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      });
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS.map(({ path, ...t }) => t) });
    case 'tools/call':
      if (!params || typeof params.name !== 'string') {
        return reply(toolError('tools/call needs a tool name.'));
      }
      return reply(await callTool(params.name, params.arguments || {}));
    default:
      if (id !== undefined) write({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
  }
}

let buf = '';
let pending = 0;
let ended = false;
const maybeExit = () => { if (ended && pending === 0) process.exit(0); };
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); continue; }
    pending++;
    handle(msg).catch((e) => {
      if (msg.id !== undefined) write({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: String(e && e.message ? e.message : e) } });
    }).finally(() => { pending--; maybeExit(); });
  }
});
process.stdin.on('end', () => { ended = true; maybeExit(); });
console.error('[rajibs-bangla-api] ready');
