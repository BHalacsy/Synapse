FROM node:22-bookworm-slim AS pnpm
ENV CI=true
ENV pnpm_config_store_dir=/pnpm/store
WORKDIR /app
COPY package.json ./
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"

FROM pnpm AS source
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/
COPY packages/protocol/package.json packages/protocol/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter "synapse-backend..."
COPY tsconfig.base.json ./
COPY packages/protocol packages/protocol
COPY apps/backend apps/backend

FROM source AS build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm --filter synapse-backend build \
  && pnpm --filter synapse-backend deploy --prod /out

FROM node:22-bookworm-slim AS runtime
RUN apt-get update \
  && apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/*
ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
ENTRYPOINT ["tini", "--"]

FROM runtime AS dev
ENV NODE_ENV=development
WORKDIR /app/apps/backend
COPY --from=source /app /app
USER node
CMD ["node_modules/.bin/tsx", "watch", "src/index.ts"]

FROM runtime AS production
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
USER node
CMD ["node", "dist/index.js"]
