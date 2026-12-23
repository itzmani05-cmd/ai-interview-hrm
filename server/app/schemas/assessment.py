from pydantic import BaseModel, Field


class RoundStatusOut(BaseModel):
    round: str
    label: str
    status: str


class InstructionsOut(BaseModel):
    candidate_name: str
    job_role: str
    overall_status: str
    rounds: list[RoundStatusOut]
    # The round to take now; all None once the process has finished.
    round: str | None = None
    round_label: str | None = None
    total_questions: int | None = None
    duration_minutes: int | None = None
    passing_marks: int | None = None
    min_wpm: int | None = None
    min_accuracy: int | None = None
    in_progress: bool = False


class QuestionOut(BaseModel):
    """Candidate-facing question — NEVER includes the correct answer."""

    question_id: str
    question_number: int
    question: str
    options: list[str]


class StartAssessmentOut(BaseModel):
    attempt_id: str
    round: str
    round_label: str
    end_time: str
    violation_count: int
    questions: list[QuestionOut]
    # Typewriting round only: the text to copy and the id its typed text is saved under.
    passage: str | None = None
    passage_id: str | None = None
    saved_answers: dict[str, str] = {}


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
    selected_answer: str = Field(max_length=6000)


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
    typed_text: str | None = Field(default=None, max_length=6000)
