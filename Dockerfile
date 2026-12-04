FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Operators use this target for one-off migrations, provisioning and demo seeding.
FROM base AS tools
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .
RUN chown node:node /app && install -d -o node -g node /app/media
USER node

FROM tools AS build
# The runtime requires real settings. These non-secret values only satisfy config validation during compilation.
RUN export DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
           PAYLOAD_SECRET=compile-time-placeholder-not-a-runtime-secret \
           SERVER_URL=http://localhost:3000 \
    && npm run generate:types \
    && npm run generate:importmap \
    && npm run build

FROM base AS runtime
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    MEDIA_DIR=/app/media
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN install -d -o node -g node /app/media /app/.next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=6s --start-period=30s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health', {signal: AbortSignal.timeout(4500)}).then(r => {if (!r.ok) process.exit(1)}).catch(() => process.exit(1))"]
CMD ["node", "server.js"]
