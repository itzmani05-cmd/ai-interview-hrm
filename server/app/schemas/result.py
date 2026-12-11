from pydantic import BaseModel


class ResultOut(BaseModel):
    candidate_name: str
    candidate_id: str
    job_role: str
    total_questions: int
    correct_answers: int
    incorrect_answers: int
    unanswered_questions: int
    obtained_marks: int
    total_marks: int
    percentage: float
    time_taken_seconds: int
    submission_status: str
    violation_count: int
    final_status: str
    evaluation_date: str
