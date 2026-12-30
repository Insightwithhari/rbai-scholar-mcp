// The six RBAi Scholar tools and the REST route each one calls. Names and inputs match the hosted
// MCP server's tools, and the inputs are the REST API's own fields (docs/api.md in
// github.com/Insightwithhari/rbai-scholar), so each call is passed through unchanged.

const STUDY_TYPES = [
  'randomized controlled trial',
  'clinical trial',
  'meta-analysis',
  'systematic review',
  'review',
  'practice guideline',
  'case report',
  'observational study',
];

const FORMAT = {
  type: 'string',
  enum: ['json', 'ris', 'bibtex'],
  description:
    'Leave out for a readable list. "ris" (Zotero, Mendeley, EndNote) or "bibtex" (Zotero, Mendeley, LaTeX) returns the same papers as a citation file. "json" returns the API answer as it came.',
};

// The most papers each kind of call returns, as the hosted service sets them (TOP_K_MAX in
// service/src/lib/searchLimits.mjs of RBAi Scholar, read 31 Dec 2026). The service refuses a larger
// topK with the limit named, so this connector only describes the limits and adds none of its own.
const TOP_K_400 = { type: 'integer', minimum: 1, description: 'Number of results to return (default 20, max 400).' };
const TOP_K_200 = { type: 'integer', minimum: 1, description: 'Number of results to return (default 20, max 200).' };
const TOP_K_100 = {
  type: 'integer',
  minimum: 1,
  description: 'Number of papers to return (default 20, max 100; offset reads the next ones).',
};

const OFFSET_200 = {
  type: 'integer',
  minimum: 0,
  description: 'Skip this many ranked papers to get the next page: 0, then topK, then 2 x topK. offset + topK is at most 200.',
};

const OFFSET_500 = {
  type: 'integer',
  minimum: 0,
  description: 'Skip this many papers to get the next page. offset + topK is at most 500.',
};

const ID = {
  type: 'string',
  description: 'One paper, by PubMed ID (e.g. "21376230") or DOI (e.g. "10.1016/j.cell.2011.02.013").',
};

const FILTERS = {
  yearFrom: { type: 'integer', description: 'Only papers published in this year or later.' },
  yearTo: { type: 'integer', description: 'Only papers published in this year or earlier.' },
  isOpenAccess: { type: 'boolean', description: 'Only open-access papers.' },
  oaStatus: { type: 'string', description: 'Open-access status as OpenAlex records it, such as "gold", "green" or "closed".' },
  minCitations: { type: 'integer', minimum: 0, description: 'Only papers with at least this many citations.' },
  type: {
    type: 'string',
    description: 'Work type, such as "article". Nearly every paper is an article, so use studyType to find trials, reviews or guidelines.',
  },
  studyType: {
    type: 'array',
    items: { type: 'string', enum: STUDY_TYPES },
    description:
      'Only papers that PubMed classes as any of these study types (papers with a PubMed ID). "clinical trial" includes randomized controlled trials, and "review" includes systematic reviews.',
  },
  journal: { type: 'string', description: 'Journal name, matched as whole words in any case.' },
  author: { type: 'string', description: 'Author name, matched as whole words in any case, such as "Doudna".' },
  language: { type: 'string', description: 'Language code, such as "en".' },
  titleSearch: { type: 'string', description: 'Words of the title, matched as whole words in any case.' },
};

const LOOKUP = {
  doi: { type: 'string', description: 'Look up one paper by its exact DOI.' },
  pmid: { type: 'string', description: 'Look up one paper by its PubMed ID.' },
};

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };

const searchInput = (queryDescription, topK) => ({
  type: 'object',
  properties: {
    query: { type: 'string', description: queryDescription },
    topK,
    offset: OFFSET_200,
    format: FORMAT,
    ...FILTERS,
    ...LOOKUP,
  },
  required: ['query'],
});

