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


@router.get("/instructions", response_model=InstructionsOut)
async def instructions(candidate: dict = Depends(get_current_candidate)):
    try:
        data = await assessment_service.get_instructions(candidate)
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return InstructionsOut(**data)


@router.post("/start", response_model=StartAssessmentOut)
async def start(candidate: dict = Depends(get_current_candidate)):
    try:
        data = await assessment_service.start_round(candidate)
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
        result = await assessment_service.submit_assessment(
            payload.attempt_id, candidate["candidate_id"], payload.typed_text
        )
    except AssessmentError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return {"status": "submitted", "final_status": result["final_status"]}
