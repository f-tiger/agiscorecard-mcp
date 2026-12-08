FROM node:22-alpine
WORKDIR /app
COPY package.json server.json data.json index-history.json mcp-stdio.mjs ./
COPY skills ./skills
ENV NODE_ENV=production
ENTRYPOINT ["node", "mcp-stdio.mjs"]
