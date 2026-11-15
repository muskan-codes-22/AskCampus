#!/usr/bin/env python3
"""
CLI helper script to test Supabase authentication and obtain an access_token.
Usage:
    python backend/get_token.py
"""
import getpass
import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

# Ensure .env is loaded
base_dir = Path(__file__).resolve().parent
load_dotenv(base_dir / ".env", override=True)
load_dotenv(base_dir.parent / ".env", override=True)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
# Use anon key for user sign-in; fallback to service role key if anon key is not set
SUPABASE_KEY = (
    os.getenv("SUPABASE_ANON_KEY", "").strip()
    or os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
)


def main():
    print("=" * 60)
    print(" Campus AI - Supabase Auth Token Generator")
    print("=" * 60)

    if not SUPABASE_URL or not SUPABASE_KEY:
        print("[ERROR] SUPABASE_URL or API key is not configured in .env.")
        print("Please check your .env file and ensure SUPABASE_URL and SUPABASE_ANON_KEY are present.")
        sys.exit(1)

    print(f"Supabase Endpoint: {SUPABASE_URL}\n")

    email = input("Enter email: ").strip()
    if not email:
        print("Email cannot be empty.")
        sys.exit(1)

    password = getpass.getpass("Enter password: ").strip()
    if not password:
        print("Password cannot be empty.")
        sys.exit(1)

    try:
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        auth_response = supabase.auth.sign_in_with_password({
            "email": email,
            "password": password,
        })
    except Exception as exc:
        print(f"\n[FAILED] Authentication failed: {exc}")
        sys.exit(1)

    if not auth_response or not auth_response.session:
        print("\n[FAILED] No session returned. Please verify your credentials.")
        sys.exit(1)

    session = auth_response.session
    user = auth_response.user

    print("\n[SUCCESS] Authentication successful!")
    print(f"User ID:  {user.id}")
    print(f"Email:    {user.email}")
    print(f"Expires:  {session.expires_at}")
    print("\nBearer Token (use in 'Authorization: Bearer <token>' header):")
    print("-" * 60)
    print(session.access_token)
    print("-" * 60)


if __name__ == "__main__":
    main()

