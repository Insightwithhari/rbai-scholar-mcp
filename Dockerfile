# Glama (glama.ai) starts an MCP server from a Docker image to read the tools it offers and grade them. On
# 1 Jan 2027 Glama's page for this repository said "This server cannot be deployed" and showed no quality grade.
# The connector has no dependencies, so the image holds only its code. It lists its six tools without a key, and
# a tool call needs your key: docker run -i --rm -e RBAI_SCHOLAR_KEY=rbai_sk_your_key_here <image>
FROM node:22-alpine
WORKDIR /app
COPY package.json index.mjs ./
COPY lib ./lib
USER node
ENTRYPOINT ["node", "index.mjs"]
