from pydantic import BaseModel


class InstructionsOut(BaseModel):
    candidate_name: str
    job_role: str
    total_questions: int
    duration_minutes: int
    total_marks: int
    passing_marks: int
    already_attempted: bool
    attempt_status: str | None = None


class QuestionOut(BaseModel):
    """Candidate-facing question — NEVER includes the correct answer."""

    question_id: str
    question_number: int
    question: str
    options: list[str]


class StartAssessmentOut(BaseModel):
    attempt_id: str
    server_start_time: str
    duration_seconds: int
    questions: list[QuestionOut]


class AssessmentStatusOut(BaseModel):
    attempt_id: str
    attempt_status: str
    server_time: str
    end_time: str
    seconds_remaining: int
    violation_count: int
    answered_question_ids: list[str]


class SaveAnswerIn(BaseModel):
    attempt_id: str
    question_id: str
    selected_answer: str


class ViolationIn(BaseModel):
    attempt_id: str
    violation_type: str


class ViolationOut(BaseModel):
    violation_number: int
    action_taken: str
    attempt_status: str
    message: str


class SubmitAssessmentIn(BaseModel):
    attempt_id: str
