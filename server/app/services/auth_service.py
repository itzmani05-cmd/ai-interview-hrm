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

logger = logging.getLogger(__name__)

GENERIC_AUTH_ERROR = "Invalid credentials, or you are not eligible to access the assessment."


async def login_candidate(email: str, dob: date) -> tuple[bool, str, dict | None]:
    db = get_db()
    candidate = await db.candidates.find_one({"email": email.lower().strip()})
    if not candidate:
        return False, GENERIC_AUTH_ERROR, None

    stored_dob = candidate.get("dob")
    if hasattr(stored_dob, "date"):
        stored_dob = stored_dob.date()
    if stored_dob != dob:
        return False, GENERIC_AUTH_ERROR, None

    if candidate.get("application_status") != "SHORTLISTED":
        return False, GENERIC_AUTH_ERROR, None

    disqualified = await db.assessment_attempts.find_one(
        {"candidate_id": candidate["candidate_id"], "attempt_status": "DISQUALIFIED"}
    )
    if disqualified:
        return False, "Your assessment attempt has already been terminated and cannot be restarted.", None

    completed = await db.assessment_results.find_one({"candidate_id": candidate["candidate_id"]})
    if completed:
        return False, "You have already completed your assessment attempt.", None

    await db.candidates.update_one(
        {"candidate_id": candidate["candidate_id"]},
        {"$set": {"authentication_status": "VERIFIED"}},
    )
    token = create_candidate_session_token(candidate["candidate_id"])
    return True, "Login successful.", {"token": token, "candidate": candidate}
