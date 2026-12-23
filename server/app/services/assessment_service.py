"""Round engine: question selection, timing, violations, answer persistence and
submission, all enforced server-side so a candidate cannot manipulate the timer,
replay a round, skip ahead, or alter answers after lock.
"""

import logging
import random
from datetime import timedelta

from app.config import get_settings
from app.data.rounds import MCQ_BANKS, ROUND_LABELS, TYPING_PASSAGES
from app.database import get_db
from app.security import new_id, utcnow
from app.services.eligibility import blocked_until, wait_message
from app.services.job_rules import get_round_rules
from app.services.progress import get_progress, get_results
from app.services.scoring_service import evaluate_attempt

logger = logging.getLogger(__name__)
settings = get_settings()

DIFFICULTY_SPLIT = {"easy": 0.3, "medium": 0.45, "hard": 0.25}

# Time allowed for the final typed text to arrive after the clock runs out.
SUBMIT_GRACE = timedelta(seconds=10)


class AssessmentError(Exception):
    pass


async def _select_questions(bank: str, total: int) -> list[dict]:
    all_questions = await get_db().question_banks.find(
        {"job_role": bank, "active": True}
    ).to_list(length=None)
    if len(all_questions) < total:
        raise AssessmentError("The question bank does not have enough active questions for this round.")

    by_difficulty: dict[str, list[dict]] = {}
    for q in all_questions:
        by_difficulty.setdefault(q.get("difficulty", "medium"), []).append(q)

    selected: list[dict] = []
    for difficulty, ratio in DIFFICULTY_SPLIT.items():
        pool = by_difficulty.get(difficulty, [])
        random.shuffle(pool)
        selected.extend(pool[: round(total * ratio)])

    # Top up / trim to exactly `total`, avoiding duplicates.
    chosen_ids = {q["question_id"] for q in selected}
    if len(selected) < total:
        remaining = [q for q in all_questions if q["question_id"] not in chosen_ids]
        random.shuffle(remaining)
        selected.extend(remaining[: total - len(selected)])
    selected = selected[:total]
    random.shuffle(selected)
    return selected


async def _notify_if_finished(candidate_id: str) -> None:
    """Email the outcome once, when a candidate fails a round or passes them all."""
    progress = await get_progress(candidate_id)
    if progress["overall_status"] == "IN_PROGRESS":
        return
    from app.services.email_service import send_result_email

    candidate = await get_db().candidates.find_one({"candidate_id": candidate_id})
    if candidate:
        await send_result_email(candidate, progress, await get_results(candidate_id))


async def _finish(attempt: dict, attempt_status: str, submission_status: str) -> dict:
    update = {
        "attempt_status": attempt_status,
        "submission_status": submission_status,
        "end_time": min(utcnow(), attempt["end_time"]),
    }
    await get_db().assessment_attempts.update_one({"attempt_id": attempt["attempt_id"]}, {"$set": update})
    result = await evaluate_attempt({**attempt, **update})
    await _notify_if_finished(attempt["candidate_id"])
    return result


async def _expire_stale_attempts(candidate_id: str) -> None:
    """Score rounds whose time ran out while the candidate was away."""
    attempts = await get_db().assessment_attempts.find(
        {"candidate_id": candidate_id, "attempt_status": "IN_PROGRESS"}
    ).to_list(length=None)
    for attempt in attempts:
        if attempt.get("round") and utcnow() >= attempt["end_time"] + SUBMIT_GRACE:
            await _finish(attempt, "COMPLETED", "TIME_EXPIRED")


async def _check_retake_wait(candidate: dict) -> None:
    """Stops a first round if this person attended under another application recently."""
    if await get_db().assessment_attempts.find_one({"candidate_id": candidate["candidate_id"]}):
        return  # Already under way: finishing the later rounds is the same assessment.
    allowed = await blocked_until(candidate.get("aadhaar_hash"), candidate["email"], candidate["candidate_id"])
    if allowed:
        raise AssessmentError(wait_message(allowed))


async def get_instructions(candidate: dict) -> dict:
    candidate_id = candidate["candidate_id"]
    await _expire_stale_attempts(candidate_id)
    await _check_retake_wait(candidate)
    progress = await get_progress(candidate_id)
    data = {
        "candidate_name": candidate["full_name"],
        "job_role": candidate["job_role"],
        "overall_status": progress["overall_status"],
        "rounds": progress["rounds"],
    }
    name = progress["next_round"]
    if not name:
        return data
    rules = (await get_round_rules(candidate["job_role"]))[name]
    attempt = await get_db().assessment_attempts.find_one({"candidate_id": candidate_id, "round": name})
    return {
        **data,
        "round": name,
        "round_label": ROUND_LABELS[name],
        "total_questions": rules.get("questions"),
        "duration_minutes": rules["duration_minutes"],
        "passing_marks": rules.get("pass_marks"),
        "min_wpm": rules.get("min_wpm"),
        "min_accuracy": rules.get("min_accuracy"),
        "in_progress": attempt is not None,
    }


def _shuffled(options: list[str], seed: str) -> list[str]:
    """A different order for each candidate, but the same one if they reload."""
    options = list(options)
    random.Random(seed).shuffle(options)
    return options


