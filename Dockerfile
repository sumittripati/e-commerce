FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.15.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json tsup.config.ts ./
COPY src src
COPY services/product-service/src services/product-service/src
COPY services/product-service/tsconfig.json services/product-service/tsconfig.json
RUN pnpm run build && pnpm prune --prod

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY database/migrations ./database/migrations
USER node
CMD ["node", "dist/server.cjs"]
