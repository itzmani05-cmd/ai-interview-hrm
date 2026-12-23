"""PostgreSQL (Supabase) data layer for the interview-screening service.

This service shares the HRM's Supabase Postgres instance but keeps its tables
in a dedicated `screening` schema, so the HRM's Prisma migrations (which manage
`public`) never see or alter them, and Supabase's auto-generated REST API
(which only exposes `public` by default) does not publish candidate data.

The data-access surface deliberately mirrors the handful of document-style
calls the app already used (find_one / find / insert_one / update_one /
delete_many / count_documents) so routers and services stay unchanged. Every
collection has a fixed, typed column list: unknown fields are rejected rather
than silently dropped, and identifiers are only ever taken from that list —
all values are bound parameters.
"""

import asyncio
import json
import logging
from datetime import date, datetime
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import asyncpg

from app.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

SCHEMA = "screening"

# column type -> SQL type
_SQL_TYPES = {
    "text": "text",
    "bool": "boolean",
    "int": "integer",
    "float": "double precision",
    "ts": "timestamptz",
    "date": "date",
    "json": "jsonb",
}

# collection -> ordered {column: type}. `id` (bigserial PK) is added implicitly
# and never returned to callers.
TABLES: dict[str, dict[str, str]] = {
    "candidates": {
        "candidate_id": "text",
        "full_name": "text",
        "job_role": "text",
        "email": "text",
        "dob": "date",
        "phone": "text",
        "aadhaar_hash": "text",
        "aadhaar_last4": "text",
        "resume_path": "text",
        "resume_filename": "text",
        "application_date": "ts",
        "application_status": "text",
        "authentication_status": "text",
    },
    "job_roles": {
        "role_id": "text",
        "role_name": "text",
        "description": "text",
        "required_keywords": "json",
        "required_skills": "json",
        "qualification_requirements": "text",
        "assessment_topics": "json",
        "screening_threshold": "int",
        "active": "bool",
        # Per-job assessment rules; NULL means "use the service-wide default".
        "assessment_questions": "int",
        "assessment_duration_minutes": "int",
        "pass_marks": "int",
        # Per-job rules for each round; NULL means "use DEFAULT_ROUNDS".
        "rounds": "json",
        # False skips resume screening for the job; NULL means on.
        "screening_enabled": "bool",
    },
    "screening_results": {
        "screening_id": "text",
        "candidate_id": "text",
        "job_role": "text",
        "screening_date": "ts",
        "overall_score": "float",
        "skills_score": "float",
        "qualification_score": "float",
        "experience_score": "float",
        "matched_skills": "json",
        "missing_skills": "json",
        "screening_explanation": "text",
        "recommendation": "text",
        "threshold_used": "int",
    },
    "email_logs": {
        "email_id": "text",
        "candidate_id": "text",
        "email_type": "text",
        "recipient": "text",
        "delivery_status": "text",
        "sent_at": "ts",
        "error_details": "text",
    },
    "question_banks": {
        "question_id": "text",
        "job_role": "text",
        "question": "text",
        "options": "json",
        "correct_answer": "text",
        "difficulty": "text",
        "topic": "text",
        "active": "bool",
    },
    "assessment_attempts": {
        "attempt_id": "text",
        "candidate_id": "text",
        "job_role": "text",
        "assigned_question_ids": "json",
        "start_time": "ts",
        "end_time": "ts",
        "duration": "int",
        "attempt_status": "text",
        "violation_count": "int",
        "submission_status": "text",
        "round": "text",
    },
    "candidate_answers": {
        "answer_id": "text",
        "attempt_id": "text",
        "question_id": "text",
        "selected_answer": "text",
        "answered_at": "ts",
    },
    "assessment_results": {
        "result_id": "text",
        "candidate_id": "text",
        "attempt_id": "text",
        "job_role": "text",
        "total_marks": "int",
        "obtained_marks": "int",
        "percentage": "float",
        "correct_answers": "int",
        "incorrect_answers": "int",
        "unanswered_questions": "int",
        "time_taken_seconds": "int",
        "submission_status": "text",
        "violation_count": "int",
        "final_status": "text",
        "evaluation_date": "ts",
        "round": "text",
        "words_per_minute": "float",
        "accuracy": "float",
    },
    "violations": {
        "violation_id": "text",
        "candidate_id": "text",
        "attempt_id": "text",
        "violation_type": "text",
        "violation_number": "int",
        "violation_timestamp": "ts",
        "action_taken": "text",
    },
}

