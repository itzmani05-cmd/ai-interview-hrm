"""Objective scoring for every round.

Marks come strictly from the backend answer key or the source passage, never
from any AI judgement.
"""

import difflib

from app.data.rounds import TYPING_PASSAGES
from app.database import get_db
from app.security import new_id, utcnow
from app.services.job_rules import get_round_rules

# Share of the passage that counts as "finished it", so speed is timed to the submit.
PASSAGE_FINISHED = 0.9


def _final_status(attempt: dict, passed: bool) -> str:
    if attempt["attempt_status"] in ("DISQUALIFIED", "INCOMPLETE"):
        return attempt["attempt_status"]
    return "PASSED" if passed else "FAILED"


def score_typing(passage: str, typed: str, elapsed_seconds: float, duration_seconds: int) -> dict:
    """Net words per minute (5 correct characters = 1 word) and accuracy.

    Speed is measured over the whole round unless the passage was finished, so
    submitting a few quick words early cannot pass.
    """
    typed = " ".join(typed.split())
    matcher = difflib.SequenceMatcher(None, passage, typed, autojunk=False)
    correct = sum(block.size for block in matcher.get_matching_blocks())
    finished = correct >= len(passage) * PASSAGE_FINISHED
    seconds = max(elapsed_seconds if finished else duration_seconds, 1)
    return {
        "words_per_minute": round(correct / 5 / (seconds / 60), 1),
        "accuracy": round(correct / len(typed) * 100, 1) if typed else 0.0,
    }


async def evaluate_attempt(attempt: dict) -> dict:
    db = get_db()

    existing = await db.assessment_results.find_one({"attempt_id": attempt["attempt_id"]})
    if existing:
        return existing

    rules = (await get_round_rules(attempt["job_role"]))[attempt["round"]]
    answers_cursor = db.candidate_answers.find({"attempt_id": attempt["attempt_id"]})
    answers = {a["question_id"]: a["selected_answer"] async for a in answers_cursor}
    end_time = attempt.get("end_time") or utcnow()
    time_taken = int((end_time - attempt["start_time"]).total_seconds())
    ids = attempt["assigned_question_ids"]

    scores = dict.fromkeys(
        ("total_marks", "obtained_marks", "correct_answers", "incorrect_answers",
         "unanswered_questions", "words_per_minute", "accuracy")
    )
    if attempt["round"] == "typing":
        passage_id = ids[0]
        scores.update(
            score_typing(TYPING_PASSAGES[passage_id], answers.get(passage_id, ""), time_taken, attempt["duration"])
        )
        percentage = scores["accuracy"]
        passed = scores["words_per_minute"] >= rules["min_wpm"] and scores["accuracy"] >= rules["min_accuracy"]
    else:
        docs = await db.question_banks.find({"question_id": {"$in": ids}}).to_list(length=None)
        key = {q["question_id"]: q["correct_answer"] for q in docs}
        correct = sum(1 for qid in ids if qid in answers and answers[qid] == key.get(qid))
        unanswered = sum(1 for qid in ids if qid not in answers)
        scores.update(
            total_marks=len(ids),
            obtained_marks=correct,
            correct_answers=correct,
            incorrect_answers=len(ids) - correct - unanswered,
            unanswered_questions=unanswered,
        )
        percentage = round(correct / len(ids) * 100, 2) if ids else 0.0
        passed = correct >= rules["pass_marks"]

    result = {
        "result_id": new_id("RES"),
        "candidate_id": attempt["candidate_id"],
        "attempt_id": attempt["attempt_id"],
        "job_role": attempt["job_role"],
        "round": attempt["round"],
        **scores,
        "percentage": percentage,
        "time_taken_seconds": time_taken,
        "submission_status": attempt["submission_status"],
        "violation_count": attempt.get("violation_count", 0),
        "final_status": _final_status(attempt, passed),
        "evaluation_date": utcnow(),
    }

    await db.assessment_results.insert_one(result)
    return result
