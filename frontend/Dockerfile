# syntax=docker/dockerfile:1
#
# Frontend image — multi-stage build.
#   1) "build" stage: compile the React/Vite app to static assets.
#   2) final stage:   serve those assets with nginx.

# ---------------------------------------------------------------------------
# Stage 1 — build the static bundle
# ---------------------------------------------------------------------------
FROM node:20-alpine AS build

WORKDIR /app

# The backend base URL is baked into the bundle at BUILD time (Vite inlines
# VITE_* variables). Override with: --build-arg VITE_API_URL=https://api.example.com
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=${VITE_API_URL}

# Install dependencies from the lockfile for reproducible builds.
COPY package*.json ./
RUN npm ci

# Copy the rest of the source and build.
COPY . .
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2 — serve with nginx
# ---------------------------------------------------------------------------
FROM nginx:alpine

# Custom config: SPA fallback routing, gzip and sensible caching.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the compiled assets from the build stage.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
