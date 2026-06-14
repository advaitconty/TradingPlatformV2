"""
Password hashing and verification using hashlib (simple, no bcrypt dependency issues).
"""

import hashlib
import secrets


def hash_password(password: str) -> str:
    """Hash a plaintext password with a random salt using SHA-256."""
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256(f"{salt}{password}".encode()).hexdigest()
    return f"{salt}${hashed}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plaintext against hashed password."""
    try:
        salt, stored_hash = hashed_password.split("$", 1)
        return hashlib.sha256(f"{salt}{plain_password}".encode()).hexdigest() == stored_hash
    except ValueError:
        return False
