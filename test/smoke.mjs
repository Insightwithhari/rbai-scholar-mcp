// Starts the server over stdio without a key and checks the MCP handshake, the tool list, a tool
// call without a key (which must fail clearly and send nothing), and the protocol errors. It needs
// no network and spends no searches.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const env = { ...process.env };
delete env.RBAI_SCHOLAR_KEY;
const server = spawn(process.execPath, [fileURLToPath(new URL('../index.mjs', import.meta.url))], {
  env,
  stdio: ['pipe', 'pipe', 'pipe'],
});

const waiting = new Map();
const stray = [];
createInterface({ input: server.stdout }).on('line', (line) => {
  const message = JSON.parse(line); // every stdout line must be JSON-RPC
  const key = JSON.stringify(message.id ?? null);
  const resolve = waiting.get(key);
  if (resolve) {
    waiting.delete(key);
    resolve(message);
  } else {
    stray.push(message);
  }
});
let stderr = '';
server.stderr.on('data', (chunk) => (stderr += chunk));

function request(id, method, params) {
  return new Promise((resolve, reject) => {
    waiting.set(JSON.stringify(id), resolve);
    server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    setTimeout(() => reject(new Error(`no answer to ${method}`)), 10_000).unref();
  });
}

const checks = [];
const check = (name, fn) => checks.push([name, fn]);

check('initialize answers with the protocol version, tools capability and server info', async () => {
  const reply = await request(1, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'smoke-test', version: '1.0.0' },
  });
  assert.equal(reply.result.protocolVersion, '2025-06-18');
  assert.ok(reply.result.capabilities.tools);
  assert.equal(reply.result.serverInfo.name, 'rbai-scholar-mcp');
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
});

check('tools/list returns the six tools, each with an object input schema', async () => {
  const reply = await request(2, 'tools/list', {});
  const names = reply.result.tools.map((tool) => tool.name);
  assert.deepEqual(names, [
    'search_corpus',
    'search_corpus_keyword',
    'get_papers',
    'find_similar_papers',
    'get_references',
    'get_citing_papers',
  ]);
  for (const tool of reply.result.tools) assert.equal(tool.inputSchema.type, 'object');
});

check('a tool call without a key fails clearly and names the variable and the key page', async () => {
  const reply = await request(3, 'tools/call', { name: 'search_corpus', arguments: { query: 'test' } });
  assert.equal(reply.result.isError, true);
  const text = reply.result.content[0].text;
  assert.match(text, /RBAI_SCHOLAR_KEY is not set/);
  assert.match(text, /nothing was sent/);
  assert.match(text, /thedreamlabinnovations\.com\/rbai-scholar#quickstart/);
});

check('ping answers with an empty result', async () => {
  const reply = await request(4, 'ping', {});
  assert.deepEqual(reply.result, {});
});

check('an unknown tool and an unknown method get JSON-RPC errors', async () => {
  assert.equal((await request(5, 'tools/call', { name: 'nope', arguments: {} })).error.code, -32602);
  assert.equal((await request(6, 'resources/list', {})).error.code, -32601);
});

check('a line that is not JSON gets a parse error', async () => {
  const reply = new Promise((resolve) => waiting.set('null', resolve));
  server.stdin.write('this is not json\n');
  assert.equal((await reply).error.code, -32700);
});

let failed = 0;
for (const [name, fn] of checks) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (failure) {
    failed += 1;
    console.log(`FAIL ${name}\n     ${failure.message}`);
  }
}
server.stdin.end();
await new Promise((resolve) => server.on('exit', resolve));
if (stray.length) {
  failed += 1;
  console.log(`FAIL unexpected stdout messages: ${JSON.stringify(stray)}`);
}
console.log(`stderr: ${stderr.trim()}`);
console.log(failed ? `${failed} check(s) failed` : `all ${checks.length} checks passed`);
process.exitCode = failed ? 1 : 0;
