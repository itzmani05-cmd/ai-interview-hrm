import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import get_settings
from app.database import close_client, create_indexes, get_db
from app.rate_limit import limiter
from app.routers import applications, assessment, auth, internal, jobs, results, screening
from app.seed import seed_job_roles, seed_question_banks

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_indexes()
    db = get_db()
    await seed_job_roles(db)
    await seed_question_banks(db)
    if not settings.gemini_configured:
        logger.warning("GEMINI_API_KEY is not set — AI resume screening will fail with a clear error.")
    if not settings.resend_configured:
        logger.warning("RESEND_API_KEY is not set — candidate emails will be logged as FAILED, not sent.")
    yield
    await close_client()


app = FastAPI(
    title="BIGWIGS WORKOS - AI Recruitment & Assessment API",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Something went wrong on our end. Please try again shortly."},
    )


app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(screening.router)
app.include_router(auth.router)
app.include_router(assessment.router)
app.include_router(results.router)
app.include_router(internal.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "environment": settings.environment}
