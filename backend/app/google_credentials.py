import os
from functools import lru_cache

from google.oauth2 import service_account


@lru_cache(maxsize=4)
def _load_service_account_credentials(path: str) -> service_account.Credentials:
    return service_account.Credentials.from_service_account_file(path)


def get_service_account_credentials() -> service_account.Credentials:
    path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    if not path:
        raise RuntimeError(
            "GOOGLE_APPLICATION_CREDENTIALS must point to a service-account JSON file."
        )

    resolved_path = os.path.abspath(os.path.expanduser(path))
    return _load_service_account_credentials(resolved_path)
