"""Round 2 online assessment engine: question selection, timing, violations,
answer persistence and submission — all enforced server-side so a candidate
cannot manipulate the timer, replay the attempt, or alter answers after lock.
"""

import logging
import random
from datetime import timedelta

from app.config import get_settings
from app.database import get_db
from app.security import new_id, utcnow
from app.services.job_rules import get_assessment_rules
from app.services.scoring_service import evaluate_attempt

logger = logging.getLogger(__name__)
settings = get_settings()

DIFFICULTY_SPLIT = {"easy": 0.3, "medium": 0.45, "hard": 0.25}


class AssessmentError(Exception):
    pass


async def _select_questions(job_role: str, candidate_id: str, total: int) -> list[dict]:
    db = get_db()
    all_questions = await db.question_banks.find(
        {"job_role": job_role, "active": True}
    ).to_list(length=None)
    if len(all_questions) < total:
        raise AssessmentError("Question bank does not have enough active questions for this role.")

    previously_used_cursor = db.assessment_attempts.find(
        {"candidate_id": candidate_id}, {"assigned_question_ids": 1}
    )
    used_ids: set[str] = set()
    async for prev in previously_used_cursor:
        used_ids.update(prev.get("assigned_question_ids", []))

    by_difficulty: dict[str, list[dict]] = {"easy": [], "medium": [], "hard": []}
    for q in all_questions:
        by_difficulty.setdefault(q.get("difficulty", "medium"), []).append(q)

    selected: list[dict] = []
    for difficulty, ratio in DIFFICULTY_SPLIT.items():
        pool = by_difficulty.get(difficulty, [])
        unused = [q for q in pool if q["question_id"] not in used_ids]
        fresh_pool = unused if unused else pool
        random.shuffle(fresh_pool)
        count = round(total * ratio)
        selected.extend(fresh_pool[:count])

    # Top up / trim to exactly `total`, avoiding duplicates.
    chosen_ids = {q["question_id"] for q in selected}
    if len(selected) < total:
        remaining = [q for q in all_questions if q["question_id"] not in chosen_ids]
        random.shuffle(remaining)
        selected.extend(remaining[: total - len(selected)])
    selected = selected[:total]
    random.shuffle(selected)
    return selected


async def get_instructions(candidate: dict) -> dict:
    db = get_db()
    rules = await get_assessment_rules(candidate["job_role"])
    existing_attempt = await db.assessment_attempts.find_one({"candidate_id": candidate["candidate_id"]})
    return {
        "candidate_name": candidate["full_name"],
        "job_role": candidate["job_role"],
        "total_questions": rules["questions"],
        "duration_minutes": rules["duration_minutes"],
        "total_marks": rules["questions"],
        "passing_marks": rules["pass_marks"],
        "already_attempted": existing_attempt is not None,
        "attempt_status": existing_attempt["attempt_status"] if existing_attempt else None,
    }


async def start_assessment(candidate: dict) -> dict:
    db = get_db()

    existing = await db.assessment_attempts.find_one({"candidate_id": candidate["candidate_id"]})
    if existing:
        raise AssessmentError("An assessment attempt already exists for this candidate.")

    rules = await get_assessment_rules(candidate["job_role"])
    questions = await _select_questions(candidate["job_role"], candidate["candidate_id"], rules["questions"])
    now = utcnow()
    end_time = now + timedelta(minutes=rules["duration_minutes"])

    attempt = {
        "attempt_id": new_id("ATT"),
        "candidate_id": candidate["candidate_id"],
        "job_role": candidate["job_role"],
        "assigned_question_ids": [q["question_id"] for q in questions],
        "start_time": now,
        "end_time": end_time,
        "duration": rules["duration_minutes"] * 60,
        "attempt_status": "IN_PROGRESS",
        "violation_count": 0,
        "submission_status": "NOT_SUBMITTED",
    }
    await db.assessment_attempts.insert_one(attempt)

    question_payload = [
        {
            "question_id": q["question_id"],
            "question_number": idx + 1,
            "question": q["question"],
            "options": q["options"],
        }
        for idx, q in enumerate(questions)
    ]

    return {
        "attempt_id": attempt["attempt_id"],
        "server_start_time": now.isoformat(),
        "duration_seconds": attempt["duration"],
        "questions": question_payload,
    }


async def _get_active_attempt(attempt_id: str, candidate_id: str) -> dict:
    db = get_db()
    attempt = await db.assessment_attempts.find_one({"attempt_id": attempt_id})
    if not attempt or attempt["candidate_id"] != candidate_id:
        raise AssessmentError("Assessment attempt not found or does not belong to this candidate.")
    return attempt


