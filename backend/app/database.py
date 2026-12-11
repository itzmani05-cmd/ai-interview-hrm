import logging

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


def get_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        # tz_aware=True so every datetime read back from MongoDB is UTC-aware,
        # matching `app.security.utcnow()` — otherwise naive/aware subtraction
        # (e.g. attempt["end_time"] - utcnow()) raises a TypeError at runtime.
        _client = AsyncIOMotorClient(settings.mongodb_uri, tz_aware=True)
    return _client


def get_db() -> AsyncIOMotorDatabase:
    global _db
    if _db is None:
        _db = get_client()[settings.database_name]
    return _db


async def create_indexes() -> None:
    db = get_db()
    await db.candidates.create_index("candidate_id", unique=True)
    await db.candidates.create_index([("email", 1), ("job_role", 1)], unique=True)
    await db.job_roles.create_index("role_id", unique=True)
    await db.screening_results.create_index("candidate_id")
    await db.email_logs.create_index([("candidate_id", 1), ("email_type", 1)])
    await db.question_banks.create_index([("job_role", 1), ("active", 1)])
    await db.assessment_attempts.create_index("attempt_id", unique=True)
    await db.assessment_attempts.create_index("candidate_id")
    await db.candidate_answers.create_index([("attempt_id", 1), ("question_id", 1)], unique=True)
    await db.assessment_results.create_index("result_id", unique=True)
    await db.assessment_results.create_index("candidate_id")
    await db.violations.create_index("attempt_id")
    logger.info("MongoDB indexes ensured.")


async def close_client() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None
