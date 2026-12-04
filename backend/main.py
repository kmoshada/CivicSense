import os
import logging
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import FastAPI, Header, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

logger = logging.getLogger("civicsense")

# Load environment configuration before importing app singletons
load_dotenv()

from app.api.endpoints import api_router  # noqa: E402
from app.api.auth import auth_router, verify_auth_token, AuthVerifyResponse  # noqa: E402
from app.database.paths import is_production_env, is_truthy_env  # noqa: E402


def validate_production_config() -> None:
    """Fail fast on startup if mandatory serverless production config is missing."""
    if not is_production_env():
        return

    missing = []
    if not os.getenv("GEMINI_API_KEY", "").strip():
        missing.append("GEMINI_API_KEY")
    if not os.getenv("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", "").strip():
        missing.append("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY")
    if not is_truthy_env("USE_FIRESTORE", default=False) and not os.getenv("FIRESTORE_PROJECT_ID", "").strip():
        missing.append("USE_FIRESTORE=true")

    if missing:
        raise RuntimeError(
            "Missing mandatory production environment configuration: "
            + ", ".join(missing)
        )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    validate_production_config()
    yield


app = FastAPI(
    title="CivicSense API",
    description="Context-Aware Sri Lankan Public Incident Reporting & Jurisdictional Routing Engine",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Configure CORS
origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:5174",
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes under /api
app.include_router(api_router, prefix="/api")
app.include_router(auth_router, prefix="/api")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Ensure all unhandled exceptions return standard JSON detail for toast notifications."""
    logger.error(f"[CivicSense] Unhandled error on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred in the civic triage engine. Please try again."}
    )


@app.get("/api/auth/verify", response_model=AuthVerifyResponse, include_in_schema=False)
async def verify_auth_token_alias(
    authorization: Optional[str] = Header(None, alias="Authorization")
):
    """Alias for /api/v1/auth/verify to support both path conventions."""
    return await verify_auth_token(authorization)


@app.get("/")
def root():
    return {
        "app": "CivicSense Sri Lanka",
        "status": "online",
        "api_docs": "/api/docs",
        "version": "1.0.0",
    }


if __name__ == "__main__":
    import uvicorn

    prod = is_production_env()
    port = int(os.getenv("PORT", 8080 if prod else 8000))
    host = os.getenv("HOST", "0.0.0.0")
    reload_enabled = (not prod) and is_truthy_env("UVICORN_RELOAD", default=True)
    print(f"[CivicSense] Starting backend server on http://{host}:{port} (reload={reload_enabled})")
    uvicorn.run("main:app", host=host, port=port, reload=reload_enabled)
