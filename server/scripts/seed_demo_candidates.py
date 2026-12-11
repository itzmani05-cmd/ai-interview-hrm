"""Sample recruitment data (candidates, screening, assessments, resumes) for demos.

Every row uses a `DEMO-` id and every resume file a `demo-` name, so re-running
replaces them and `--remove` deletes them. It refuses to run against a remote
database unless you pass --allow-remote.

    # local demo database (job roles and question banks are created first)
    $env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:5432/bigwigs_demo'
    .\\venv\\Scripts\\python.exe -m scripts.seed_demo_candidates
"""

import argparse
import asyncio
import os
import random
from datetime import timedelta
from urllib.parse import urlsplit

from app.config import get_settings
from app.database import close_client, create_indexes, get_db, _get_pool
from app.security import utcnow
from app.seed import seed_job_roles, seed_question_banks

settings = get_settings()

DATA_ENTRY = "Data Entry Agent"
ANNOTATION = "Annotation Operator"
SUPPORT = "Customer Support Executive"

# name, job, screening score (None = not screened), status, assessment outcome, days ago
PEOPLE = [
    ("Aarav Mehta", DATA_ENTRY, 86, "SHORTLISTED", ("PASSED", 37), 2),
    ("Priya Nair", ANNOTATION, 78, "SHORTLISTED", ("PASSED", 34), 3),
    ("Rohan Das", DATA_ENTRY, 41, "NOT_SHORTLISTED", None, 3),
    ("Sneha Iyer", ANNOTATION, 69, "SHORTLISTED", ("FAILED", 26), 5),
    ("Karthik Raman", DATA_ENTRY, 72, "SHORTLISTED", ("DISQUALIFIED", 18), 6),
    ("Divya Menon", ANNOTATION, 81, "SHORTLISTED", None, 1),
    ("Imran Khan", DATA_ENTRY, 38, "NOT_SHORTLISTED", None, 7),
    ("Lakshmi Subramanian", DATA_ENTRY, None, "PROCESSING_FAILED", None, 4),
    ("Vikram Rao", ANNOTATION, 90, "SHORTLISTED", ("PASSED", 39), 9),
    ("Ananya Roy", DATA_ENTRY, 55, "NOT_SHORTLISTED", None, 10),
    ("Suresh Kumar", ANNOTATION, 64, "SHORTLISTED", ("INCOMPLETE", 12), 11),
    ("Meera Pillai", DATA_ENTRY, 77, "SHORTLISTED", ("PASSED", 35), 13),
    ("Arjun Nambiar", SUPPORT, 71, "SHORTLISTED", None, 0),
    ("Fatima Sheikh", SUPPORT, None, "PENDING_SCREENING", None, 0),
    ("Rahul Verma", ANNOTATION, 47, "NOT_SHORTLISTED", None, 15),
    ("Deepa Krishnan", DATA_ENTRY, 83, "SHORTLISTED", ("FAILED", 30), 18),
    ("Naveen Prakash", SUPPORT, 58, "NOT_SHORTLISTED", None, 8),
    ("Tanvi Joshi", ANNOTATION, 74, "SHORTLISTED", ("PASSED", 33), 21),
]

SKILLS = {
    DATA_ENTRY: ["Data Entry", "MS Excel", "MS Word", "Typing Skills", "Data Validation", "Attention to Detail"],
    ANNOTATION: ["Image Annotation", "Data Labeling", "Bounding Boxes", "Object Detection", "Attention to Detail"],
    SUPPORT: ["Communication", "CRM", "Customer Handling", "Email Support", "Problem Solving"],
}

SUPPORT_ROLE = {
    "role_id": "customer-support-executive",
    "role_name": SUPPORT,
    "description": "Handles customer queries over phone and email and resolves them within the agreed turnaround.",
    "required_keywords": ["Customer Support", "CRM", "Communication", "Email Support"],
    "required_skills": SKILLS[SUPPORT],
    "qualification_requirements": "Any graduate. 0-2 years of customer support experience preferred.",
    "assessment_topics": ["English communication", "Customer handling", "Basic computer knowledge"],
    "screening_threshold": 60,
    "active": True,
}


