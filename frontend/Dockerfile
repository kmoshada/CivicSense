# ==============================================================================
# CivicSense Frontend - Google Cloud Run Production Dockerfile
# Service: civicsense-frontend
#
# Build context: frontend/ directory
# Example build & deploy:
#   gcloud run deploy civicsense-frontend \
#     --source frontend \
#     --region asia-southeast1 \
#     --allow-unauthenticated \
#     --port 8080 \
#     --set-build-env-vars VITE_API_BASE_URL="https://civicsense-backend-xyz.run.app/api"
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build React 18 + Vite SPA
# ------------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Enable Corepack and activate latest stable pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy dependency manifests first for optimal layer caching
COPY package.json pnpm-lock.yaml ./

# Install exact dependencies
RUN pnpm install --frozen-lockfile

# Client build-time public configuration
ARG VITE_API_BASE_URL=""
ARG VITE_FIREBASE_API_KEY=""
ARG VITE_FIREBASE_AUTH_DOMAIN=""
ARG VITE_FIREBASE_PROJECT_ID=""
ARG VITE_FIREBASE_STORAGE_BUCKET=""
ARG VITE_FIREBASE_MESSAGING_SENDER_ID=""
ARG VITE_FIREBASE_APP_ID=""
ARG VITE_USE_FIREBASE_EMULATOR="false"

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY \
    VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN \
    VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID \
    VITE_FIREBASE_STORAGE_BUCKET=$VITE_FIREBASE_STORAGE_BUCKET \
    VITE_FIREBASE_MESSAGING_SENDER_ID=$VITE_FIREBASE_MESSAGING_SENDER_ID \
    VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID \
    VITE_USE_FIREBASE_EMULATOR=$VITE_USE_FIREBASE_EMULATOR \
    NODE_ENV=production

# Copy frontend source files and build production bundle
COPY . ./
RUN pnpm build

# ------------------------------------------------------------------------------
# Stage 2: Serve SPA with Nginx Alpine on Cloud Run
# ------------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runner

# Cloud Run defaults to port 8080
ENV PORT=8080

# Clean out default static files
RUN rm -rf /usr/share/nginx/html/*

# Copy built distribution from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy dynamic $PORT Nginx template (processed by /docker-entrypoint.d/20-envsubst-on-templates.sh)
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
