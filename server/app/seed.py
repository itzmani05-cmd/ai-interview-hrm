"""Seeds predefined job roles and question banks into Supabase Postgres (`screening` schema).

Runs automatically on API startup (idempotent upserts) and can also be run
standalone: `python -m app.seed`.
"""

import asyncio
import logging

from app.database import Database
from app.data.job_roles_seed import JOB_ROLES
from app.data.computer_question_bank import COMPUTER_QUESTIONS
from app.data.round_question_bank import APTITUDE_QUESTIONS, ENGLISH_QUESTIONS
from app.data.rounds import MCQ_BANKS
from app.security import new_id

logger = logging.getLogger(__name__)


async def seed_job_roles(db: Database) -> None:
    """Create the starter jobs once. HR edits them from the HRM, so never overwrite."""
    for role in JOB_ROLES:
        if not await db.job_roles.find_one({"role_id": role["role_id"]}):
            await db.job_roles.insert_one(role)
    logger.info("Ensured %d starter job roles.", len(JOB_ROLES))


async def _seed_question_set(db: Database, job_role_name: str, questions: list[tuple]) -> None:
    """Adds whatever is missing. Existing questions keep their ids, so attempts under way still score."""
    existing = await db.question_banks.find({"job_role": job_role_name}).to_list(length=None)
    have = {(q["question"], q["correct_answer"]) for q in existing}
    docs = [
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
        for topic, difficulty, question_text, options, correct_answer in questions
        if (question_text, correct_answer) not in have
    ]
    await db.question_banks.insert_many(docs)
    logger.info("Added %d questions for %s.", len(docs), job_role_name)


async def seed_question_banks(db: Database) -> None:
    await _seed_question_set(db, MCQ_BANKS["english"], ENGLISH_QUESTIONS)
    await _seed_question_set(db, MCQ_BANKS["aptitude"], APTITUDE_QUESTIONS)
    await _seed_question_set(db, MCQ_BANKS["computer"], COMPUTER_QUESTIONS)


async def _main() -> None:
    from app.database import get_db

    db = get_db()
    await seed_job_roles(db)
    await seed_question_banks(db)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(_main())
