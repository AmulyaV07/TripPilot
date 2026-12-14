# frontend/Dockerfile
# Purpose: build the Vite app from the monorepo root and serve it with nginx.
# Build with context "." so the @trippilot/shared workspace is available.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci

COPY shared ./shared
COPY frontend ./frontend

# VITE_DEMO_MODE=0 talks to the API; the default serves the offline demo.
ARG VITE_DEMO_MODE=1
ARG VITE_SITE_URL=http://localhost:5173
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE \
    VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build --workspace @trippilot/frontend

FROM nginx:alpine AS runtime
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
