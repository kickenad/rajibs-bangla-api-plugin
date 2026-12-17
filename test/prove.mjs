// HTTP proof for the hosted MCP server declared in mcp.json.
// Default: validate JSON files, then POST initialize without a key (expects 401; free).
// --with-key: also POST initialize + tools/list with BANGLA_API_KEY (free methods).
// Never calls tools/call, so nothing is billed.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = (process.env.BANGLA_API_KEY || '').trim();
const withKey = process.argv.includes('--with-key');
const steps = [];
const check = (step, pass, extra = {}) => steps.push({ step, pass, ...extra });

const manifest = JSON.parse(readFileSync(join(root, '.cursor-plugin/plugin.json'), 'utf8'));
const mcp = JSON.parse(readFileSync(join(root, 'mcp.json'), 'utf8'));
check('manifest name', /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(manifest.name), { name: manifest.name });
check('logo exists', !!manifest.logo && existsSync(join(root, manifest.logo)), { logo: manifest.logo });
const servers = Object.entries(mcp.mcpServers);
check('every server has https url, no local command', servers.every(([, s]) => typeof s.url === 'string' && s.url.startsWith('https://') && !s.command), { servers: servers.map(([n, s]) => [n, s.url]) });
const declared = Object.keys(manifest.variables?.properties || {});
const used = [...JSON.stringify(mcp).matchAll(/\$\{([A-Z0-9_]+)\}/g)].map((m) => m[1]);
check('every VAR declared in manifest', used.every((v) => declared.includes(v)), { used, declared });
check('no local stdio server in repo', !existsSync(join(root, 'server.mjs')));

const [, srv] = servers[0];
const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
for (const [k, v] of Object.entries(srv.headers || {})) headers[k] = v.replaceAll('\${BANGLA_API_KEY}', key);
const post = async (body, h = headers) => {
  const r = await fetch(srv.url, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, ct: r.headers.get('content-type'), json };
};
const initBody = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'prove', version: '0' } } };

const noAuth = { ...headers }; delete noAuth.Authorization;
const anon = await post(initBody, noAuth);
check('endpoint reachable without key (expects 401)', anon.status === 401, { status: anon.status, body: anon.json });

if (withKey) {
  if (!key) check('--with-key needs BANGLA_API_KEY', false);
  else {
    const init = await post(initBody);
    check('initialize', init.status === 200 && !!init.json?.result?.serverInfo, { status: init.status, protocolVersion: init.json?.result?.protocolVersion, serverInfo: init.json?.result?.serverInfo, body: init.status !== 200 ? init.json : undefined });
    const list = await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const tools = (list.json?.result?.tools || []).map((t) => t.name);
    check('tools/list', list.status === 200 && tools.length > 0, { status: list.status, tools });
  }
}
const out = JSON.stringify({ url: srv.url, steps }, null, 2);
console.log(key ? out.split(key).join('[REDACTED]') : out);
process.exit(steps.every((s) => s.pass) ? 0 : 1);
