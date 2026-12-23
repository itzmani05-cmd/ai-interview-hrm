"""Where a candidate is in the rounds, worked out from their results.

Results are the single source of truth, so an HR override in the HRM (say
FAILED -> PASSED) immediately lets the candidate take the next round.
"""

from app.data.rounds import ROUND_LABELS, ROUND_ORDER
from app.database import get_db
from app.services.job_rules import enabled_rounds, get_round_rules

STOPPING = ("DISQUALIFIED", "FAILED", "INCOMPLETE")


def compute_progress(results: list[dict], names: list[str] | tuple = ROUND_ORDER) -> dict:
    """`results` oldest first, `names` the rounds the job uses. Returns overall status, per-round status and the next round."""
    latest = {r.get("round"): r["final_status"] for r in results}
    rounds = [
        {"round": name, "label": ROUND_LABELS[name], "status": latest.get(name, "NOT_STARTED")}
        for name in names
    ]
    stopped = next((s for s in STOPPING if s in latest.values()), None)
    # A result with no round is from the earlier single role test: it was final.
    if stopped:
        overall = stopped
    elif None in latest or all(r["status"] == "PASSED" for r in rounds):
        overall = "PASSED"
    else:
        overall = "IN_PROGRESS"
    next_round = None
    if overall == "IN_PROGRESS":
        next_round = next(r["round"] for r in rounds if r["status"] != "PASSED")
    return {"overall_status": overall, "rounds": rounds, "next_round": next_round}


async def get_results(candidate_id: str) -> list[dict]:
    rows = await get_db().assessment_results.find({"candidate_id": candidate_id}).to_list(length=None)
    return rows  # ordered by insertion


async def get_progress(candidate_id: str) -> dict:
    candidate = await get_db().candidates.find_one({"candidate_id": candidate_id}) or {}
    names = enabled_rounds(await get_round_rules(candidate.get("job_role")))
    return compute_progress(await get_results(candidate_id), names)
