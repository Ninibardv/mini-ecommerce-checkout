FROM node:22.23.4-alpine AS base
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci && npm cache clean --force
COPY nest-cli.json tsconfig*.json ./
COPY src ./src
RUN npm run build && npx tsc --project tsconfig.seed.json

# Applies migrations and adds the products, then exits. This is the only image
# that contains the Prisma CLI.
FROM base AS migrate
RUN apk add --no-cache openssl
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# npm keeps the CLI here because @prisma/client lists it as an optional peer.
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist-seed ./dist-seed
USER node
CMD ["sh", "-c", "npx prisma migrate deploy && node dist-seed/prisma/seed.js"]

FROM base AS runtime-dependencies
COPY package.json package-lock.json ./
# Without the optional peers the Prisma CLI is left out. The generated client
# is already part of the build, so no install scripts are needed.
RUN npm ci --omit=dev --omit=optional --omit=peer --ignore-scripts

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 3000
# The product list also proves that the database answers.
HEALTHCHECK --interval=5s --timeout=3s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/products').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
