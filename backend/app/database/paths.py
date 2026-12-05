import os


def is_production_env() -> bool:
    """Return True when the backend is running in production mode."""
    return os.getenv("ENVIRONMENT", "development").strip().lower() == "production"


def is_truthy_env(name: str, default: bool = False) -> bool:
    """Parse boolean environment variables consistently."""
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("true", "1", "yes", "on")


def resolve_data_dir() -> str:
    """
    Resolve the statutory data directory (departments.json, routing_rules.json)
    across both local monorepo layouts and container builds (/app/data).
    """
    env_dir = os.getenv("DATA_DIR", "").strip()
    if env_dir:
        return os.path.abspath(env_dir)

    here = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        # Container layout: /app/app/database/paths.py -> /app/data
        os.path.abspath(os.path.join(here, "../../data")),
        # Monorepo layout: backend/app/database/paths.py -> repo_root/data
        os.path.abspath(os.path.join(here, "../../../data")),
        "/app/data",
        "/data",
    ]
    required_seed_files = ("departments.json", "routing_rules.json", "site_content.json")
    for path in candidates:
        if os.path.isdir(path) and all(
            os.path.exists(os.path.join(path, filename)) for filename in required_seed_files
        ):
            return path
    return candidates[1]
