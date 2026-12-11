"""Seeds predefined job roles and question banks into Supabase Postgres (`screening` schema).

Runs automatically on API startup (idempotent upserts) and can also be run
standalone: `python -m app.seed`.
"""

import asyncio
import logging

from app.database import Database
from app.data.job_roles_seed import JOB_ROLES
from app.data.question_bank_seed import ANNOTATION_OPERATOR_QUESTIONS, DATA_ENTRY_AGENT_QUESTIONS
from app.security import new_id

logger = logging.getLogger(__name__)


async def seed_job_roles(db: Database) -> None:
    for role in JOB_ROLES:
        await db.job_roles.update_one({"role_id": role["role_id"]}, {"$set": role}, upsert=True)
    # Give older jobs explicit rules (new jobs added from the HRM already carry theirs).
    from app.config import get_settings
    from app.database import _get_pool

    s = get_settings()
    pool = await _get_pool()
    await pool.execute(
        'UPDATE screening."job_roles" SET '
        '"assessment_questions" = COALESCE("assessment_questions", $1), '
        '"assessment_duration_minutes" = COALESCE("assessment_duration_minutes", $2), '
        '"pass_marks" = COALESCE("pass_marks", $3) '
        'WHERE "assessment_questions" IS NULL OR "assessment_duration_minutes" IS NULL OR "pass_marks" IS NULL',
        s.assessment_total_questions, s.assessment_duration_minutes, s.assessment_pass_marks,
    )
    logger.info("Seeded %d job roles.", len(JOB_ROLES))


async def _seed_question_set(db: Database, job_role_name: str, questions: list[tuple]) -> None:
    existing_count = await db.question_banks.count_documents({"job_role": job_role_name})
    if existing_count >= len(questions):
        return

    await db.question_banks.delete_many({"job_role": job_role_name})
    docs = []
    for topic, difficulty, question_text, options, correct_answer in questions:
        docs.append(
            {
                "question_id": new_id("Q"),
                "job_role": job_role_name,
                "question": question_text,
                "options": options,
                "correct_answer": correct_answer,
                "difficulty": difficulty,
                "topic": topic,
                "active": True,
            }
        )
    await db.question_banks.insert_many(docs)
    logger.info("Seeded %d questions for %s.", len(docs), job_role_name)


async def seed_question_banks(db: Database) -> None:
    await _seed_question_set(db, "Data Entry Agent", DATA_ENTRY_AGENT_QUESTIONS)
    await _seed_question_set(db, "Annotation Operator", ANNOTATION_OPERATOR_QUESTIONS)


async def _main() -> None:
    from app.database import get_db

    db = get_db()
    await seed_job_roles(db)
    await seed_question_banks(db)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(_main())