def make_pdf(path: str, name: str, job: str, phone: str, email: str) -> None:
    import fitz  # PyMuPDF, already a dependency

    doc = fitz.open()
    page = doc.new_page()
    y = 72
    for text, size in [
        (name, 20),
        (f"{email}  |  {phone}", 10),
        ("", 10),
        (f"Applying for: {job}", 12),
        ("", 10),
        ("SUMMARY", 11),
        ("Detail-oriented candidate with hands-on experience in accurate, high-volume work.", 10),
        ("", 10),
        ("SKILLS", 11),
        (", ".join(SKILLS[job]), 10),
        ("", 10),
        ("EDUCATION", 11),
        ("B.Com, University of Madras", 10),
        ("", 10),
        ("(Sample resume generated for demonstration purposes.)", 8),
    ]:
        if text:
            page.insert_text((72, y), text, fontsize=size)
        y += size + 8
    doc.save(path)
    doc.close()


async def purge(pool) -> None:
    for table in ["violations", "candidate_answers", "assessment_results", "assessment_attempts", "email_logs", "screening_results", "candidates"]:
        col = "attempt_id" if table == "candidate_answers" else "candidate_id"
        await pool.execute(f"DELETE FROM screening.\"{table}\" WHERE \"{col}\" LIKE 'DEMO-%'")
    root = os.path.abspath(settings.resume_storage_path)
    if os.path.isdir(root):
        for f in os.listdir(root):
            if f.startswith("demo-"):
                os.remove(os.path.join(root, f))