# (table, unique?, columns)
INDEXES: list[tuple[str, bool, tuple[str, ...]]] = [
    ("candidates", True, ("candidate_id",)),
    # Not unique: a person may apply again once the retake wait is over.
    ("candidates", False, ("email", "job_role")),
    ("candidates", False, ("aadhaar_hash",)),
    ("job_roles", True, ("role_id",)),
    ("screening_results", False, ("candidate_id",)),
    ("email_logs", False, ("candidate_id", "email_type")),
    ("question_banks", False, ("job_role", "active")),
    ("assessment_attempts", True, ("attempt_id",)),
    ("assessment_attempts", False, ("candidate_id",)),
    # One attempt per round. Old rows have a NULL round, which never collides.
    ("assessment_attempts", True, ("candidate_id", "round")),
    ("candidate_answers", True, ("attempt_id", "question_id")),
    ("assessment_results", True, ("result_id",)),
    ("assessment_results", False, ("candidate_id",)),
    ("violations", False, ("attempt_id",)),
]


def schema_ddl() -> list[str]:
    """Idempotent DDL for the whole screening schema."""
    stmts = [f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}"]
    for table, cols in TABLES.items():
        col_sql = ",\n  ".join(f'"{c}" {_SQL_TYPES[t]}' for c, t in cols.items())
        stmts.append(
            f'CREATE TABLE IF NOT EXISTS {SCHEMA}."{table}" (\n'
            f"  id bigserial PRIMARY KEY,\n  {col_sql}\n)"
        )
        # Backend connects with a privileged role; RLS with no policies keeps
        # these tables closed to anon/authenticated API roles if the schema is
        # ever exposed.
        # Tables created before a column existed pick it up here.
        for c, t in cols.items():
            stmts.append(f'ALTER TABLE {SCHEMA}."{table}" ADD COLUMN IF NOT EXISTS "{c}" {_SQL_TYPES[t]}')
        stmts.append(f'ALTER TABLE {SCHEMA}."{table}" ENABLE ROW LEVEL SECURITY')
    stmts.append(f"DROP INDEX IF EXISTS {SCHEMA}.candidates_email_job_role_uq")
    for table, unique, cols in INDEXES:
        name = f"{table}_{'_'.join(cols)}_{'uq' if unique else 'idx'}"
        col_sql = ", ".join(f'"{c}"' for c in cols)
        stmts.append(
            f'CREATE {"UNIQUE " if unique else ""}INDEX IF NOT EXISTS "{name}" '
            f'ON {SCHEMA}."{table}" ({col_sql})'
        )
    return stmts


# --------------------------------------------------------------------------- #
# Connection pool
# --------------------------------------------------------------------------- #

_pool: asyncpg.Pool | None = None
_pool_lock: asyncio.Lock | None = None


def _normalise_dsn(url: str) -> tuple[str, bool]:
    """Strip params asyncpg rejects (e.g. Prisma's `pgbouncer=true`) and say
    whether TLS should be required (everything except localhost)."""
    parts = urlsplit(url)
    drop = {"pgbouncer", "connection_limit", "pool_timeout", "schema", "sslmode"}
    query = urlencode([(k, v) for k, v in parse_qsl(parts.query) if k not in drop])
    host = parts.hostname or ""
    local = host in ("localhost", "127.0.0.1", "::1")
    return urlunsplit((parts.scheme, parts.netloc, parts.path, query, parts.fragment)), not local


async def _init_connection(conn: asyncpg.Connection) -> None:
    await conn.set_type_codec(
        "jsonb", encoder=json.dumps, decoder=json.loads, schema="pg_catalog"
    )


