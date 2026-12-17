// Stdio proof: initialize, tools/list, one tools/call per tool. Spends wallet credit.
// Pass --list-only to skip the paid tool calls.
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const key = process.env.BANGLA_API_KEY || '';
const redact = (s) => (key ? s.split(key).join('[REDACTED]') : s);

// Launch exactly as mcp.json says: same command and args, cwd = plugin root (the
// default cwd when mcp.json omits cwd), env from plugin variables. Start from an
// unrelated cwd so a relative arg only resolves if the host sets cwd to the root.
import { readFileSync } from 'node:fs';
const mcp = JSON.parse(readFileSync(join(root, 'mcp.json'), 'utf8'));
const srv = Object.values(mcp.mcpServers)[0];
const subst = (v) => v.replaceAll('\${PLUGIN_ROOT}', root);
const listOnly = process.argv.includes('--list-only');
const child = spawn(srv.command, (srv.args || []).map(subst), {
  cwd: srv.cwd ? subst(srv.cwd) : root,
  env: { ...process.env, PLUGIN_ROOT: root },
  stdio: ['pipe', 'pipe', 'pipe'],
});
let stderr = '';
child.stderr.on('data', (d) => (stderr += d));
const waiting = new Map();
let buf = '';
child.stdout.on('data', (d) => {
  buf += d;
  let nl;
  while ((nl = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    const w = waiting.get(msg.id);
    if (w) { waiting.delete(msg.id); w(msg); }
  }
});
let nextId = 1;
const rpc = (method, params) => new Promise((resolve) => {
  const id = nextId++;
  waiting.set(id, resolve);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});

const calls = [
  ['bangla_translate', { text: 'আমি তোমাকে ভালোবাসি', from: 'bn', to: 'en' }],
  ['bangla_transliterate', { text: 'ami tomake bhalobashi', direction: 'banglish_to_bangla' }],
  ['bangla_chat', { messages: [{ role: 'user', content: 'বাংলাদেশের রাজধানী কোনটি? এক শব্দে উত্তর দাও।' }], tier: 'fast' }],
  ['bangla_tts', { text: 'শুভ সকাল' }],
];

const report = { launch: { command: srv.command, args: srv.args, cwd: srv.cwd || '(omitted, defaults to plugin root)' }, baseUrl: process.env.BANGLA_API_BASE_URL || '(default)', steps: [] };
const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prove', version: '0' } });
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
report.steps.push({ step: 'initialize', pass: !!init.result?.serverInfo, serverInfo: init.result?.serverInfo, protocolVersion: init.result?.protocolVersion });
const list = await rpc('tools/list', {});
const names = (list.result?.tools || []).map((t) => t.name);
report.steps.push({ step: 'tools/list', pass: calls.every(([n]) => names.includes(n)), tools: names });

let spent = 0;
for (const [name, args] of (listOnly ? [] : calls)) {
  const t0 = Date.now();
  const r = await rpc('tools/call', { name, arguments: args });
  const res = r.result || {};
  const text = res.content?.[0]?.text || JSON.stringify(r.error || {});
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* error text */ }
  const usage = parsed?.usage;
  if (usage?.costPaisa) spent += usage.costPaisa;
  const step = { step: 'tools/call ' + name, pass: !res.isError && !!parsed?.data, ms: Date.now() - t0, usage };
  if (name === 'bangla_tts' && parsed?.data?.audioFile) {
    step.audioFile = parsed.data.audioFile;
    step.audioBytes = existsSync(parsed.data.audioFile) ? statSync(parsed.data.audioFile).size : 0;
    step.pass = step.pass && step.audioBytes > 44;
    step.data = { ...parsed.data };
  } else {
    step.data = parsed?.data ?? redact(text).slice(0, 300);
  }
  report.steps.push(step);
}

// Free check: missing key must fail locally without a network call.
child.stdin.end();
const nokey = spawn(srv.command, (srv.args || []).map(subst), { cwd: srv.cwd ? subst(srv.cwd) : root, env: { ...process.env, BANGLA_API_KEY: '' }, stdio: ['pipe', 'pipe', 'ignore'] });
const nokeyOut = await new Promise((resolve) => {
  let o = '';
  nokey.stdout.on('data', (d) => (o += d));
  nokey.on('close', () => resolve(o));
  nokey.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'bangla_translate', arguments: { text: 'x', from: 'en', to: 'bn' } } }) + '\n');
});
const nk = JSON.parse(nokeyOut.trim().split('\n').pop());
report.steps.push({ step: 'no-key guard', pass: nk.result?.isError === true && /BANGLA_API_KEY/.test(nk.result.content[0].text), text: nk.result?.content?.[0]?.text });

report.spentPaisa = spent;
report.mode = listOnly ? 'list-only (no paid calls)' : 'full';
report.stderr = redact(stderr).trim();
console.log(redact(JSON.stringify(report, null, 2)));
