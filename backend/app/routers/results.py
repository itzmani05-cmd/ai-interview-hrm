from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.dependencies import get_current_candidate
from app.schemas.result import ResultOut

router = APIRouter(prefix="/api/results", tags=["results"])


@router.get("/{candidate_id}", response_model=ResultOut)
async def get_result(candidate_id: str, candidate: dict = Depends(get_current_candidate)):
    if candidate_id != candidate["candidate_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this result.")

    db = get_db()
    result = await db.assessment_results.find_one({"candidate_id": candidate_id})
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not available yet.")

    return ResultOut(
        candidate_name=candidate["full_name"],
        candidate_id=candidate_id,
        job_role=result["job_role"],
        total_questions=result["total_marks"],
        correct_answers=result["correct_answers"],
        incorrect_answers=result["incorrect_answers"],
        unanswered_questions=result["unanswered_questions"],
        obtained_marks=result["obtained_marks"],
        total_marks=result["total_marks"],
        percentage=result["percentage"],
        time_taken_seconds=result["time_taken_seconds"],
        submission_status=result["submission_status"],
        violation_count=result["violation_count"],
        final_status=result["final_status"],
        evaluation_date=result["evaluation_date"].isoformat(),
    )
