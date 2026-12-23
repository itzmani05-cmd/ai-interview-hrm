from pydantic import BaseModel


class RoundResultOut(BaseModel):
    round: str
    label: str
    status: str
    obtained_marks: int | None = None
    total_marks: int | None = None
    words_per_minute: float | None = None
    accuracy: float | None = None


class ResultOut(BaseModel):
    candidate_name: str
    candidate_id: str
    job_role: str
    overall_status: str
    next_round_label: str | None = None
    rounds: list[RoundResultOut]