async def _get_pool() -> asyncpg.Pool:
    global _pool, _pool_lock
    if _pool is not None:
        return _pool
    if _pool_lock is None:
        _pool_lock = asyncio.Lock()
    async with _pool_lock:
        if _pool is None:
            dsn, use_ssl = _normalise_dsn(settings.database_url)
            _pool = await asyncpg.create_pool(
                dsn,
                min_size=1,
                max_size=settings.database_pool_size,
                ssl="require" if use_ssl else None,
                # Supabase's pooler (pgbouncer, transaction mode) cannot keep
                # server-side prepared statements across transactions.
                statement_cache_size=0,
                init=_init_connection,
            )
    return _pool


# --------------------------------------------------------------------------- #
# Document-style collection adapter
# --------------------------------------------------------------------------- #


class Cursor:
    """Result of `find()`: awaitable via `to_list()` and async-iterable."""

    def __init__(self, coll: "Collection", flt: dict | None, projection: dict | None):
        self._coll = coll
        self._flt = flt
        self._projection = projection

    async def to_list(self, length: int | None = None) -> list[dict]:
        rows = await self._coll._select(self._flt, self._projection, limit=length)
        return rows

    def __aiter__(self):
        async def gen():
            for row in await self.to_list():
                yield row

        return gen()


