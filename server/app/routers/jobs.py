from fastapi import APIRouter

from app.data.rounds import ROUND_LABELS
from app.database import get_db
from app.schemas.application import JobRoleOut
from app.services.job_rules import enabled_rounds, merge_rules

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


def _round_summaries(stored: dict | None) -> list[dict]:
    rules = merge_rules(stored)
    out = []
    for name in enabled_rounds(rules):
        r = rules[name]
        if name == "typing":
            summary = f"{r['duration_minutes']} min, {r['min_wpm']} WPM at {r['min_accuracy']}% accuracy"
        else:
            summary = f"{r['questions']} questions, {r['duration_minutes']} min"
        out.append({"label": ROUND_LABELS[name], "summary": summary})
    return out


@router.get("", response_model=list[JobRoleOut])
async def list_jobs():
    db = get_db()
    roles = await db.job_roles.find({"active": True}).to_list(length=None)
    return [
        JobRoleOut(
            role_id=r["role_id"],
            role_name=r["role_name"],
            description=r["description"],
            required_skills=r.get("required_skills") or [],
            qualification_requirements=r.get("qualification_requirements") or "",
            rounds=_round_summaries(r.get("rounds")),
        )
        for r in roles
    ]
