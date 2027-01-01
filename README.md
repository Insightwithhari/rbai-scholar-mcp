<p align="center">
  <img alt="The RBAi Scholar mark: an open book with a network of citation nodes" src="https://raw.githubusercontent.com/Insightwithhari/rbai-scholar-mcp/main/assets/rbai-scholar-logo.svg" width="96">
</p>

<h1 align="center">RBAi Scholar MCP server</h1>

<p align="center"><b>PubMed and biomedical literature search for AI apps, from your own computer.</b></p>

<!-- Each badge states one fact and links to the page that proves it. Star, fork and download counts are left out
on purpose, and so is a CI badge, because GitHub Actions don't run on this account for now. -->
<p align="center">
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-64748B"></a>
  <a href="package.json"><img alt="Needs Node.js 18 or newer" src="https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white"></a>
  <a href="package.json"><img alt="No dependencies" src="https://img.shields.io/badge/dependencies-none-0B65C9"></a>
  <a href="https://doi.org/10.64898/2026.11.26.769466"><img alt="bioRxiv preprint, DOI 10.64898/2026.11.26.769466" src="https://img.shields.io/badge/bioRxiv-10.64898%2F2026.11.26.769466-B31B1B"></a>
  <a href="https://huggingface.co/spaces/thdi/rbai-scholar"><img alt="Try RBAi Scholar's search in a Hugging Face Space" src="https://huggingface.co/datasets/huggingface/badges/raw/main/open-in-hf-spaces-sm.svg"></a>
  <!-- npm: once the package is published, add this badge here and change the npx lines below to npx -y rbai-scholar-mcp:
  <a href="https://www.npmjs.com/package/rbai-scholar-mcp"><img alt="npm version" src="https://img.shields.io/npm/v/rbai-scholar-mcp?label=npm&color=0B65C9"></a> -->
  <!-- Zenodo: if Zenodo is switched on for this repository too, add its concept DOI badge here, as rbai-cli's README does:
  <a href="https://doi.org/10.5281/zenodo.NUMBER"><img alt="DOI 10.5281/zenodo.NUMBER" src="https://zenodo.org/badge/DOI/10.5281/zenodo.NUMBER.svg"></a> -->
</p>

<p align="center">
  <a href="https://thedreamlabinnovations.com/rbai-scholar?utm_source=github&utm_medium=readme&utm_campaign=rbai-scholar-mcp#quickstart">Get a free key</a> ·
  <a href="#add-it-to-your-app">Add it to your app</a> ·
  <a href="#tools">Tools</a> ·
  <a href="https://github.com/Insightwithhari/rbai-scholar">Docs and benchmark</a>
</p>

<p align="center">
  <img alt="RBAi Scholar: 24.6 million biomedical abstracts, searched by meaning. 20M+ in PubMed. REST API and MCP server. Free API key, 20 searches a day." src="https://raw.githubusercontent.com/Insightwithhari/rbai-scholar-mcp/main/assets/rbai-scholar-card.png" width="720">
</p>