async def get_status(attempt_id: str, candidate_id: str) -> dict:
    db = get_db()
    attempt = await _get_active_attempt(attempt_id, candidate_id)
    now = utcnow()
    seconds_remaining = max(0, int((attempt["end_time"] - now).total_seconds()))

    if attempt["attempt_status"] == "IN_PROGRESS" and seconds_remaining == 0:
        attempt = await _auto_submit(attempt, reason="TIME_EXPIRED")

    answered_cursor = db.candidate_answers.find({"attempt_id": attempt_id}, {"question_id": 1})
    answered_ids = [a["question_id"] async for a in answered_cursor]

    return {
        "attempt_id": attempt["attempt_id"],
        "attempt_status": attempt["attempt_status"],
        "server_time": now.isoformat(),
        "end_time": attempt["end_time"].isoformat(),
        "seconds_remaining": seconds_remaining,
        "violation_count": attempt.get("violation_count", 0),
        "answered_question_ids": answered_ids,
    }


async def save_answer(attempt_id: str, candidate_id: str, question_id: str, selected_answer: str) -> None:
    db = get_db()
    attempt = await _get_active_attempt(attempt_id, candidate_id)

    if attempt["attempt_status"] != "IN_PROGRESS":
        raise AssessmentError("This assessment attempt is no longer active.")
    if utcnow() >= attempt["end_time"]:
        await _auto_submit(attempt, reason="TIME_EXPIRED")
        raise AssessmentError("Time has expired; the assessment was auto-submitted.")
    if question_id not in attempt["assigned_question_ids"]:
        raise AssessmentError("This question is not part of the current attempt.")

    await db.candidate_answers.update_one(
        {"attempt_id": attempt_id, "question_id": question_id},
        {
            "$set": {
                "answer_id": new_id("ANS"),
                "attempt_id": attempt_id,
                "question_id": question_id,
                "selected_answer": selected_answer,
                "answered_at": utcnow(),
            }
        },
        upsert=True,
    )


async def record_violation(attempt_id: str, candidate_id: str, violation_type: str) -> dict:
    db = get_db()
    attempt = await _get_active_attempt(attempt_id, candidate_id)

    if attempt["attempt_status"] != "IN_PROGRESS":
        return {
            "violation_number": attempt.get("violation_count", 0),
            "action_taken": "NONE",
            "attempt_status": attempt["attempt_status"],
            "message": "Assessment is no longer active.",
        }

    new_count = attempt.get("violation_count", 0) + 1
    action_taken = "WARNING" if new_count < settings.max_violations else "TERMINATED"

    await db.violations.insert_one(
        {
            "violation_id": new_id("VIO"),
            "candidate_id": candidate_id,
            "attempt_id": attempt_id,
            "violation_type": violation_type,
            "violation_number": new_count,
            "violation_timestamp": utcnow(),
            "action_taken": action_taken,
        }
    )

    update = {"violation_count": new_count}
    message = (
        "You have attempted to leave the assessment environment. This is your "
        "first warning. If you repeat this action, your assessment will be terminated."
    )

    if action_taken == "TERMINATED":
        update["attempt_status"] = "DISQUALIFIED"
        update["submission_status"] = "DISQUALIFIED"
        update["end_time"] = utcnow()
        message = (
            "You have violated the assessment rules more than once. "
            "Your assessment has been terminated."
        )

    await db.assessment_attempts.update_one({"attempt_id": attempt_id}, {"$set": update})

    if action_taken == "TERMINATED":
        final_attempt = await db.assessment_attempts.find_one({"attempt_id": attempt_id})
        await evaluate_attempt(final_attempt)
        from app.services.email_service import send_result_email

        candidate = await db.candidates.find_one({"candidate_id": candidate_id})
        result = await db.assessment_results.find_one({"attempt_id": attempt_id})
        if candidate and result:
            await send_result_email(candidate, result)

    return {
        "violation_number": new_count,
        "action_taken": action_taken,
        "attempt_status": update.get("attempt_status", attempt["attempt_status"]),
        "message": message,
    }


async def _auto_submit(attempt: dict, reason: str) -> dict:
    db = get_db()
    update = {
        "attempt_status": "COMPLETED" if reason == "TIME_EXPIRED" else "INCOMPLETE",
        "submission_status": reason,
        "end_time": utcnow(),
    }
    await db.assessment_attempts.update_one({"attempt_id": attempt["attempt_id"]}, {"$set": update})
    attempt = {**attempt, **update}

    result = await evaluate_attempt(attempt)
    from app.services.email_service import send_result_email

    candidate = await db.candidates.find_one({"candidate_id": attempt["candidate_id"]})
    if candidate:
        await send_result_email(candidate, result)
    return attempt


async def submit_assessment(attempt_id: str, candidate_id: str) -> dict:
    db = get_db()
    attempt = await _get_active_attempt(attempt_id, candidate_id)

    if attempt["attempt_status"] != "IN_PROGRESS":
        raise AssessmentError("This assessment attempt has already been finalized.")

    update = {
        "attempt_status": "COMPLETED",
        "submission_status": "SUBMITTED",
        "end_time": utcnow(),
    }
    await db.assessment_attempts.update_one({"attempt_id": attempt_id}, {"$set": update})
    attempt = {**attempt, **update}

    result = await evaluate_attempt(attempt)

    from app.services.email_service import send_result_email

    candidate = await db.candidates.find_one({"candidate_id": candidate_id})
    if candidate:
        await send_result_email(candidate, result)

    return result
