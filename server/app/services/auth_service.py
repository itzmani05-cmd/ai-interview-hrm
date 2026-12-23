"""Candidate authentication: email + DOB only.

This is an internal-company assessment system, so email + date of birth
(both already known only to the candidate and HR) is treated as sufficient
identification — no OTP second factor. DOB is never echoed back in any API
response, and a generic error message is used for identity/eligibility
failures so the API never reveals whether a given email exists.
"""

import logging
from datetime import date

from app.database import get_db
from app.security import create_candidate_session_token
from app.services.eligibility import wait_until
from app.services.job_rules import is_screening_enabled
from app.services.progress import get_progress

logger = logging.getLogger(__name__)

GENERIC_AUTH_ERROR = "Invalid credentials, or you are not eligible to access the assessment."


async def _refusal(candidate: dict) -> str | None:
    """Why this application can't be used to sign in, or None if it can."""
    shortlisted = candidate.get("application_status") == "SHORTLISTED"
    if not shortlisted and await is_screening_enabled(candidate["job_role"]):
        return GENERIC_AUTH_ERROR
    overall = (await get_progress(candidate["candidate_id"]))["overall_status"]
    if overall == "DISQUALIFIED":
        return "Your assessment was terminated and cannot be restarted."
    if overall != "IN_PROGRESS":
        return "You have already completed your assessment."
    return None


async def login_candidate(email: str, dob: date) -> tuple[bool, str, dict | None]:
    db = get_db()
    rows = await db.candidates.find({"email": email.lower().strip()}).to_list(length=None)
    rows = [c for c in rows if c.get("dob") == dob]
    if not rows:
        return False, GENERIC_AUTH_ERROR, None

    # A person can have several applications. Prefer one with a round recently
    # under way, then the newest.
    async def recently_attended(c: dict) -> bool:
        attempts = await db.assessment_attempts.find({"candidate_id": c["candidate_id"]}).to_list(length=None)
        return wait_until(max((a["start_time"] for a in attempts), default=None)) is not None

    ranked = sorted([(await recently_attended(c), i, c) for i, c in enumerate(rows)], reverse=True)
    refusals = []
    for _, _, candidate in ranked:
        refusal = await _refusal(candidate)
        if refusal:
            refusals.append(refusal)
            continue
        await db.candidates.update_one(
            {"candidate_id": candidate["candidate_id"]},
            {"$set": {"authentication_status": "VERIFIED"}},
        )
        token = create_candidate_session_token(candidate["candidate_id"])
        return True, "Login successful.", {"token": token, "candidate": candidate}
    return False, refusals[0], None
