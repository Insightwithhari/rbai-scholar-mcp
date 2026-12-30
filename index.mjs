#!/usr/bin/env node
// RBAi Scholar MCP server for the user's own computer. It speaks MCP over stdio (one JSON-RPC
// message per line) and passes each tool call to the hosted RBAi Scholar REST API with the key in
// RBAI_SCHOLAR_KEY. Only JSON-RPC goes to stdout; anything else goes to stderr.
import { createInterface } from 'node:readline';
import { TOOLS } from './lib/tools.mjs';
import { callTool, VERSION } from './lib/scholar.mjs';

// Newest first. A client asking for another version gets the newest, as the MCP lifecycle allows.
const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS =
  'RBAi Scholar searches more than 24 million biomedical journal abstracts. Use search_corpus for questions in ' +
  'plain words, and put a required term in double quotes inside the question. Use search_corpus_keyword for gene ' +
  'symbols, variants, accessions and Boolean queries. Cite each paper by its DOI or PMID. Every tool call is one ' +
  "search from the key's daily allowance (20 a day on a free key).";

const TOOL_NAMES = new Set(TOOLS.map((tool) => tool.name));

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const error = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

async function handle(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) return error(null, -32600, 'Invalid Request');
  const { id, method, params } = message;
  // A message without a method is a response, and one without an id is a notification
  // (notifications/initialized, notifications/cancelled). Neither gets an answer.
  if (typeof method !== 'string' || id === undefined || id === null) return null;
  switch (method) {
    case 'initialize': {
      const asked = params?.protocolVersion;
      return ok(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'rbai-scholar-mcp', title: 'RBAi Scholar', version: VERSION },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: TOOLS });
    case 'tools/call': {
      const name = params?.name;
      if (!TOOL_NAMES.has(name)) return error(id, -32602, `Unknown tool: ${name}`);
      const args = params?.arguments;
      if (args !== undefined && (typeof args !== 'object' || args === null || Array.isArray(args))) {
        return error(id, -32602, 'arguments must be an object');
      }
      return ok(id, await callTool(name, args ?? {}, process.env.RBAI_SCHOLAR_KEY));
    }
    default:
      return error(id, -32601, `Method not found: ${method}`);
  }
}

async function answer(message) {
  try {
    return await handle(message);
  } catch (failure) {
    process.stderr.write(`rbai-scholar-mcp: ${failure?.stack ?? failure}\n`);
    const id = message && typeof message === 'object' && !Array.isArray(message) ? message.id ?? null : null;
    return error(id, -32603, 'Internal error');
  }
}

function send(reply) {
  process.stdout.write(JSON.stringify(reply) + '\n');
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
lines.on('line', async (line) => {
  if (line.trim() === '') return;
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    send(error(null, -32700, 'Parse error'));
    return;
  }
  if (Array.isArray(parsed)) {
    // Batches came from protocol 2025-03-26. Answer them with one array, leaving out notifications.
    if (parsed.length === 0) {
      send(error(null, -32600, 'Invalid Request'));
      return;
    }
    const replies = (await Promise.all(parsed.map(answer))).filter(Boolean);
    if (replies.length) send(replies);
    return;
  }
  const reply = await answer(parsed);
  if (reply) send(reply);
});

if (!process.env.RBAI_SCHOLAR_KEY) {
  process.stderr.write(
    'rbai-scholar-mcp: RBAI_SCHOLAR_KEY is not set. Tools will answer with an error until it is. ' +
      'Free key: https://thedreamlabinnovations.com/rbai-scholar#quickstart\n',
  );
}
