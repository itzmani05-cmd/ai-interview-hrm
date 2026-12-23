# BIGWIGS WORKOS — AI Recruitment & Online Assessment Platform

Candidate-facing recruitment platform for BIGWIGS TECHNOLOGIES PRIVATE LIMITED.
No HR login, HR dashboard, admin panel, or job-management UI exists by design —
job roles and question banks are predefined in `backend/app/data/` and seeded
into Supabase Postgres on startup.

## Architecture

```
backend/   FastAPI + Supabase Postgres (asyncpg) + Google Gemini + Resend
frontend/  React + TypeScript + Vite + Tailwind CSS v4 + Framer Motion
```

## Workflow implemented

1. Candidate applies (`/apply`) with a resume; AI screening marks them
   `SHORTLISTED` / `NOT_SHORTLISTED` / `PROCESSING_FAILED` and emails them.
2. Shortlisted candidates log in (`/login`) with email + DOB and take three
   rounds in order, passing each to reach the next:
   - **Basic English** (multiple choice, default 20 questions, 20 min, pass 12)
   - **Aptitude** (multiple choice, default 20 questions, 25 min, pass 12)
   - **Typewriting** (copy a passage, default 5 min, 30 net WPM, 90% accuracy)
3. All rounds are server-timed and proctored (1 warning, then termination).
   One attempt per round; scoring is done on the server.
4. The result is emailed when a candidate fails a round or passes all three.

HR, Admin and Super Admin edit jobs and each job's round rules on the HRM's
Recruitment page. Question banks and typing passages live in
`server/app/data/`. The job seed only creates missing jobs, so HR's edits are
kept across restarts.

## Running locally

### Backend

```bash
cd backend
python -m venv venv
./venv/Scripts/activate        # Windows
pip install -r requirements.txt
cp .env.example .env           # then fill in DATABASE_URL, GEMINI_API_KEY, RESEND_API_KEY, JWT_SECRET
uvicorn app.main:app --reload --port 8000
```

Job roles and question banks are seeded automatically on startup (idempotent).
API docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
cp .env.example .env           # VITE_API_BASE_URL=http://localhost:8000
npm run dev
```

App: http://localhost:5173

## What you must supply

- **`DATABASE_URL`** — the HRM's Supabase Postgres connection string (the
  pooled one, same value as `server/.env` in the HRM). On startup the app
  creates its own `screening` schema (candidates, job_roles, question_banks,
  assessment_*, violations, email_logs, screening_results), separate from the
  HRM's `public` schema so Prisma migrations never touch it. To create it by
  hand instead (e.g. in the Supabase SQL editor): `python -m app.database`
  prints the DDL.
- **`GEMINI_API_KEY`** — without it, Round 1 screening returns a clear
  `PROCESSING_FAILED` / configuration error rather than fake results.
- **`RESEND_API_KEY`** — without it, emails are logged as `FAILED` in
  `email_logs` (visible in the DB) rather than silently dropped or faked.

## Notable decisions / honest limitations

- **No `/api/email/send` endpoint.** The spec listed it as a proposed route,
  but there is no HR/admin caller for it in a candidate-only system, and
  exposing a free-form "send email" endpoint to candidates would be a spam/
  abuse vector. All emails are triggered internally by the screening and
  assessment services.
- **Proctoring is browser-level, not OS-level.** `useViolationMonitor`
  (frontend) uses the Fullscreen, Page Visibility and focus/blur APIs. This
  **cannot** reliably detect Alt+Tab to a non-browser app, a second monitor,
  or OS-level split screen — no web app can. This is documented in code
  rather than overstated. A stronger guarantee would require a separate
  managed-device Electron kiosk build, out of scope here.
- **Auth model:** email + DOB alone identify and verify the candidate — no
  OTP step, since this is an internal company system, not a public one. A
  successful match issues a session token (`JWT`, 90 min expiry). DOB is
  never returned by any API response. Failed logins return one generic
  message regardless of which
  check failed, so the API never reveals whether an email exists.
- **Scoring is 100% backend/deterministic** — Gemini never grades Round 2;
  answer keys never leave the backend (`QuestionOut` schema has no
  `correct_answer` field).
- Question banks: 47 (Data Annotation) / 48 (Medical Billing) questions,
  balanced easy/medium/hard, so 40-question attempts have real rotation
  headroom; selection also avoids a candidate's previously-assigned question
  IDs where possible.

## Tests

```bash
cd backend
./venv/Scripts/python.exe -m pytest tests/ -v
```

15 tests covering: question bank integrity (option/answer validity), objective
scoring status rules (pass/fail/disqualified/incomplete), and application
form validation (DOB, email, phone).
