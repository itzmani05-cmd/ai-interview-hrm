"""Per-job round rules, falling back to the defaults in `app.data.rounds`."""

from app.data.rounds import DEFAULT_ROUNDS, ROUND_ORDER
from app.database import get_db


def merge_rules(stored: dict | None) -> dict:
    rules = {name: {**default, **((stored or {}).get(name) or {})} for name, default in DEFAULT_ROUNDS.items()}
    for rule in rules.values():
        rule["enabled"] = rule.get("enabled") is not False
        if "pass_marks" in rule:
            rule["pass_marks"] = min(rule["pass_marks"], rule["questions"])
    return rules


def enabled_rounds(rules: dict) -> list[str]:
    """The rounds this job uses, in order."""
    return [name for name in ROUND_ORDER if rules[name]["enabled"]]


async def is_screening_enabled(job_role_name: str) -> bool:
    """Off means anyone registered for the job may take the rounds."""
    role = await get_db().job_roles.find_one({"role_name": job_role_name}) or {}
    return role.get("screening_enabled") is not False


async def get_round_rules(job_role_name: str) -> dict:
    role = await get_db().job_roles.find_one({"role_name": job_role_name}) or {}
    return merge_rules(role.get("rounds"))