class Collection:
    def __init__(self, name: str):
        self.name = name
        self.columns = TABLES[name]
        self._qualified = f'{SCHEMA}."{name}"'

    # -- helpers ---------------------------------------------------------- #

    def _check(self, col: str) -> str:
        if col not in self.columns:
            raise ValueError(f"Unknown column {col!r} for {self.name}")
        return col

    def _coerce(self, col: str, value: Any) -> Any:
        if value is None:
            return None
        kind = self.columns[col]
        if kind == "date" and isinstance(value, datetime):
            return value.date()
        if kind == "float" and isinstance(value, (int, float)):
            return float(value)
        return value

    def _where(self, flt: dict | None, args: list) -> str:
        if not flt:
            return ""
        clauses = []
        for key, cond in flt.items():
            col = self._check(key)
            if isinstance(cond, dict):
                if set(cond) != {"$in"}:
                    raise ValueError(f"Unsupported filter operator in {cond!r}")
                args.append([self._coerce(col, v) for v in cond["$in"]])
                clauses.append(f'"{col}" = ANY(${len(args)})')
            elif cond is None:
                clauses.append(f'"{col}" IS NULL')
            else:
                args.append(self._coerce(col, cond))
                clauses.append(f'"{col}" = ${len(args)}')
        return " WHERE " + " AND ".join(clauses)

    def _cols_values(self, doc: dict) -> tuple[list[str], list]:
        cols = [self._check(k) for k in doc]
        return cols, [self._coerce(c, doc[c]) for c in cols]

    # -- reads ------------------------------------------------------------ #

    async def _select(self, flt: dict | None, projection: dict | None, limit: int | None = None) -> list[dict]:
        if projection:
            cols = [self._check(c) for c, on in projection.items() if on]
        else:
            cols = list(self.columns)
        args: list = []
        sql = f'SELECT {", ".join(chr(34) + c + chr(34) for c in cols)} FROM {self._qualified}'
        sql += self._where(flt, args)
        sql += " ORDER BY id"
        if limit:
            sql += f" LIMIT {int(limit)}"
        pool = await _get_pool()
        rows = await pool.fetch(sql, *args)
        return [dict(r) for r in rows]

    async def find_one(self, flt: dict | None = None, projection: dict | None = None) -> dict | None:
        rows = await self._select(flt, projection, limit=1)
        return rows[0] if rows else None

    def find(self, flt: dict | None = None, projection: dict | None = None) -> Cursor:
        return Cursor(self, flt, projection)

    async def count_documents(self, flt: dict | None = None) -> int:
        args: list = []
        sql = f"SELECT count(*) FROM {self._qualified}" + self._where(flt, args)
        pool = await _get_pool()
        return await pool.fetchval(sql, *args)

    # -- writes ----------------------------------------------------------- #

    async def insert_one(self, doc: dict) -> None:
        cols, values = self._cols_values(doc)
        placeholders = ", ".join(f"${i + 1}" for i in range(len(cols)))
        sql = (
            f'INSERT INTO {self._qualified} ({", ".join(chr(34) + c + chr(34) for c in cols)}) '
            f"VALUES ({placeholders})"
        )
        pool = await _get_pool()
        await pool.execute(sql, *values)

    async def insert_many(self, docs: list[dict]) -> None:
        if not docs:
            return
        cols = list(docs[0])
        for d in docs:
            if list(d) != cols:
                raise ValueError("insert_many documents must share the same keys")
        for c in cols:
            self._check(c)
        placeholders = ", ".join(f"${i + 1}" for i in range(len(cols)))
        sql = (
            f'INSERT INTO {self._qualified} ({", ".join(chr(34) + c + chr(34) for c in cols)}) '
            f"VALUES ({placeholders})"
        )
        pool = await _get_pool()
        async with pool.acquire() as conn:
            async with conn.transaction():
                await conn.executemany(sql, [[self._coerce(c, d[c]) for c in cols] for d in docs])

    async def update_one(self, flt: dict, update: dict, upsert: bool = False) -> None:
        if set(update) != {"$set"}:
            raise ValueError("Only {'$set': ...} updates are supported")
        changes = update["$set"]
        pool = await _get_pool()

        if upsert:
            # Atomic upsert keyed on the filter columns, which must match a
            # unique index (true for every upsert in this codebase).
            if any(isinstance(v, dict) for v in flt.values()):
                raise ValueError("Upsert filter must be plain equality")
            doc = {**flt, **changes}
            cols, values = self._cols_values(doc)
            key_cols = [self._check(k) for k in flt]
            set_cols = [c for c in cols if c not in key_cols]
            conflict = ", ".join(f'"{c}"' for c in key_cols)
            placeholders = ", ".join(f"${i + 1}" for i in range(len(cols)))
            action = (
                "DO UPDATE SET " + ", ".join(f'"{c}" = EXCLUDED."{c}"' for c in set_cols)
                if set_cols
                else "DO NOTHING"
            )
            sql = (
                f'INSERT INTO {self._qualified} ({", ".join(chr(34) + c + chr(34) for c in cols)}) '
                f"VALUES ({placeholders}) ON CONFLICT ({conflict}) {action}"
            )
            await pool.execute(sql, *values)
            return

        if not changes:
            return
        set_cols, set_values = self._cols_values(changes)
        args: list = list(set_values)
        assignments = ", ".join(f'"{c}" = ${i + 1}' for i, c in enumerate(set_cols))
        where = self._where(flt, args)
        # update_one semantics: touch at most one row.
        sql = (
            f"UPDATE {self._qualified} SET {assignments} WHERE id = ("
            f"SELECT id FROM {self._qualified}{where} ORDER BY id LIMIT 1)"
        )
        await pool.execute(sql, *args)

    async def delete_many(self, flt: dict | None = None) -> None:
        args: list = []
        sql = f"DELETE FROM {self._qualified}" + self._where(flt, args)
        pool = await _get_pool()
        await pool.execute(sql, *args)


class Database:
    def __init__(self):
        self._collections = {name: Collection(name) for name in TABLES}

    def __getattr__(self, name: str) -> Collection:
        try:
            return self.__dict__["_collections"][name]
        except KeyError:
            raise AttributeError(name) from None


_db: Database | None = None


def get_db() -> Database:
    global _db
    if _db is None:
        _db = Database()
    return _db


async def create_indexes() -> None:
    """Create the `screening` schema, tables and indexes if missing (idempotent)."""
    pool = await _get_pool()
    async with pool.acquire() as conn:
        async with conn.transaction():
            for stmt in schema_ddl():
                await conn.execute(stmt)
    logger.info("Postgres schema '%s' ensured.", SCHEMA)


async def close_client() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


if __name__ == "__main__":
    # `python -m app.database` prints the DDL, e.g. to paste into the Supabase
    # SQL editor instead of letting the app create it on startup.
    print(";\n\n".join(schema_ddl()) + ";")
