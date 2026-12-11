"""Server-to-server routes for the HRM. Not for candidates: guarded by a shared key."""

import hmac
import os

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.responses import FileResponse

from app.config import get_settings
from app.database import get_db

settings = get_settings()
router = APIRouter(prefix="/api/internal", tags=["internal"])

MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


async def require_internal_key(x_internal_key: str = Header(default="")) -> None:
    if not settings.internal_api_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Internal API is not configured.")
    if not hmac.compare_digest(x_internal_key.encode(), settings.internal_api_key.encode()):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden.")


@router.get("/resumes/{candidate_id}", dependencies=[Depends(require_internal_key)])
async def get_resume(candidate_id: str):
    candidate = await get_db().candidates.find_one({"candidate_id": candidate_id})
    if not candidate or not candidate.get("resume_path"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    # Only ever serve files that sit inside the resume folder.
    root = os.path.realpath(settings.resume_storage_path)
    path = os.path.realpath(candidate["resume_path"])
    if os.path.commonpath([root, path]) != root or not os.path.isfile(path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume file is missing.")

    ext = os.path.splitext(path)[1].lower()
    return FileResponse(
        path,
        media_type=MEDIA_TYPES.get(ext, "application/octet-stream"),
        filename=candidate.get("resume_filename") or f"resume{ext}",
    )
