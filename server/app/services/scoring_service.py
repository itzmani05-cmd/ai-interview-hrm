"""Objective scoring engine for Round 2 (Online Assessment).

Marks are calculated strictly from the backend answer key — never from any
AI judgement — per the one-mark-per-question rule. Question count and pass mark are set per job
(defaults: 40 questions, 33 to pass).
"""

import logging

from app.config import get_settings
from app.database import get_db
from app.security import new_id, utcnow
from app.services.job_rules import get_assessment_rules

logger = logging.getLogger(__name__)
settings = get_settings()


def _final_status(attempt: dict, obtained_marks: int, pass_marks: int | None = None) -> str:
    if attempt["attempt_status"] == "DISQUALIFIED":
        return "DISQUALIFIED"
    if attempt["attempt_status"] == "INCOMPLETE":
        return "INCOMPLETE"
    needed = settings.assessment_pass_marks if pass_marks is None else pass_marks
    return "PASSED" if obtained_marks >= needed else "FAILED"


async def evaluate_attempt(attempt: dict) -> dict:
    db = get_db()

    question_docs = await db.question_banks.find(
        {"question_id": {"$in": attempt["assigned_question_ids"]}}
    ).to_list(length=None)
    answer_key = {q["question_id"]: q["correct_answer"] for q in question_docs}

    answers_cursor = db.candidate_answers.find({"attempt_id": attempt["attempt_id"]})
    submitted_answers = {a["question_id"]: a["selected_answer"] async for a in answers_cursor}

    total_questions = len(attempt["assigned_question_ids"])
    correct = 0
    incorrect = 0
    unanswered = 0

    for qid in attempt["assigned_question_ids"]:
        if qid not in submitted_answers:
            unanswered += 1
            continue
        if submitted_answers[qid] == answer_key.get(qid):
            correct += 1
        else:
            incorrect += 1

    obtained_marks = correct
    percentage = round((obtained_marks / total_questions) * 100, 2) if total_questions else 0.0
    rules = await get_assessment_rules(attempt["job_role"])
    final_status = _final_status(attempt, obtained_marks, rules["pass_marks"])

    end_time = attempt.get("end_time") or utcnow()
    start_time = attempt["start_time"]
    time_taken_seconds = int((end_time - start_time).total_seconds())

    result = {
        "result_id": new_id("RES"),
        "candidate_id": attempt["candidate_id"],
        "attempt_id": attempt["attempt_id"],
        "job_role": attempt["job_role"],
        "total_marks": total_questions,
        "obtained_marks": obtained_marks,
        "percentage": percentage,
        "correct_answers": correct,
        "incorrect_answers": incorrect,
        "unanswered_questions": unanswered,
        "time_taken_seconds": time_taken_seconds,
        "submission_status": attempt["submission_status"],
        "violation_count": attempt.get("violation_count", 0),
        "final_status": final_status,
        "evaluation_date": utcnow(),
    }

    await db.assessment_results.insert_one(result)
    return result
