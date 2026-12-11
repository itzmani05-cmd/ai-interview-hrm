"""Seeds predefined job roles and question banks into MongoDB.

Runs automatically on API startup (idempotent upserts) and can also be run
standalone: `python -m app.seed`.
"""

import asyncio
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.data.job_roles_seed import JOB_ROLES
from app.data.question_bank_seed import ANNOTATION_OPERATOR_QUESTIONS, DATA_ENTRY_AGENT_QUESTIONS
from app.security import new_id

logger = logging.getLogger(__name__)


async def seed_job_roles(db: AsyncIOMotorDatabase) -> None:
    for role in JOB_ROLES:
        await db.job_roles.update_one({"role_id": role["role_id"]}, {"$set": role}, upsert=True)
    logger.info("Seeded %d job roles.", len(JOB_ROLES))


async def _seed_question_set(db: AsyncIOMotorDatabase, job_role_name: str, questions: list[tuple]) -> None:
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


async def seed_question_banks(db: AsyncIOMotorDatabase) -> None:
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