async def _attempt_payload(attempt: dict) -> dict:
    """Candidate-facing view of an attempt, including what they've saved so far."""
    db = get_db()
    ids = attempt["assigned_question_ids"]
    saved = await db.candidate_answers.find({"attempt_id": attempt["attempt_id"]}).to_list(length=None)
    payload = {
        "attempt_id": attempt["attempt_id"],
        "round": attempt["round"],
        "round_label": ROUND_LABELS[attempt["round"]],
        "end_time": attempt["end_time"].isoformat(),
        "violation_count": attempt.get("violation_count", 0),
        "questions": [],
        "saved_answers": {a["question_id"]: a["selected_answer"] for a in saved},
    }
    if attempt["round"] == "typing":
        return {**payload, "passage_id": ids[0], "passage": TYPING_PASSAGES[ids[0]]}

    docs = await db.question_banks.find({"question_id": {"$in": ids}}).to_list(length=None)
    by_id = {q["question_id"]: q for q in docs}
    payload["questions"] = [
        {
            "question_id": qid,
            "question_number": idx + 1,
            "question": by_id[qid]["question"],
            "options": _shuffled(by_id[qid]["options"], attempt["attempt_id"] + qid),
        }
        for idx, qid in enumerate(qid for qid in ids if qid in by_id)
    ]
    return payload


async def start_round(candidate: dict) -> dict:
    """Start the candidate's next round, or resume it if already under way."""
    db = get_db()
    candidate_id = candidate["candidate_id"]
    await _expire_stale_attempts(candidate_id)
    name = (await get_progress(candidate_id))["next_round"]
    if not name:
        raise AssessmentError("You have no rounds left to take.")
    await _check_retake_wait(candidate)

    existing = await db.assessment_attempts.find_one({"candidate_id": candidate_id, "round": name})
    if existing:
        if existing["attempt_status"] != "IN_PROGRESS":
            raise AssessmentError("This round has already been finalized.")
        return await _attempt_payload(existing)

    rules = (await get_round_rules(candidate["job_role"]))[name]
    if name == "typing":
        ids = [random.choice(list(TYPING_PASSAGES))]
    else:
        ids = [q["question_id"] for q in await _select_questions(MCQ_BANKS[name], rules["questions"])]
    now = utcnow()

    attempt = {
        "attempt_id": new_id("ATT"),
        "candidate_id": candidate_id,
        "job_role": candidate["job_role"],
        "round": name,
        "assigned_question_ids": ids,
        "start_time": now,
        "end_time": now + timedelta(minutes=rules["duration_minutes"]),
        "duration": rules["duration_minutes"] * 60,
        "attempt_status": "IN_PROGRESS",
        "violation_count": 0,
        "submission_status": "NOT_SUBMITTED",
    }
    await db.assessment_attempts.insert_one(attempt)
    return await _attempt_payload(attempt)


async def _get_attempt(attempt_id: str, candidate_id: str) -> dict:
    attempt = await get_db().assessment_attempts.find_one({"attempt_id": attempt_id})
    if not attempt or attempt["candidate_id"] != candidate_id:
        raise AssessmentError("Assessment attempt not found or does not belong to this candidate.")
    return attempt


async def get_status(attempt_id: str, candidate_id: str) -> dict:
    db = get_db()
    attempt = await _get_attempt(attempt_id, candidate_id)
    now = utcnow()
    seconds_remaining = max(0, int((attempt["end_time"] - now).total_seconds()))

    if attempt["attempt_status"] == "IN_PROGRESS" and now >= attempt["end_time"] + SUBMIT_GRACE:
        await _finish(attempt, "COMPLETED", "TIME_EXPIRED")
        attempt = await _get_attempt(attempt_id, candidate_id)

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


async def _store_answer(attempt_id: str, question_id: str, selected_answer: str) -> None:
    await get_db().candidate_answers.update_one(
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


async def save_answer(attempt_id: str, candidate_id: str, question_id: str, selected_answer: str) -> None:
    attempt = await _get_attempt(attempt_id, candidate_id)

    if attempt["attempt_status"] != "IN_PROGRESS":
        raise AssessmentError("This assessment attempt is no longer active.")
    if utcnow() >= attempt["end_time"]:
        raise AssessmentError("Time has expired; no more changes can be saved.")
    if question_id not in attempt["assigned_question_ids"]:
        raise AssessmentError("This question is not part of the current attempt.")

    await _store_answer(attempt_id, question_id, selected_answer)


async def record_violation(attempt_id: str, candidate_id: str, violation_type: str) -> dict:
    db = get_db()
    attempt = await _get_attempt(attempt_id, candidate_id)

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
    await db.assessment_attempts.update_one(
        {"attempt_id": attempt_id}, {"$set": {"violation_count": new_count}}
    )

    attempt_status = attempt["attempt_status"]
    message = (
        "You have attempted to leave the assessment environment. This is your "
        "first warning. If you repeat this action, your assessment will be terminated."
    )
    if action_taken == "TERMINATED":
        attempt_status = "DISQUALIFIED"
        message = (
            "You have violated the assessment rules more than once. "
            "Your assessment has been terminated."
        )
        await _finish({**attempt, "violation_count": new_count}, "DISQUALIFIED", "DISQUALIFIED")

    return {
        "violation_number": new_count,
        "action_taken": action_taken,
        "attempt_status": attempt_status,
        "message": message,
    }


async def submit_assessment(attempt_id: str, candidate_id: str, typed_text: str | None = None) -> dict:
    attempt = await _get_attempt(attempt_id, candidate_id)

    if attempt["attempt_status"] != "IN_PROGRESS":
        raise AssessmentError("This assessment attempt has already been finalized.")

    if utcnow() > attempt["end_time"] + SUBMIT_GRACE:
        return await _finish(attempt, "COMPLETED", "TIME_EXPIRED")

    if attempt["round"] == "typing" and typed_text is not None:
        await _store_answer(attempt_id, attempt["assigned_question_ids"][0], typed_text)
    return await _finish(attempt, "COMPLETED", "SUBMITTED")
