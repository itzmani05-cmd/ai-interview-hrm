"""Round 1 orchestration: resume extraction -> AI matching -> shortlisting
decision -> candidate email. The shortlisting threshold is read from the
job role's configuration (job_roles.screening_threshold), so the rule is
documented and adjustable in one place rather than hardcoded inline.
"""

import logging

from app.database import get_db
from app.security import new_id, utcnow
from app.services.ai_screening import AIScreeningError, screen_resume
from app.services.email_service import send_not_shortlisted_email, send_shortlisted_email
from app.services.resume_parser import ResumeExtractionError, extract_resume_text

logger = logging.getLogger(__name__)


async def run_screening(candidate_id: str) -> dict:
    db = get_db()
    candidate = await db.candidates.find_one({"candidate_id": candidate_id})
    if not candidate:
        raise ValueError(f"Candidate {candidate_id} not found.")

    job_role = await db.job_roles.find_one({"role_name": candidate["job_role"]})
    if not job_role:
        raise ValueError(f"Job role {candidate['job_role']} is not configured.")

    screening_id = new_id("SCR")
    base_record = {
        "screening_id": screening_id,
        "candidate_id": candidate_id,
        "job_role": candidate["job_role"],
        "screening_date": utcnow(),
    }

    try:
        with open(candidate["resume_path"], "rb") as f:
            content = f.read()
        resume_text = extract_resume_text(candidate["resume_filename"], content)
    except (ResumeExtractionError, OSError) as exc:
        logger.warning("Resume extraction failed for %s: %s", candidate_id, exc)
        record = {
            **base_record,
            "overall_score": None,
            "matched_skills": [],
            "missing_skills": [],
            "screening_explanation": f"Resume could not be processed automatically: {exc}",
            "recommendation": "PROCESSING_FAILED",
        }
        await db.screening_results.insert_one(record)
        await db.candidates.update_one(
            {"candidate_id": candidate_id}, {"$set": {"application_status": "PROCESSING_FAILED"}}
        )
        return record

    try:
        ai_result = await screen_resume(resume_text, job_role)
    except AIScreeningError as exc:
        logger.error("AI screening failed for %s: %s", candidate_id, exc)
        record = {
            **base_record,
            "overall_score": None,
            "matched_skills": [],
            "missing_skills": [],
            "screening_explanation": f"AI screening service unavailable: {exc}",
            "recommendation": "PROCESSING_FAILED",
        }
        await db.screening_results.insert_one(record)
        await db.candidates.update_one(
            {"candidate_id": candidate_id}, {"$set": {"application_status": "PROCESSING_FAILED"}}
        )
        return record

    threshold = job_role.get("screening_threshold", 60)
    overall_score = ai_result["overall_score"]
    recommendation = "SHORTLISTED" if overall_score >= threshold else "NOT_SHORTLISTED"

    record = {
        **base_record,
        "overall_score": overall_score,
        "skills_score": ai_result.get("skills_score"),
        "qualification_score": ai_result.get("qualification_score"),
        "experience_score": ai_result.get("experience_score"),
        "matched_skills": ai_result.get("matched_skills", []),
        "missing_skills": ai_result.get("missing_skills", []),
        "screening_explanation": ai_result.get("screening_explanation", ""),
        "recommendation": recommendation,
        "threshold_used": threshold,
    }
    await db.screening_results.insert_one(record)
    await db.candidates.update_one(
        {"candidate_id": candidate_id}, {"$set": {"application_status": recommendation}}
    )

    if recommendation == "SHORTLISTED":
        await send_shortlisted_email(candidate)
    else:
        await send_not_shortlisted_email(candidate)

    return record