async def main(remove: bool, allow_remote: bool) -> None:
    host = urlsplit(settings.database_url).hostname or ""
    if host not in ("localhost", "127.0.0.1", "::1") and not allow_remote:
        raise SystemExit(f"Refusing to write sample data to remote database '{host}'. Pass --allow-remote if you really mean it.")

    await create_indexes()
    db = get_db()
    pool = await _get_pool()
    await purge(pool)
    if remove:
        print("Removed sample recruitment data.")
        return

    await seed_job_roles(db)
    await seed_question_banks(db)
    if not await db.job_roles.find_one({"role_id": SUPPORT_ROLE["role_id"]}):
        await db.job_roles.insert_one(SUPPORT_ROLE)

    random.seed(7)
    now = utcnow()
    os.makedirs(settings.resume_storage_path, exist_ok=True)
    thresholds = {DATA_ENTRY: 60, ANNOTATION: 60, SUPPORT: 60}

    for n, (name, job, score, status, assessment, days) in enumerate(PEOPLE, start=1):
        cid = f"DEMO-{n:03d}"
        email = name.lower().replace(" ", ".") + "@example.com"
        phone = f"98{random.randint(10000000, 99999999)}"
        applied = now - timedelta(days=days, hours=random.randint(0, 8))
        stored = os.path.join(settings.resume_storage_path, f"demo-{cid.lower()}.pdf")
        make_pdf(stored, name, job, phone, email)

        await db.candidates.insert_one({
            "candidate_id": cid, "full_name": name, "job_role": job, "email": email,
            "dob": applied.replace(year=applied.year - random.randint(21, 33)).date(),
            "phone": phone, "resume_path": stored, "resume_filename": f"{name.split()[0]}_Resume.pdf",
            "application_date": applied, "application_status": status,
            "authentication_status": "VERIFIED" if assessment else "NOT_VERIFIED",
        })

        pool_skills = SKILLS[job]
        if score is not None:
            keep = max(1, round(len(pool_skills) * score / 100))
            matched, missing = pool_skills[:keep], pool_skills[keep:]
            skills = min(100, score + random.randint(-6, 6))
            await db.screening_results.insert_one({
                "screening_id": f"DEMO-S{n:03d}", "candidate_id": cid, "job_role": job,
                "screening_date": applied + timedelta(minutes=2), "overall_score": float(score),
                "skills_score": float(skills), "qualification_score": float(min(100, score + random.randint(-8, 10))),
                "experience_score": float(max(0, score - random.randint(0, 15))),
                "matched_skills": matched, "missing_skills": missing,
                "screening_explanation": (
                    f"Resume shows {len(matched)} of {len(pool_skills)} required skills for {job}."
                    + (" Meets the shortlisting threshold." if status == "SHORTLISTED" else " Below the shortlisting threshold.")
                ),
                "recommendation": "SHORTLISTED" if status == "SHORTLISTED" else "NOT_SHORTLISTED",
                "threshold_used": thresholds[job],
            })
            await db.email_logs.insert_one({
                "email_id": f"DEMO-E{n:03d}", "candidate_id": cid,
                "email_type": "SHORTLISTED" if status == "SHORTLISTED" else "NOT_SHORTLISTED",
                "recipient": email, "delivery_status": "SENT",
                "sent_at": applied + timedelta(minutes=3), "error_details": None,
            })
        elif status == "PROCESSING_FAILED":
            await db.screening_results.insert_one({
                "screening_id": f"DEMO-S{n:03d}", "candidate_id": cid, "job_role": job,
                "screening_date": applied + timedelta(minutes=2), "overall_score": None,
                "matched_skills": [], "missing_skills": [],
                "screening_explanation": "AI screening service unavailable: request timed out.",
                "recommendation": "PROCESSING_FAILED", "threshold_used": thresholds[job],
            })

        if assessment:
            outcome, marks = assessment
            start = applied + timedelta(hours=random.randint(5, 30))
            attempt = f"DEMO-A{n:03d}"
            violations = 3 if outcome == "DISQUALIFIED" else (1 if outcome == "INCOMPLETE" else 0)
            attempt_status = {"DISQUALIFIED": "DISQUALIFIED", "INCOMPLETE": "INCOMPLETE"}.get(outcome, "COMPLETED")
            seconds = random.randint(1500, 2600) if outcome in ("PASSED", "FAILED") else random.randint(300, 900)
            await db.assessment_attempts.insert_one({
                "attempt_id": attempt, "candidate_id": cid, "job_role": job, "assigned_question_ids": [],
                "start_time": start, "end_time": start + timedelta(seconds=seconds), "duration": 2700,
                "attempt_status": attempt_status, "violation_count": violations,
                "submission_status": "SUBMITTED" if attempt_status == "COMPLETED" else "AUTO_SUBMITTED",
            })
            wrong = random.randint(0, 40 - marks) if outcome in ("PASSED", "FAILED") else 0
            await db.assessment_results.insert_one({
                "result_id": f"DEMO-R{n:03d}", "candidate_id": cid, "attempt_id": attempt, "job_role": job,
                "total_marks": 40, "obtained_marks": marks, "percentage": round(marks / 40 * 100, 2),
                "correct_answers": marks, "incorrect_answers": wrong,
                "unanswered_questions": 40 - marks - wrong, "time_taken_seconds": seconds,
                "submission_status": "SUBMITTED" if attempt_status == "COMPLETED" else "AUTO_SUBMITTED",
                "violation_count": violations, "final_status": outcome,
                "evaluation_date": start + timedelta(seconds=seconds, minutes=1),
            })
            for v in range(1, violations + 1):
                await db.violations.insert_one({
                    "violation_id": f"DEMO-V{n:03d}{v}", "candidate_id": cid, "attempt_id": attempt,
                    "violation_type": random.choice(["TAB_SWITCH", "WINDOW_BLUR", "FULLSCREEN_EXIT"]),
                    "violation_number": v, "violation_timestamp": start + timedelta(minutes=v * 4),
                    "action_taken": "DISQUALIFIED" if v == 3 else "WARNING",
                })

    print(f"Added {len(PEOPLE)} sample candidates with resumes to {urlsplit(settings.database_url).path.lstrip('/')}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--remove", action="store_true", help="delete the sample data and stop")
    parser.add_argument("--allow-remote", action="store_true")
    args = parser.parse_args()

    async def run() -> None:
        try:
            await main(args.remove, args.allow_remote)
        finally:
            await close_client()

    asyncio.run(run())
