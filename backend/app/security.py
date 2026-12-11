import random
import uuid
from datetime import datetime, timedelta, timezone

import jwt

from app.config import get_settings

settings = get_settings()


def new_id(prefix: str) -> str:
    return f"{prefix}{uuid.uuid4().hex[:10].upper()}"


def generate_application_id() -> str:
    return f"CAND{random.randint(100000, 999999)}"


def create_candidate_session_token(candidate_id: str, attempt_id: str | None = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": candidate_id,
        "attempt_id": attempt_id,
        "iat": now,
        "exp": now + timedelta(minutes=settings.candidate_session_expiry_minutes),
        "type": "candidate_session",
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


def utcnow() -> datetime:
    return datetime.now(timezone.utc)
