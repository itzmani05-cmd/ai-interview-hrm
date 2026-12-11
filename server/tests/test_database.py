"""Integration tests for the Postgres data layer.

Skipped unless TEST_DATABASE_URL points at a disposable database — never point
it at the live Supabase project; the tests create and wipe the `screening`
schema's tables.
"""

import os
from datetime import datetime, timezone

import pytest
import pytest_asyncio

TEST_URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.skipif(not TEST_URL, reason="TEST_DATABASE_URL not set"),
    pytest.mark.asyncio(loop_scope="module"),
]


@pytest_asyncio.fixture(scope="module", loop_scope="module", autouse=True)
async def db():
    from app import database

    database.settings.database_url = TEST_URL
    await database.close_client()
    await database.create_indexes()
    await database.create_indexes()  # idempotent
    db = database.get_db()
    for name in database.TABLES:
        await getattr(db, name).delete_many({})
    yield db
    await database.close_client()


def _candidate(**over):
    doc = {
        "candidate_id": "APP-1",
        "full_name": "A B",
        "job_role": "Data Entry Agent",
        "email": "a@b.com",
        "dob": datetime(2000, 1, 2),  # app passes a datetime; column is DATE
        "phone": "9999999999",
        "resume_path": "/x",
        "resume_filename": "x.pdf",
        "application_date": datetime.now(timezone.utc),
        "application_status": "PENDING_SCREENING",
        "authentication_status": "NOT_VERIFIED",
    }
    doc.update(over)
    return doc


async def test_roundtrip_and_types(db):
    await db.candidates.insert_one(_candidate())
    c = await db.candidates.find_one({"candidate_id": "APP-1"})
    assert str(c["dob"]) == "2000-01-02" and not hasattr(c["dob"], "date")
    assert c["application_date"].tzinfo is not None  # tz-aware, like tz_aware=True
    assert "id" not in c
    assert await db.candidates.find_one({"candidate_id": "nope"}) is None


async def test_unique_and_unknown_column(db):
    import asyncpg

    with pytest.raises(asyncpg.UniqueViolationError):
        await db.candidates.insert_one(_candidate(candidate_id="APP-2"))  # same email+role
    with pytest.raises(ValueError):
        await db.candidates.insert_one(_candidate(candidate_id="APP-3", bogus=1))
    with pytest.raises(ValueError):
        await db.candidates.find_one({"email; drop table x": 1})


async def test_update_in_projection_and_json(db):
    await db.candidates.update_one({"candidate_id": "APP-1"}, {"$set": {"application_status": "SHORTLISTED"}})
    assert (await db.candidates.find_one({"candidate_id": "APP-1"}))["application_status"] == "SHORTLISTED"

    qs = [
        {"question_id": f"Q{i}", "job_role": "R", "question": "?", "options": ["a", "b"],
         "correct_answer": "a", "difficulty": "easy", "topic": "t", "active": True}
        for i in range(4)
    ]
    await db.question_banks.insert_many(qs)
    got = await db.question_banks.find({"question_id": {"$in": ["Q1", "Q3"]}}).to_list(length=None)
    assert [q["question_id"] for q in got] == ["Q1", "Q3"] and got[0]["options"] == ["a", "b"]
    assert await db.question_banks.count_documents({"job_role": "R"}) == 4
    ids = [q["question_id"] async for q in db.question_banks.find({"active": True}, {"question_id": 1})]
    assert ids == ["Q0", "Q1", "Q2", "Q3"]
    assert set((await db.question_banks.find_one({}, {"question_id": 1}))) == {"question_id"}


async def test_upsert(db):
    key = {"attempt_id": "ATT-1", "question_id": "Q0"}
    now = datetime.now(timezone.utc)
    for ans in ("a", "b"):
        await db.candidate_answers.update_one(
            key, {"$set": {"answer_id": "ANS", "selected_answer": ans, "answered_at": now, **key}}, upsert=True
        )
    rows = await db.candidate_answers.find({"attempt_id": "ATT-1"}).to_list(length=None)
    assert len(rows) == 1 and rows[0]["selected_answer"] == "b"

    role = {"role_id": "r1", "role_name": "R", "required_skills": ["x"], "screening_threshold": 60, "active": True}
    await db.job_roles.update_one({"role_id": "r1"}, {"$set": role}, upsert=True)
    await db.job_roles.update_one({"role_id": "r1"}, {"$set": role}, upsert=True)
    assert await db.job_roles.count_documents({}) == 1


async def test_delete_many_and_null_filter(db):
    await db.question_banks.delete_many({"job_role": "R"})
    assert await db.question_banks.count_documents({"job_role": "R"}) == 0
    await db.email_logs.insert_one({"email_id": "E", "candidate_id": "c", "email_type": "T",
                                    "recipient": "r", "delivery_status": "FAILED",
                                    "sent_at": datetime.now(timezone.utc), "error_details": None})
    assert await db.email_logs.find_one({"error_details": None}) is not None
