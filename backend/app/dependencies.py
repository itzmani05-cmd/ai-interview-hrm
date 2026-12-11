import jwt
from fastapi import Header, HTTPException, status

from app.database import get_db
from app.security import decode_token


async def get_current_candidate(authorization: str = Header(default="")) -> dict:
    """Resolves the candidate owning the bearer session token.

    Every protected route depends on this so a candidate can never act on
    another candidate's attempt/result by guessing or changing an ID in the
    URL/body — ownership is derived solely from the signed session token.
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing session token.")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        payload = decode_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session token.")

    candidate_id = payload.get("sub")
    db = get_db()
    candidate = await db.candidates.find_one({"candidate_id": candidate_id})
    if not candidate:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Candidate not found.")
    return candidate
