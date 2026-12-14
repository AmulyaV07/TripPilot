# backend/Dockerfile
# Purpose: production image for the Fastify API, built from the monorepo root
# so the @trippilot/shared workspace resolves. Build with context ".".
FROM node:22-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# Manifests first so the dependency layer is cached across source edits.
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
# The Prisma CLI stays installed because the container applies migrations on start.
RUN npm ci --include=dev --workspace @trippilot/backend --workspace @trippilot/shared --include-workspace-root

COPY shared ./shared
COPY backend ./backend
# The planner prompt is read relative to its module (backend/src/agents/planner).
COPY prompts ./prompts
RUN npx prisma generate --schema backend/prisma/schema.prisma \
  && mkdir -p /app/backend/storage/media \
  && chown -R node:node /app

USER node
EXPOSE 3000

# Apply committed migrations, then serve. `migrate deploy` is idempotent.
CMD ["sh", "-c", "npx prisma migrate deploy --schema backend/prisma/schema.prisma && node backend/src/server.js"]
