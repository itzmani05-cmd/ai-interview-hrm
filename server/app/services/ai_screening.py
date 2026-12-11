"""AI-powered resume screening engine (Round 1).

Uses Google Gemini to extract candidate information and semantically compare
it against the predefined job role requirements, returning structured JSON.
The AI NEVER decides the final SHORTLISTED/NOT_SHORTLISTED outcome — that is
determined deterministically by `screening_service` against the job role's
configured `screening_threshold`, so the business rule stays consistent and
auditable regardless of model wording.
"""

import asyncio
import json
import logging

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Retry transient Gemini failures (overload / rate limit / server errors).
RETRYABLE_CODES = {429, 500, 503, 504}
MAX_ATTEMPTS = 5
BASE_DELAY_SECONDS = 2  # waits 2, 4, 8, 16s between attempts


class AIScreeningError(Exception):
    pass


_client: genai.Client | None = None


def _get_client() -> genai.Client:
    global _client
    if not settings.gemini_configured:
        raise AIScreeningError(
            "GEMINI_API_KEY is not configured. AI resume screening is unavailable."
        )
    if _client is None:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client


SCREENING_RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "extracted_name": {"type": "string"},
        "extracted_email": {"type": "string"},
        "extracted_phone": {"type": "string"},
        "education": {"type": "array", "items": {"type": "string"}},
        "certifications": {"type": "array", "items": {"type": "string"}},
        "projects": {"type": "array", "items": {"type": "string"}},
        "skills_score": {"type": "integer"},
        "qualification_score": {"type": "integer"},
        "experience_score": {"type": "integer"},
        "overall_score": {"type": "integer"},
        "matched_skills": {"type": "array", "items": {"type": "string"}},
        "missing_skills": {"type": "array", "items": {"type": "string"}},
        "screening_explanation": {"type": "string"},
    },
    "required": [
        "skills_score",
        "qualification_score",
        "experience_score",
        "overall_score",
        "matched_skills",
        "missing_skills",
        "screening_explanation",
    ],
}


def _build_prompt(resume_text: str, job_role: dict) -> str:
    return f"""You are an impartial AI recruitment screening assistant for BIGWIGS
TECHNOLOGIES PRIVATE LIMITED. Evaluate the candidate resume below ONLY against
the job role described. Use semantic matching (recognize synonyms and related
terminology), not only exact keyword matches. Do not compare against any job
role other than the one given.

JOB ROLE: {job_role["role_name"]}
JOB DESCRIPTION: {job_role["description"]}
REQUIRED SKILLS: {", ".join(job_role["required_skills"])}
REQUIRED KEYWORDS: {", ".join(job_role["required_keywords"])}
QUALIFICATION REQUIREMENTS: {job_role["qualification_requirements"]}

RESUME TEXT:
---
{resume_text[:12000]}
---

Score each dimension from 0-100:
- skills_score: how well the candidate's demonstrated skills match REQUIRED SKILLS/KEYWORDS.
- qualification_score: how well education/qualifications match the requirements.
- experience_score: relevance of any work experience/projects to this role.
- overall_score: a holistic 0-100 score combining the above (do not simply average blindly; weigh skills most heavily for this role).

List matched_skills (skills/keywords actually evidenced in the resume) and
missing_skills (required skills/keywords not evidenced). Write a concise,
factual screening_explanation (2-3 sentences) citing concrete evidence from
the resume. Do not fabricate experience or qualifications not present in the
text. If the resume text appears garbled or unrelated to a real resume, still
score honestly based on what is extractable.

Return ONLY the JSON object matching the required schema."""


async def screen_resume(resume_text: str, job_role: dict) -> dict:
    client = _get_client()
    prompt = _build_prompt(resume_text, job_role)

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=SCREENING_RESPONSE_SCHEMA,
        temperature=0.2,
    )

    try:
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                response = await asyncio.to_thread(
                    client.models.generate_content,
                    model="gemini-3.5-flash-lite",
                    contents=prompt,
                    config=config,
                )
                break
            except genai_errors.APIError as exc:
                if exc.code not in RETRYABLE_CODES or attempt == MAX_ATTEMPTS:
                    raise
                delay = BASE_DELAY_SECONDS * 2 ** (attempt - 1)
                logger.warning(
                    "Gemini transient error %s (attempt %d/%d); retrying in %ds",
                    exc.code, attempt, MAX_ATTEMPTS, delay,
                )
                await asyncio.sleep(delay)
        data = json.loads(response.text)
    except json.JSONDecodeError as exc:
        raise AIScreeningError(f"Gemini returned invalid JSON: {exc}") from exc
    except Exception as exc:  # noqa: BLE001
        raise AIScreeningError(f"Gemini request failed: {exc}") from exc

    for field in ("skills_score", "qualification_score", "experience_score", "overall_score"):
        data[field] = max(0, min(100, int(data.get(field, 0))))

    data.setdefault("matched_skills", [])
    data.setdefault("missing_skills", [])
    data.setdefault("screening_explanation", "")
    return data
