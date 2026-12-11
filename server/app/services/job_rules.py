"""Per-job assessment rules, falling back to the service-wide defaults."""

from app.config import get_settings
from app.database import get_db

settings = get_settings()


async def get_assessment_rules(job_role_name: str) -> dict:
    """Questions, duration and pass mark for a job. One mark per question, so total marks == questions."""
    role = await get_db().job_roles.find_one({"role_name": job_role_name}) or {}
    questions = role.get("assessment_questions") or settings.assessment_total_questions
    duration = role.get("assessment_duration_minutes") or settings.assessment_duration_minutes
    pass_marks = role.get("pass_marks") or settings.assessment_pass_marks
    return {
        "questions": questions,
        "duration_minutes": duration,
        "pass_marks": min(pass_marks, questions),
    }
