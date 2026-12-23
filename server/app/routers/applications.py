import logging
import os
import uuid
from datetime import datetime

import asyncpg
from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile, status

from app.config import get_settings
from app.database import get_db
from app.schemas.application import ApplicationConfirmation, ApplicationCreate
from app.security import generate_application_id, utcnow
from app.services.eligibility import add_months, blocked_until, hash_aadhaar, normalise_aadhaar, wait_message
from app.services.email_service import send_shortlisted_email
from app.services.job_rules import is_screening_enabled
from app.services.screening_service import run_screening

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/api/applications", tags=["applications"])

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}


def _validate_resume(file: UploadFile, size: int) -> None:
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume must be a PDF, DOC or DOCX file.",
        )
    max_bytes = settings.max_resume_size_mb * 1024 * 1024
    if size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Resume file exceeds the {settings.max_resume_size_mb}MB size limit.",
        )
    if size == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Resume file is empty.")


@router.post("", response_model=ApplicationConfirmation, status_code=status.HTTP_201_CREATED)
async def create_application(
    background_tasks: BackgroundTasks,
    full_name: str = Form(...),
    job_role: str = Form(...),
    email: str = Form(...),
    dob: str = Form(...),
    phone: str = Form(...),
    aadhaar: str = Form(...),
    resume: UploadFile = File(...),
):
    payload = ApplicationCreate(full_name=full_name, job_role=job_role, email=email, dob=dob, phone=phone)

    db = get_db()
    role_doc = await db.job_roles.find_one({"role_name": payload.job_role, "active": True})
    if not role_doc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected job role is not available.")

    try:
        aadhaar_digits = normalise_aadhaar(aadhaar)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    aadhaar_hash = hash_aadhaar(aadhaar_digits)

    allowed = await blocked_until(aadhaar_hash, payload.email.lower())
    if allowed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=wait_message(allowed))

    # An application for this job that is still current: they should sign in, not apply again.
    earlier = await db.candidates.find({"email": payload.email.lower(), "job_role": payload.job_role}).to_list(None)
    earlier += await db.candidates.find({"aadhaar_hash": aadhaar_hash, "job_role": payload.job_role}).to_list(None)
    if any(add_months(c["application_date"], settings.retake_wait_months) > utcnow() for c in earlier):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied for this job role.",
        )

    content = await resume.read()
    _validate_resume(resume, len(content))

    os.makedirs(settings.resume_storage_path, exist_ok=True)
    ext = os.path.splitext(resume.filename)[1].lower()
    stored_filename = f"{uuid.uuid4().hex}{ext}"
    stored_path = os.path.join(settings.resume_storage_path, stored_filename)
    with open(stored_path, "wb") as f:
        f.write(content)

    screening = role_doc.get("screening_enabled") is not False
    candidate_id = generate_application_id()
    now = utcnow()
    candidate_doc = {
        "candidate_id": candidate_id,
        "full_name": payload.full_name,
        "job_role": payload.job_role,
        "email": payload.email.lower(),
        "dob": datetime.combine(payload.dob, datetime.min.time()),
        "phone": payload.phone,
        "aadhaar_hash": aadhaar_hash,
        "aadhaar_last4": aadhaar_digits[-4:],
        "resume_path": stored_path,
        "resume_filename": resume.filename,
        "application_date": now,
        "application_status": "PENDING_SCREENING" if screening else "SHORTLISTED",
        "authentication_status": "NOT_VERIFIED",
    }

    try:
        await db.candidates.insert_one(candidate_doc)
    except asyncpg.UniqueViolationError:
        # Lost a race with a concurrent identical submission.
        os.remove(stored_path)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An application already exists for this email and job role.",
        )

    if screening:
        background_tasks.add_task(run_screening, candidate_id)
    else:
        background_tasks.add_task(send_shortlisted_email, candidate_doc, screened=False)

    return ApplicationConfirmation(
        application_id=candidate_id,
        candidate_name=payload.full_name,
        job_role=payload.job_role,
        submitted_at=now.isoformat(),
        screening_enabled=screening,
    )


@router.get("/{application_id}/confirmation", response_model=ApplicationConfirmation)
async def get_confirmation(application_id: str):
    db = get_db()
    candidate = await db.candidates.find_one({"candidate_id": application_id})
    if not candidate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    return ApplicationConfirmation(
        application_id=candidate["candidate_id"],
        candidate_name=candidate["full_name"],
        job_role=candidate["job_role"],
        submitted_at=candidate["application_date"].isoformat(),
        screening_enabled=await is_screening_enabled(candidate["job_role"]),
    )
