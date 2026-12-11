from datetime import date

from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    dob: date


class CandidateLoginResponse(BaseModel):
    success: bool
    message: str
    session_token: str | None = None
    candidate_id: str | None = None
    candidate_name: str | None = None
    job_role: str | None = None
