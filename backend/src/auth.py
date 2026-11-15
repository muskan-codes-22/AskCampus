import logging
import os
from pathlib import Path
from typing import Optional

from cachetools import TTLCache
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client, create_client

logger = logging.getLogger(__name__)

# Load environment configuration
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)
load_dotenv(BASE_DIR.parent / ".env", override=True)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
if SUPABASE_URL and not SUPABASE_URL.startswith("http"):
    SUPABASE_URL = f"https://{SUPABASE_URL}.supabase.co"
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
ALLOWED_EMAIL_DOMAIN = os.getenv("ALLOWED_EMAIL_DOMAIN", "krmu.edu.in,college.edu").strip()

# HTTP Bearer scheme with auto_error=False to allow custom 401 handling
bearer_scheme = HTTPBearer(auto_error=False)

# In-memory TTL cache: 60 seconds, keyed by JWT token
auth_cache = TTLCache(maxsize=1000, ttl=60)

_supabase_admin: Optional[Client] = None


def get_admin_client() -> Client:
    """Lazy initialize and return Supabase service-role client."""
    global _supabase_admin
    if _supabase_admin is None:
        if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
            raise HTTPException(
                status_code=500,
                detail="Supabase credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.",
            )
        _supabase_admin = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    return _supabase_admin


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
) -> dict:
    """
    FastAPI dependency that extracts and validates the Supabase Bearer token.
    Defined as a sync def so FastAPI executes it in the external thread pool
    without blocking the async event loop.
    """
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials.strip()
    if not token:
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 1. Return from in-memory cache if verified within last 60 seconds
    if token in auth_cache:
        return auth_cache[token]

    # 2. Verify token with Supabase Auth via service-role client
    supabase = get_admin_client()
    try:
        user_res = supabase.auth.get_user(token)
    except Exception as exc:
        logger.warning(f"Supabase auth validation failed: {exc}")
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user_res or not getattr(user_res, "user", None):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = user_res.user
    user_id = str(user.id)
    email = (user.email or "").strip()

    # 3. Look up user role from the 'profiles' table
    role = "student"
    try:
        profile_res = (
            supabase.table("profiles").select("role").eq("id", user_id).execute()
        )
        if profile_res.data and len(profile_res.data) > 0:
            role = profile_res.data[0].get("role", "student")
        elif getattr(user, "user_metadata", None) and isinstance(user.user_metadata, dict):
            role = user.user_metadata.get("role", "student")
    except Exception as exc:
        logger.warning(f"Could not load role from profiles for {user_id}: {exc}")
        if getattr(user, "user_metadata", None) and isinstance(user.user_metadata, dict):
            role = user.user_metadata.get("role", "student")

    role = (role or "student").strip().lower()

    # 4. Check domain restriction (@ALLOWED_EMAIL_DOMAIN) unless role is admin
    if role != "admin" and ALLOWED_EMAIL_DOMAIN:
        domains = [d.strip().lower().lstrip("@") for d in ALLOWED_EMAIL_DOMAIN.split(",") if d.strip()]
        if domains and not any(email.lower().endswith(f"@{d}") for d in domains):
            allowed_str = " or @".join(domains)
            raise HTTPException(
                status_code=403,
                detail=f"Access forbidden: Email must belong to @{allowed_str}",
            )

    user_data = {
        "id": user_id,
        "email": email,
        "role": role,
    }

    # Cache user profile for 60 seconds
    auth_cache[token] = user_data
    return user_data


# Convenience aliases / dependencies
require_user = get_current_user


def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Enforce that the authenticated user holds an admin role."""
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin privileges required.",
        )
    return current_user