export const TOOLS = [
  {
    name: 'search_corpus',
    title: 'Search by meaning',
    description:
      'Searches more than 24 million biomedical journal abstracts (more than 20 million of them in PubMed) by meaning. Write the question in plain words. To require a term, put it in double quotes inside the question, and only papers that contain it come back, ranked by what the question means (hybrid search), for example: role of "MDM2" in stabilising mutant p53. Returns papers with title, authors, year, journal, DOI, PMID, citation count and abstract. Each call is one search from your key\'s daily allowance.',
    inputSchema: searchInput(
      'The question or topic in plain words, up to 8,000 bytes (8,000 characters of plain English). Put a required term in double quotes.',
      TOP_K_400,
    ),
    annotations: { title: 'Search by meaning', ...READ_ONLY },
  },
  {
    name: 'search_corpus_keyword',
    title: 'Search by exact terms',
    description:
      'Searches the same abstracts by exact terms: gene symbols (TP53), variants (p.Gly12Asp, rs334), accessions, trial IDs and "quoted phrases". Terms are combined with AND. OR joins alternatives, NOT or -term leaves a term out, and quoted words must be adjacent. Use search_corpus for questions in plain words. Each call is one search.',
    inputSchema: searchInput('Keyword or Boolean query, such as: BRCA1 AND "homologous recombination" NOT mouse', TOP_K_200),
    annotations: { title: 'Search by exact terms', ...READ_ONLY },
  },
  {
    name: 'get_papers',
    title: 'Look up papers',
    description:
      'Looks up to 50 papers by PubMed ID or DOI in one call, for example to check that a reference list is real. Returns each paper found, and lists the identifiers that are not in RBAi Scholar. A paper that is not in RBAi Scholar can still exist, so check it at doi.org or PubMed. One call is one search, however many identifiers it holds.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 50,
          description: 'PubMed IDs or DOIs, in any common form, up to 50.',
        },
        format: FORMAT,
      },
      required: ['ids'],
    },
    annotations: { title: 'Look up papers', ...READ_ONLY },
  },
  {
    name: 'find_similar_papers',
    title: 'Find similar papers',
    description:
      'Finds the papers closest in meaning to one paper in RBAi Scholar, given by PubMed ID or DOI, leaving the paper itself out. Takes the same filters as search_corpus. Each call is one search, and a paper that is not in RBAi Scholar is not counted.',
    inputSchema: {
      type: 'object',
      properties: { id: ID, topK: TOP_K_400, offset: OFFSET_200, format: FORMAT, ...FILTERS },
      required: ['id'],
    },
    annotations: { title: 'Find similar papers', ...READ_ONLY },
  },
  {
    name: 'get_references',
    title: 'List references',
    description:
      'Lists the papers that one paper cites, among the papers in RBAi Scholar, and says how many works it cites in all. Citation links come from OpenAlex. Each call is one search, and a paper whose reference list is not available is not counted.',
    inputSchema: {
      type: 'object',
      properties: { id: ID, topK: TOP_K_100, offset: OFFSET_500, format: FORMAT },
      required: ['id'],
    },
    annotations: { title: 'List references', ...READ_ONLY },
  },
  {
    name: 'get_citing_papers',
    title: 'List citing papers',
    description:
      'Lists the papers in RBAi Scholar that cite one paper, up to the 500 most cited of them, and says how often the paper is cited in all. Citation links come from OpenAlex. Each call is one search, and a paper whose citing papers are not available is not counted.',
    inputSchema: {
      type: 'object',
      properties: { id: ID, topK: TOP_K_100, offset: OFFSET_500, format: FORMAT },
      required: ['id'],
    },
    annotations: { title: 'List citing papers', ...READ_ONLY },
  },
];

// Which REST route each tool calls, and the body it sends. The tool's arguments are the route's
// own fields, so they go through as they are.
export const ROUTES = {
  search_corpus: { path: '/search', body: (args) => ({ ...args, mode: 'semantic' }) },
  search_corpus_keyword: { path: '/search', body: (args) => ({ ...args, mode: 'keyword' }) },
  get_papers: { path: '/papers', body: (args) => args },
  find_similar_papers: { path: '/similar', body: (args) => args },
  get_references: { path: '/references', body: (args) => args },
  get_citing_papers: { path: '/citing', body: (args) => args },
};
