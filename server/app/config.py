from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Supabase Postgres (same instance as the HRM; tables live in the
    # `screening` schema). Use the pooled connection string.
    database_url: str = "postgresql://postgres@127.0.0.1:5432/postgres"
    database_pool_size: int = 5

    # Gemini
    gemini_api_key: str = ""

    # Resend
    resend_api_key: str = ""
    email_from: str = "BIGWIGS WORKOS <recruitment@bigwigs.example.com>"

    # Auth
    jwt_secret: str = "insecure-dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    candidate_session_expiry_minutes: int = 90

    # Shared secret the HRM sends to fetch resumes. Empty disables the endpoint.
    internal_api_key: str = ""

    # Resume storage
    resume_storage_path: str = "./storage/resumes"
    max_resume_size_mb: int = 5

    # Keys the Aadhaar hash. Never change it, or returning candidates stop being recognised.
    aadhaar_hash_secret: str = ""
    retake_wait_months: int = 6

    # Screening
    screening_threshold: int = 60

    # Assessment
    assessment_duration_minutes: int = 45
    assessment_total_questions: int = 40
    assessment_pass_marks: int = 33
    max_violations: int = 2

    # App
    frontend_url: str = "http://localhost:5173"
    cors_origins: str = "http://localhost:5173"
    environment: str = "development"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def resend_configured(self) -> bool:
        return bool(self.resend_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
