from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.database import get_db
from app.services.screening_service import run_screening

router = APIRouter(prefix="/api/screening", tags=["screening"])


class ScreeningProcessIn(BaseModel):
    candidate_id: str


@router.post("/process", status_code=status.HTTP_202_ACCEPTED)
async def process_screening(payload: ScreeningProcessIn):
    """Manually (re)trigger screening for a candidate.

    Primarily used for retrying a PROCESSING_FAILED application; normal
    applications are screened automatically as a background task right
    after submission.
    """
    db = get_db()
    candidate = await db.candidates.find_one({"candidate_id": payload.candidate_id})
    if not candidate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate not found.")
    if candidate.get("application_status") not in ("PENDING_SCREENING", "PROCESSING_FAILED"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This application has already been screened.")

    result = await run_screening(payload.candidate_id)
    return {"status": "ok", "recommendation": result["recommendation"]}


@router.get("/status/{candidate_id}")
async def screening_status(candidate_id: str):
    db = get_db()
    candidate = await db.candidates.find_one({"candidate_id": candidate_id})
    if not candidate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate not found.")
    return {
        "candidate_id": candidate_id,
        "application_status": candidate.get("application_status"),
    }
