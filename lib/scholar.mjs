// Sends one tool call to the hosted RBAi Scholar REST API with the user's own key, and turns the
// answer into an MCP tool result. It keeps no state: no cache, no retries and no limits of its own,
// because the service already enforces each key's daily allowance.
import { readFileSync } from 'node:fs';
import { ROUTES } from './tools.mjs';

export const API_BASE = 'https://scholar.thedreamlabinnovations.com/v1/corpus';
export const KEY_PAGE = 'https://thedreamlabinnovations.com/rbai-scholar#quickstart';
export const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

// The service has answered every documented search well inside this. It only stops a call that hangs.
const TIMEOUT_MS = 60_000;

export const NO_KEY_MESSAGE =
  'RBAI_SCHOLAR_KEY is not set, so nothing was sent to RBAi Scholar. ' +
  `Get a free key (20 searches a day) at ${KEY_PAGE}, then set it in this server's environment, ` +
  'for example "env": { "RBAI_SCHOLAR_KEY": "rbai_sk_..." } in your MCP client\'s configuration.';

const textResult = (text, isError = false) => ({ content: [{ type: 'text', text }], isError });

export async function callTool(name, args, key) {
  if (typeof key !== 'string' || key.trim() === '') return textResult(NO_KEY_MESSAGE, true);
  const route = ROUTES[name];
  let response;
  try {
    response = await fetch(API_BASE + route.path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key.trim(),
        'User-Agent': `rbai-scholar-mcp/${VERSION} (local MCP server)`,
      },
      body: JSON.stringify(route.body(args ?? {})),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const why = error?.name === 'TimeoutError' ? `no answer within ${TIMEOUT_MS / 1000} seconds` : String(error?.message ?? error);
    return textResult(`Could not reach RBAi Scholar (${why}). Check the network connection and try again.`, true);
  }
  const body = await response.text();
  if (!response.ok) return textResult(describeError(response, body), true);
  const type = response.headers.get('content-type') ?? '';
  if (!type.includes('json') || args?.format === 'json') return textResult(body);
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return textResult(body);
  }
  return textResult(formatAnswer(data));
}

const HINTS = {
  missing_api_key: 'Check that RBAI_SCHOLAR_KEY holds your key.',
  quota_exceeded: "Today's searches for this key are used up. They come back at 00:00 UTC (5:30 am in India).",
  rate_limited: 'Too many requests in a second. Wait a moment and try again.',
  paper_not_found: 'The paper is not in RBAi Scholar, but it may still exist: check it at https://doi.org or PubMed. This call did not count.',
  paper_not_searchable: 'Start from another paper. This call did not count.',
  no_citation_data: "If you used the paper's PubMed ID, try its DOI. This call did not count.",
};

export function describeError(response, body) {
  let data = {};
  try {
    data = JSON.parse(body);
  } catch {
    // Not JSON: report the status and the start of the text below.
  }
  const code = typeof data.code === 'string' ? data.code : '';
  const said = typeof data.error === 'string' ? data.error : body.slice(0, 300).trim();
  const parts = [`RBAi Scholar answered HTTP ${response.status}${code ? ` (${code})` : ''}: ${said}`];
  if (HINTS[code]) parts.push(HINTS[code]);
  const retryAfter = response.headers.get('retry-after');
  if (retryAfter) parts.push(`Retry after ${retryAfter} seconds.`);
  return parts.join(' ');
}

// The answer's own top-level facts, in a fixed order, when they are present.
const FACTS = [
  ['query', 'Query'],
  ['mode', 'Mode'],
  ['keywordExpression', 'Read as'],
  ['requested', 'Requested'],
  ['count', 'Papers returned'],
  ['total', 'Total'],
  ['inCorpus', 'In RBAi Scholar'],
  ['listed', 'Can be paged through'],
  ['order', 'Order'],
  ['corpusSize', 'Abstracts searched'],
  ['tookMs', 'Took (ms)'],
];

export function formatAnswer(data) {
  const lines = [];
  for (const key of ['seed', 'paper']) {
    if (data[key] && typeof data[key] === 'object') lines.push(`${key === 'seed' ? 'Starting paper' : 'Paper'}: ${describePaper(data[key])}`);
  }
  for (const [key, label] of FACTS) {
    const value = data[key];
    if (value !== undefined && value !== null && value !== '') lines.push(`${label}: ${typeof value === 'object' ? JSON.stringify(value) : value}`);
  }
  for (const note of [].concat(data.notices ?? [])) {
    lines.push(`Note: ${typeof note === 'string' ? note : note?.message ?? JSON.stringify(note)}`);
  }
  if (typeof data.yearNote === 'string') lines.push(`Note: ${data.yearNote}`);
  const results = Array.isArray(data.results) ? data.results : [];
  results.forEach((paper, index) => lines.push('', ...paperLines(paper, index)));
  if (Array.isArray(data.notFound) && data.notFound.length) {
    lines.push('', `Not in RBAi Scholar: ${data.notFound.join(', ')}. RBAi Scholar holds biomedical journal abstracts, not every publication, so check these at https://doi.org or PubMed.`);
  }
  if (Array.isArray(data.unrecognized) && data.unrecognized.length) {
    lines.push('', `Not a PubMed ID or DOI: ${data.unrecognized.join(', ')}`);
  }
  if (!results.length && !lines.length) return JSON.stringify(data);
  return lines.join('\n');
}

function describePaper(paper) {
  const ids = [paper.doi && `DOI ${paper.doi}`, paper.pmid && `PMID ${paper.pmid}`].filter(Boolean).join(', ');
  return `"${paper.title ?? '(no title)'}"${paper.year ? ` (${paper.year})` : ''}${ids ? `, ${ids}` : ''}`;
}

function paperLines(paper, index) {
  const lines = [`[${paper.rank ?? index + 1}] ${paper.title ?? '(no title)'}`];
  const who = [paper.authors, paper.year && `(${paper.year})`].filter(Boolean).join(' ');
  const byline = [who, paper.journal].filter(Boolean).join(' · ');
  if (byline) lines.push(`    ${byline}`);
  const facts = [
    paper.doi && `DOI: ${paper.doi}`,
    paper.pmid && `PMID: ${paper.pmid}`,
    Number.isFinite(paper.citations) && `${paper.citations} citations`,
    paper.isOpenAccess && `open access${paper.oaStatus ? ` (${paper.oaStatus})` : ''}`,
    Array.isArray(paper.studyTypes) && paper.studyTypes.length && `study types: ${paper.studyTypes.join(', ')}`,
    Number.isFinite(paper.similarity) && `similarity ${Math.round(paper.similarity * 1000) / 10}%`,
  ].filter(Boolean);
  if (facts.length) lines.push(`    ${facts.join(' · ')}`);
  if (paper.abstract) lines.push(`    Abstract: ${paper.abstract}`);
  return lines;
}
