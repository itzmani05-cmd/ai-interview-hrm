from datetime import date

from pydantic import BaseModel, EmailStr, Field, field_validator


class JobRoundOut(BaseModel):
    label: str
    summary: str


class JobRoleOut(BaseModel):
    role_id: str
    role_name: str
    description: str
    required_skills: list[str]
    qualification_requirements: str
    rounds: list[JobRoundOut]


class ApplicationCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    job_role: str
    email: EmailStr
    dob: date
    phone: str = Field(min_length=7, max_length=20)

    @field_validator("dob")
    @classmethod
    def dob_not_future(cls, v: date) -> date:
        if v >= date.today():
            raise ValueError("Date of birth must be in the past.")
        today = date.today()
        age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
        if age < 18:
            raise ValueError("Applicants must be at least 18 years old.")
        return v

    @field_validator("phone")
    @classmethod
    def phone_basic_format(cls, v: str) -> str:
        cleaned = v.replace(" ", "").replace("-", "")
        if not cleaned.replace("+", "").isdigit():
            raise ValueError("Phone number must contain only digits, spaces, '-' or a leading '+'.")
        return v

    @field_validator("full_name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Full name cannot be blank.")
        return v.strip()


class ApplicationConfirmation(BaseModel):
    application_id: str
    candidate_name: str
    job_role: str
    submitted_at: str
    screening_enabled: bool = True
