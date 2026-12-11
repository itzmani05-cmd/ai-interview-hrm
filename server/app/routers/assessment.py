from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_candidate
from app.schemas.assessment import (
    AssessmentStatusOut,
    InstructionsOut,
    SaveAnswerIn,
    StartAssessmentOut,
    SubmitAssessmentIn,
    ViolationIn,
    ViolationOut,
)
from app.services import assessment_service
from app.services.assessment_service import AssessmentError

router = APIRouter(prefix="/api/assessment", tags=["assessment"])


def _ownership_guard(attempt_candidate_id: str, candidate: dict) -> None:
    if attempt_candidate_id != candidate["candidate_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this attempt.")


@router.get("/instructions", response_model=InstructionsOut)
async def instructions(candidate: dict = Depends(get_current_candidate)):
    data = await assessment_service.get_instructions(candidate)
    return InstructionsOut(**data)


@router.post("/start", response_model=StartAssessmentOut)
async def start(candidate: dict = Depends(get_current_candidate)):
    try:
        data = await assessment_service.start_assessment(candidate)
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return StartAssessmentOut(**data)


@router.get("/status", response_model=AssessmentStatusOut)
async def status_endpoint(attempt_id: str, candidate: dict = Depends(get_current_candidate)):
    try:
        data = await assessment_service.get_status(attempt_id, candidate["candidate_id"])
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    return AssessmentStatusOut(**data)


@router.get("/questions", response_model=StartAssessmentOut)
async def get_questions(attempt_id: str, candidate: dict = Depends(get_current_candidate)):
    """Re-fetch the current attempt's question set (e.g. after a page refresh)."""
    from app.database import get_db

    db = get_db()
    attempt = await db.assessment_attempts.find_one({"attempt_id": attempt_id})
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found.")
    _ownership_guard(attempt["candidate_id"], candidate)

    questions = await db.question_banks.find(
        {"question_id": {"$in": attempt["assigned_question_ids"]}}
    ).to_list(length=None)
    by_id = {q["question_id"]: q for q in questions}
    ordered = [by_id[qid] for qid in attempt["assigned_question_ids"] if qid in by_id]

    return StartAssessmentOut(
        attempt_id=attempt["attempt_id"],
        server_start_time=attempt["start_time"].isoformat(),
        duration_seconds=attempt["duration"],
        questions=[
            {
                "question_id": q["question_id"],
                "question_number": idx + 1,
                "question": q["question"],
                "options": q["options"],
            }
            for idx, q in enumerate(ordered)
        ],
    )


@router.post("/save-answer")
async def save_answer(payload: SaveAnswerIn, candidate: dict = Depends(get_current_candidate)):
    try:
        await assessment_service.save_answer(
            payload.attempt_id, candidate["candidate_id"], payload.question_id, payload.selected_answer
        )
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return {"status": "saved"}


@router.post("/violation", response_model=ViolationOut)
async def violation(payload: ViolationIn, candidate: dict = Depends(get_current_candidate)):
    try:
        data = await assessment_service.record_violation(
            payload.attempt_id, candidate["candidate_id"], payload.violation_type
        )
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return ViolationOut(**data)


@router.post("/submit")
async def submit(payload: SubmitAssessmentIn, candidate: dict = Depends(get_current_candidate)):
    try:
        result = await assessment_service.submit_assessment(payload.attempt_id, candidate["candidate_id"])
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return {
        "status": "submitted",
        "message": (
            "Your assessment has been submitted successfully. Your result has "
            "been sent to your registered email address."
        ),
        "final_status": result["final_status"],
    }
