"""One assessment per person every few months, identified by Aadhaar number.

The number itself is never stored: only a keyed hash (to recognise the same
person again) and the last four digits (for HR to tell records apart).
"""

import calendar
import hashlib
import hmac
from datetime import datetime

from app.config import get_settings
from app.database import get_db
from app.security import utcnow

_D = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
_P = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]


def normalise_aadhaar(value: str) -> str:
    """Digits only. Raises ValueError unless it is a well-formed Aadhaar number."""
    digits = value.replace(" ", "").replace("-", "")
    if len(digits) != 12 or not digits.isascii() or not digits.isdigit() or digits[0] in "01":
        raise ValueError("Enter a valid 12-digit Aadhaar number.")
    check = 0
    for i, ch in enumerate(reversed(digits)):  # Verhoeff check digit
        check = _D[check][_P[i % 8][int(ch)]]
    if check:
        raise ValueError("Enter a valid 12-digit Aadhaar number.")
    return digits


def hash_aadhaar(digits: str) -> str:
    secret = get_settings().aadhaar_hash_secret
    if not secret:
        raise RuntimeError("AADHAAR_HASH_SECRET is not set.")
    return hmac.new(secret.encode(), digits.encode(), hashlib.sha256).hexdigest()


def add_months(moment: datetime, months: int) -> datetime:
    year, month = divmod(moment.year * 12 + moment.month - 1 + months, 12)
    day = min(moment.day, calendar.monthrange(year, month + 1)[1])
    return moment.replace(year=year, month=month + 1, day=day)


def wait_until(last_attempt: datetime | None) -> datetime | None:
    """When the person may attend again, or None if they may now."""
    if not last_attempt:
        return None
    allowed = add_months(last_attempt, get_settings().retake_wait_months)
    return allowed if utcnow() < allowed else None


def wait_message(allowed: datetime) -> str:
    months = get_settings().retake_wait_months
    return (
        f"You have already attended an assessment in the last {months} months. "
        f"You can attend again on or after {allowed.day} {allowed:%B %Y}."
    )


async def blocked_until(aadhaar_hash: str | None, email: str, own_candidate_id: str | None = None) -> datetime | None:
    """Looks at every other application by the same person, matched on Aadhaar or email."""
    db = get_db()
    # Email covers applications made before Aadhaar was collected.
    matches = await db.candidates.find({"email": email}).to_list(length=None)
    if aadhaar_hash:
        matches += await db.candidates.find({"aadhaar_hash": aadhaar_hash}).to_list(length=None)
    ids = list({c["candidate_id"] for c in matches} - {own_candidate_id})
    if not ids:
        return None
    attempts = await db.assessment_attempts.find({"candidate_id": {"$in": ids}}).to_list(length=None)
    return wait_until(max((a["start_time"] for a in attempts), default=None))
