# Media API only (for Cloud Run). Frontend deploys to Cloudflare Pages.
FROM node:20-slim

WORKDIR /app

# Dependencies (production only)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Server code
COPY server ./server

ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", "server/index.js"]
