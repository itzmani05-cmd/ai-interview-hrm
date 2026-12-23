from fastapi import APIRouter, Depends, HTTPException, status

from app.data.rounds import ROUND_LABELS
from app.dependencies import get_current_candidate
from app.schemas.result import ResultOut
from app.services.progress import compute_progress, get_results

router = APIRouter(prefix="/api/results", tags=["results"])


@router.get("/{candidate_id}", response_model=ResultOut)
async def get_result(candidate_id: str, candidate: dict = Depends(get_current_candidate)):
    if candidate_id != candidate["candidate_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this result.")

    results = await get_results(candidate_id)
    if not results:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not available yet.")

    progress = compute_progress(results)
    latest = {r.get("round"): r for r in results}
    fields = ("obtained_marks", "total_marks", "words_per_minute", "accuracy")
    return ResultOut(
        candidate_name=candidate["full_name"],
        candidate_id=candidate_id,
        job_role=candidate["job_role"],
        overall_status=progress["overall_status"],
        next_round_label=ROUND_LABELS.get(progress["next_round"]),
        rounds=[{**r, **{f: latest.get(r["round"], {}).get(f) for f in fields}} for r in progress["rounds"]],
    )