**Most people don't need this connector.** ChatGPT, Claude, Cursor and VS Code connect to RBAi Scholar's
[hosted address](https://github.com/Insightwithhari/rbai-scholar#2-add-rbai-scholar-to-your-app),
`https://scholar.thedreamlabinnovations.com/v1/mcp`, directly, with nothing to install. This connector is for apps
that can start an MCP server on your own computer but can't connect to one by its address.

A small MCP server that runs on your own computer and lets an AI app search [RBAi Scholar](https://thedreamlabinnovations.com/rbai-scholar?utm_source=github&utm_medium=readme&utm_campaign=rbai-scholar-mcp): more than 24 million biomedical journal abstracts, more than 20 million of them in PubMed, searched by meaning, by exact terms, or both at once. It works in Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, Kiro and other apps that start local MCP servers.

How the search works, and how it compared with PubMed, OpenAlex and LitSense 2.0 in a benchmark, is in the preprint by Chaudhary and Chowhan (2026), [doi:10.64898/2026.11.26.769466](https://doi.org/10.64898/2026.11.26.769466).

**What is open and what isn't.** This package is only a connector. It talks to your AI app over stdio, sends each tool call to the RBAi Scholar API with your own key, and hands the answer back. The search service itself is hosted by The Dream Lab Innovations and is closed source. This connector's code is open under the MIT licence.

**What it costs.** You need your own RBAi Scholar key. A free key gives 20 searches a day, and a Pro key 500. Each tool call is one search, and the allowance resets at 00:00 UTC (5:30 am in India). The connector holds no key of its own, keeps no cache and adds no limits, so your key's daily allowance on the server is the only limit.

## What your app gets back

Your AI app calls a tool, for example `search_corpus` with `{"query": "how do chaperones prevent protein aggregation", "topK": 3}`, and the connector hands back a list the app can read. Here is the start of that list for a search we ran on 31 December 2026, formatted by the connector's own code in `lib/scholar.mjs`. The abstracts and a note about publication years are left out:

```text
Query: how do chaperones prevent protein aggregation
Mode: semantic
Papers returned: 3
Abstracts searched: 24610186
Took (ms): 3745

[1] Chaperone-like food components: from basic concepts to food applications
    Ali Akbari, Fatemeh Bamdad, Jianping Wu (2018) · Food & Function
    DOI: 10.1039/c7fo01902e · PMID: 29955734 · 21 citations · study types: review · similarity 75.7%

[2] Protein Folding Assisted by Chaperones
    Júlio C. Borges, Carlos H.I. Ramos (2005) · Protein and Peptide Letters
    DOI: 10.2174/0929866053587165 · PMID: 15777275 · 188 citations · study types: review · similarity 79.6%

[3] Aha1 Can Act as an Autonomous Chaperone to Prevent Aggregation of Stressed Proteins
    Vishwadeepak Tripathi, Stefanie Darnauer, Nadine R. Hartwig, Wolfgang M.J. Obermann (2014) · Journal of Biological Chemistry
    DOI: 10.1074/jbc.m114.590141 · PMID: 25378400 · 34 citations · open access (hybrid) · similarity 71.6%
```

The connector also asks the app to cite each paper by its DOI or PubMed ID, so that you can look each one up. RBAi Scholar keeps adding papers, so the same search can bring back a slightly different list later.

## What you need

- [Node.js](https://nodejs.org) 18 or newer. The package has no other dependencies.
- An RBAi Scholar key. Enter your email on [the RBAi Scholar page](https://thedreamlabinnovations.com/rbai-scholar?utm_source=github&utm_medium=readme&utm_campaign=rbai-scholar-mcp#quickstart), type the code that arrives, and copy the key. It starts with `rbai_sk_` and works about a minute later.

## Add it to your app

The package isn't on npm yet, so `npx` starts it straight from this GitHub repository, as the examples below show. Once it is on npm, `npx -y rbai-scholar-mcp` will work too.

The server reads the key from the `RBAI_SCHOLAR_KEY` environment variable. Put the key in your app's configuration, never in a file you commit.

**Claude Desktop** (`claude_desktop_config.json`), **Cursor** (`~/.cursor/mcp.json`), **Kiro**, **Windsurf** and other apps that start local servers:

```json
{
  "mcpServers": {
    "rbai-scholar": {
      "command": "npx",
      "args": ["-y", "github:Insightwithhari/rbai-scholar-mcp"],
      "env": { "RBAI_SCHOLAR_KEY": "rbai_sk_your_key_here" }
    }
  }
}
```

On Windows, if the app can't find `npx`, use `"command": "cmd"` with `"args": ["/c", "npx", "-y", "github:Insightwithhari/rbai-scholar-mcp"]`.

**Claude Code:**

```bash
claude mcp add rbai-scholar --env RBAI_SCHOLAR_KEY=rbai_sk_your_key_here -- npx -y github:Insightwithhari/rbai-scholar-mcp
```

**VS Code** (`.vscode/mcp.json`). VS Code asks for the key the first time, so it isn't written into the file:

```json
{
  "inputs": [
    { "type": "promptString", "id": "rbai-scholar-key", "description": "RBAi Scholar API key (rbai_sk_...)", "password": true }
  ],
  "servers": {
    "rbai-scholar": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:Insightwithhari/rbai-scholar-mcp"],
      "env": { "RBAI_SCHOLAR_KEY": "${input:rbai-scholar-key}" }
    }
  }
}
```

**From a copy of this repository**, use `"command": "node"` and `"args": ["/path/to/rbai-scholar-mcp/index.mjs"]` instead of `npx`.

**No install at all.** RBAi Scholar also runs as a hosted MCP server at `https://scholar.thedreamlabinnovations.com/v1/mcp`. claude.ai, Claude Desktop and ChatGPT connect to it with an email sign-in and need neither this package nor a key. Setup for every app is in [docs/mcp.md](https://github.com/Insightwithhari/rbai-scholar/blob/main/docs/mcp.md).

## Tools

| Tool | Use it for |
|---|---|
| `search_corpus` | a question in plain words, matched by meaning. Put a term in double quotes to require it: `role of "MDM2" in stabilising mutant p53` |
| `search_corpus_keyword` | exact terms: gene symbols (`TP53`), variants (`p.Gly12Asp`, `rs334`), accessions, `"quoted phrases"`, `AND`, `OR`, `NOT` |
| `get_papers` | up to 50 PubMed IDs or DOIs in one call, for example to check that a reference list is real |
| `find_similar_papers` | the papers closest in meaning to one paper |
| `get_references` | the papers one paper cites, among the papers in RBAi Scholar |
| `get_citing_papers` | the papers in RBAi Scholar that cite one paper |

The search tools take filters for year, study type (such as meta-analysis or randomized controlled trial), author, journal, open access, citation count and language. Every tool takes `format`: `ris` or `bibtex` returns a citation file for Zotero, Mendeley, EndNote or LaTeX, and `json` returns the API's answer as it came. Every input is described in the tool list the server sends, and in RBAi Scholar's [REST API reference](https://github.com/Insightwithhari/rbai-scholar/blob/main/docs/api.md).

## When something goes wrong

| You see | What to do |
|---|---|
| `RBAI_SCHOLAR_KEY is not set, so nothing was sent to RBAi Scholar` | add the key to the server's `env` in your app's configuration, then restart the app |
| `HTTP 403 (invalid_api_key)` | a new key needs about a minute. After regenerating a key, use the new one |
| `HTTP 429 (quota_exceeded)` | the day's searches are used up. They come back at 00:00 UTC, or upgrade to Pro |
| `HTTP 404 (paper_not_found)` | the paper isn't in RBAi Scholar. It may still exist, so check it at doi.org or PubMed. This call didn't count |
| `Could not reach RBAi Scholar` | check the network connection. The connector gives up on a call after 60 seconds |

## Privacy

The connector sends your queries and your key only to `scholar.thedreamlabinnovations.com`, and it writes nothing to disk. It identifies itself to the service with the User-Agent `rbai-scholar-mcp/<version>`. How the service handles your data is described in RBAi Scholar's [security notes](https://github.com/Insightwithhari/rbai-scholar/blob/main/docs/security.md).

## Development

`npm test` starts the server without a key and checks the MCP handshake, the tool list, a keyless call and the protocol errors. It needs no network and spends no searches.

## Related

- [Insightwithhari/rbai-scholar](https://github.com/Insightwithhari/rbai-scholar) holds RBAi Scholar's API and MCP documentation, ready-made configurations for the hosted server, an agent skill, and the benchmark with its scorer.
- [RBAi MCP Cloud](https://thedreamlabinnovations.com/mcp-cloud?utm_source=github&utm_medium=readme&utm_campaign=rbai-scholar-mcp) connects an AI app to 64 life-science databases, such as UniProt, the Protein Data Bank and ClinVar, through two tools.
- [RBAi](https://rbai.thedreamlabinnovations.com/?utm_source=github&utm_medium=readme&utm_campaign=rbai-scholar-mcp) is the research workspace that uses RBAi Scholar for its literature work.

## Licence

MIT, for this connector's code. See [LICENSE](LICENSE). RBAi Scholar, the hosted service it calls, is closed source and has its own terms. The images in `assets/` (the RBAi Scholar logo, its link-preview card and the social preview) are The Dream Lab Innovations' brand images, and the MIT licence doesn't cover them.
