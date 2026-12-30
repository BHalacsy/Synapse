FROM node:22-bookworm-slim AS pnpm
ENV CI=true
ENV pnpm_config_store_dir=/pnpm/store
WORKDIR /app
COPY package.json ./
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"

FROM pnpm AS source
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/node/package.json apps/node/
COPY packages/protocol/package.json packages/protocol/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter "synapse-node..."
COPY tsconfig.base.json ./
COPY packages/protocol packages/protocol
COPY apps/node apps/node

FROM source AS build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm --filter synapse-node build \
  && pnpm --filter synapse-node deploy --prod /out

FROM node:22-bookworm-slim AS runtime
COPY apps/node/src/packages.txt /tmp/packages.txt
RUN apt-get update \
  && sed -e 's/#.*//' -e 's/\r$//' /tmp/packages.txt \
    | xargs apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/* /tmp/packages.txt \
  && install -d -o node -g node /data
ENV DATA_DIR=/data
VOLUME /data
ENTRYPOINT ["tini", "--"]

FROM runtime AS dev
ENV NODE_ENV=development
WORKDIR /app/apps/node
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
