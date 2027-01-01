# Security

## Reporting a problem

If you find a security problem in this connector, or in RBAi Scholar, the service it calls at
`scholar.thedreamlabinnovations.com`, please tell us privately rather than in a public issue. Email
hari@thedreamlabinnovations.com, or use the private form of RBAi Scholar's main repository at
https://github.com/Insightwithhari/rbai-scholar/security/advisories/new. Only the maintainers can see what you send.

Please say what you found and where, how to reproduce it, and what someone could do with it. Never include a real
API key, sign-in code or token, yours or anyone else's. If one of your keys has been exposed, regenerate it on the
[RBAi Scholar page](https://thedreamlabinnovations.com/rbai-scholar). The old key then stops working.

## What we ask

- Test only with your own account and your own key.
- Don't read, change or delete anyone else's data.
- Keep the load small, with no stress tests and no automated scanning at high rates.
- Give us a reasonable time to fix the problem before you describe it in public.

## What the connector does with your key

The connector reads your key from the `RBAI_SCHOLAR_KEY` environment variable and sends it only to
`scholar.thedreamlabinnovations.com`. It writes nothing to disk. How the service handles keys and what it logs are
in [RBAi Scholar's security notes](https://github.com/Insightwithhari/rbai-scholar/blob/main/docs/security.md).
