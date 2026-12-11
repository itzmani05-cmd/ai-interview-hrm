from fastapi import APIRouter

from app.database import get_db
from app.schemas.application import JobRoleOut

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.get("", response_model=list[JobRoleOut])
async def list_jobs():
    db = get_db()
    roles = await db.job_roles.find({"active": True}).to_list(length=None)
    return [
        JobRoleOut(
            role_id=r["role_id"],
            role_name=r["role_name"],
            description=r["description"],
            assessment_topics=r["assessment_topics"],
        )
        for r in roles
    ]
