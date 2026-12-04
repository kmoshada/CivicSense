# ==============================================================================
# CivicSense Backend - Google Cloud Run Production Dockerfile
# Service: civicsense-backend
#
# Build context: backend/ directory
# Example deploy:
#   gcloud run deploy civicsense-backend \
#     --source backend \
#     --region asia-southeast1 \
#     --allow-unauthenticated \
#     --port 8080
# ==============================================================================
FROM python:3.12-slim AS builder

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /build

COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

# Copy dependency specifications first to leverage Docker layer caching
COPY pyproject.toml uv.lock ./

# Install locked production dependencies into /build/.venv
RUN uv sync --frozen --no-dev --no-install-project

# ==============================================================================
# Stage 2: Minimal Runtime Container
# ==============================================================================
FROM python:3.12-slim AS runner

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8080 \
    HOST=0.0.0.0 \
    DATA_DIR=/app/data \
    ENVIRONMENT=production \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Create unprivileged application user for container security
RUN groupadd -r civicsense && useradd -r -g civicsense -s /bin/false civicsense

# Copy virtual environment and backend application files
COPY --from=builder /build/.venv /app/.venv
COPY . /app/

# Set ownership to unprivileged user
RUN chown -R civicsense:civicsense /app

USER civicsense

EXPOSE 8080

# Cloud Run injects $PORT at runtime; default to 8080
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1"]
