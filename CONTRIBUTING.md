# Contributing

Thanks for helping. This repository holds the local connector for RBAi Scholar. The search service it calls is
hosted by The Dream Lab Innovations, and its code isn't here.

## Report a problem or ask a question

Open an [issue](https://github.com/Insightwithhari/rbai-scholar-mcp/issues/new/choose). It helps to include:

- the app that starts the connector (Claude Desktop, Claude Code, Cursor, VS Code or another one) and your Node.js
  version;
- the tool your app called and its input;
- what you expected and what you got, with the error message if there was one.

Never paste your API key, a sign-in code or a token. For a security problem, follow [SECURITY.md](SECURITY.md)
instead of opening an issue.

## Suggest a change

Open a pull request. Keep it small and say what it fixes. Before you send it, run

```
npm test
```

The test starts the server without a key and checks the MCP handshake, the tool list and the errors. It needs no
network and spends no searches.

## Licence of contributions

Code you contribute is under the MIT License ([LICENSE](LICENSE)).
