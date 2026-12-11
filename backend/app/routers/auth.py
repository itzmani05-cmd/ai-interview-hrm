from fastapi import APIRouter, Request

from app.rate_limit import limiter
from app.schemas.auth import CandidateLoginResponse, LoginRequest
from app.services.auth_service import login_candidate

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=CandidateLoginResponse)
@limiter.limit("10/minute")
async def login(request: Request, payload: LoginRequest):
    """Candidate login: email + DOB identify and verify eligibility for Round 2."""
    success, message, data = await login_candidate(payload.email, payload.dob)
    if not success:
        return CandidateLoginResponse(success=False, message=message)
    candidate = data["candidate"]
    return CandidateLoginResponse(
        success=True,
        message=message,
        session_token=data["token"],
        candidate_id=candidate["candidate_id"],
        candidate_name=candidate["full_name"],
        job_role=candidate["job_role"],
    )
