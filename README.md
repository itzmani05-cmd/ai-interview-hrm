# BIGWIGS WORKOS — AI Recruitment & Online Assessment Platform

Candidate-facing recruitment platform for BIGWIGS TECHNOLOGIES PRIVATE LIMITED.
It has no HR login or admin screens of its own: HR manages it from the HRM's
Recruitment page, which reads this service's data from the shared database.

## Architecture

```
server/   FastAPI + Supabase Postgres (asyncpg) + Google Gemini + Resend
client/   React + TypeScript + Vite + Tailwind CSS v4 + Framer Motion
```

## Workflow

1. A candidate applies (`/apply`) with their details, Aadhaar number and a
   resume. AI screening marks them `SHORTLISTED` / `NOT_SHORTLISTED` /
   `PROCESSING_FAILED` and emails them. A job can have screening switched off,
   in which case every applicant is shortlisted.
2. Shortlisted candidates log in (`/login`) with email + DOB and take four
   rounds in order, passing each to reach the next:
   - **Basic English** (multiple choice, default 20 questions, 20 min, pass 12)
   - **Aptitude** (multiple choice, default 20 questions, 25 min, pass 12)
   - **Computer Knowledge** (multiple choice, default 20 questions, 15 min, pass 12)
   - **Typewriting** (copy a passage, default 5 min, 30 net WPM, 90% accuracy)
3. All rounds are server-timed and proctored (1 warning, then termination).
   One attempt per round; scoring is done on the server.
4. The result is emailed when a candidate fails a round or passes all of them.

A person who has taken an assessment must wait 6 months
(`RETAKE_WAIT_MONTHS`) before attending again. They are matched on Aadhaar
number or email.

## Managing jobs

HR, Admin and Super Admin add and edit jobs on the HRM's Recruitment page,
including whether resume screening is on, which rounds a job uses and each
round's rules. Two starter jobs are seeded from
`server/app/data/job_roles_seed.py`. The seed only creates missing jobs, so
HR's edits are kept across restarts.

## Running locally

### Server

```bash
cd server
python -m venv venv
./venv/Scripts/activate        # Windows
pip install -r requirements.txt
cp .env.example .env           # then fill it in, see "What you must supply"
uvicorn app.main:app --reload --port 8010
```

Job roles and question banks are seeded automatically on startup (idempotent),
and new database columns are added then too, so restart the server after
pulling changes. API docs: http://localhost:8010/docs

### Client

```bash
cd client
npm install
cp .env.example .env           # set VITE_API_BASE_URL=http://localhost:8010
npm run dev
```

App: http://localhost:5173. If Vite picks another port, add that address to
`CORS_ORIGINS` in `server/.env`.

## What you must supply

- **`DATABASE_URL`** — the HRM's Supabase Postgres connection string (the
  pooled one, same value as `server/.env` in the HRM). On startup the app
  creates its own `screening` schema (candidates, job_roles, question_banks,
  assessment_*, violations, email_logs, screening_results), separate from the
  HRM's `public` schema so Prisma migrations never touch it. To create it by
  hand instead (e.g. in the Supabase SQL editor): `python -m app.database`
  prints the DDL.
- **`GEMINI_API_KEY`** — without it, resume screening returns a clear
  `PROCESSING_FAILED` / configuration error rather than fake results.
- **`RESEND_API_KEY`** — without it, emails are logged as `FAILED` in
  `email_logs` (visible in the DB) rather than silently dropped or faked.
- **`JWT_SECRET`** — a long random value that signs candidate sessions.
- **`AADHAAR_HASH_SECRET`** — a long random value. Applications fail without
  it. Never change it, or returning candidates stop being recognised. Only the
  hash and the last four digits of an Aadhaar number are stored.
- **`INTERNAL_API_KEY`** — lets the HRM download resumes. In the HRM's
  `server/.env`, set `SCREENING_INTERNAL_KEY` to the same value and
  `SCREENING_API_URL=http://localhost:8010`.

## Notable decisions / honest limitations

- **No `/api/email/send` endpoint.** The spec listed it as a proposed route,
  but there is no HR/admin caller for it in a candidate-only system, and
  exposing a free-form "send email" endpoint to candidates would be a spam/
  abuse vector. All emails are triggered internally by the screening and
  assessment services.
- **Proctoring is browser-level, not OS-level.** `useViolationMonitor`
  (client) uses the Fullscreen, Page Visibility and focus/blur APIs. This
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
- **Scoring is backend-only and deterministic.** Gemini screens resumes but
  never grades an assessment, and answer keys never leave the server.
- **Question banks** are shared by all jobs: 200 Basic English, 200 Aptitude and
  100 Computer Knowledge questions, in `server/app/data/`, along with the
  typing passages.
- **Resumes are stored on the server's disk** (`RESUME_STORAGE_PATH`), so a
  deployment needs persistent storage for them.

## Tests

```bash
cd server
./venv/Scripts/python.exe -m pytest tests/ -v
```

The database tests are skipped unless `TEST_DATABASE_URL` is set.
