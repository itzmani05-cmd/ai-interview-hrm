"""Candidate email notifications via Resend, with delivery logging and retry.

Every send is recorded in `email_logs`. Duplicate notifications of the same
type to the same candidate are prevented by checking for a prior successful
log entry before sending.
"""

import logging

import resend

from app.config import get_settings
from app.data.rounds import ROUND_LABELS
from app.database import get_db
from app.security import new_id, utcnow
from app.services.job_rules import enabled_rounds, get_round_rules

logger = logging.getLogger(__name__)
settings = get_settings()

BRAND_HEADER = """
<div style="background:#0B1F3A;padding:24px 32px;">
  <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:0.5px;">
    BIGWIGS WORKOS
  </span>
</div>
"""

BRAND_FOOTER = """
<div style="padding:20px 32px;color:#8a94a6;font-size:12px;border-top:1px solid #e5e9f0;">
  BIGWIGS TECHNOLOGIES PRIVATE LIMITED &middot; Recruitment Team<br/>
  This is an automated message from the BIGWIGS WORKOS recruitment system.
</div>
"""


def _wrap(body_html: str) -> str:
    return f"""<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;
border:1px solid #e5e9f0;border-radius:8px;overflow:hidden;">
{BRAND_HEADER}
<div style="padding:28px 32px;color:#1a2233;font-size:15px;line-height:1.6;">
{body_html}
</div>
{BRAND_FOOTER}
</div>"""


def _is_configured() -> bool:
    return settings.resend_configured


async def _already_sent(candidate_id: str, email_type: str) -> bool:
    db = get_db()
    existing = await db.email_logs.find_one(
        {"candidate_id": candidate_id, "email_type": email_type, "delivery_status": "SENT"}
    )
    return existing is not None


async def _send(candidate_id: str, email_type: str, recipient: str, subject: str, html: str) -> bool:
    db = get_db()

    if await _already_sent(candidate_id, email_type):
        logger.info("Skipping duplicate email %s for %s", email_type, candidate_id)
        return True

    log_entry = {
        "email_id": new_id("EML"),
        "candidate_id": candidate_id,
        "email_type": email_type,
        "recipient": recipient,
        "delivery_status": "PENDING",
        "sent_at": utcnow(),
        "error_details": None,
    }

    if not _is_configured():
        log_entry["delivery_status"] = "FAILED"
        log_entry["error_details"] = "RESEND_API_KEY not configured."
        await db.email_logs.insert_one(log_entry)
        logger.warning("Email not sent (Resend not configured): %s -> %s", email_type, recipient)
        return False

    resend.api_key = settings.resend_api_key
    try:
        resend.Emails.send(
            {
                "from": settings.email_from,
                "to": [recipient],
                "subject": subject,
                "html": html,
            }
        )
        log_entry["delivery_status"] = "SENT"
    except Exception as exc:  # noqa: BLE001
        log_entry["delivery_status"] = "FAILED"
        log_entry["error_details"] = str(exc)
        logger.error("Email delivery failed (%s -> %s): %s", email_type, recipient, exc)
    finally:
        await db.email_logs.insert_one(log_entry)

    return log_entry["delivery_status"] == "SENT"


async def send_shortlisted_email(candidate: dict, screened: bool = True) -> bool:
    rules = await get_round_rules(candidate["job_role"])
    names = enabled_rounds(rules)

    def line(name: str) -> str:
        r = rules[name]
        if name == "typing":
            return f"{r['duration_minutes']} minutes, at least {r['min_wpm']} WPM with {r['min_accuracy']}% accuracy"
        return f"{r['questions']} questions, {r['duration_minutes']} minutes, pass mark {r['pass_marks']}"

    rows = "".join(
        f'<tr><td style="padding:6px 0;color:#5a6472;">{ROUND_LABELS[name]}</td>'
        f'<td style="padding:6px 0;font-weight:600;">{line(name)}</td></tr>'
        for name in names
    )
    stages = (
        "There is one round."
        if len(names) == 1
        else f"There are {len(names)} rounds, taken in this order. You need to pass each one to continue."
    )
    opening = f"""
    <p>Dear {candidate['full_name']},</p>
    <p><strong>Congratulations!</strong></p>
    <p>We are pleased to inform you that your application for the position of
    <strong>{candidate['job_role']}</strong> has been shortlisted in
    <strong>Round 1 &ndash; AI Resume Screening</strong>.</p>
"""
    if not screened:
        opening = f"""
    <p>Dear {candidate['full_name']},</p>
    <p>We have received your application for the position of
    <strong>{candidate['job_role']}</strong>. You can take the assessment now.</p>
"""
    body = f"""{opening}    <p>You are now eligible for the next stage. {stages}</p>
    <table style="width:100%;margin:16px 0;border-collapse:collapse;">{rows}</table>
    <p>Please use your registered email address and Date of Birth to access the assessment portal.
    Further instructions will be available after login.</p>
    <p>Best wishes!</p>
    <p>BIGWIGS WORKOS<br/>Recruitment Team</p>
    """
    return await _send(
        candidate["candidate_id"],
        "SHORTLISTED",
        candidate["email"],
        "BIGWIGS WORKOS – Congratulations! You Are Shortlisted"
        if screened
        else "BIGWIGS WORKOS – Your Assessment Is Ready",
        _wrap(body),
    )


async def send_not_shortlisted_email(candidate: dict) -> bool:
    body = f"""
    <p>Dear {candidate['full_name']},</p>
    <p>Thank you for applying for the position of <strong>{candidate['job_role']}</strong>
    at BIGWIGS WORKOS.</p>
    <p>After reviewing your application through our AI-powered resume screening process,
    we regret to inform you that your application has not been shortlisted for the next round.</p>
    <p>We appreciate your interest in BIGWIGS WORKOS and thank you for taking the time to apply.</p>
    <p>We wish you success in your future endeavours.</p>
    <p>Regards,<br/>BIGWIGS WORKOS<br/>Recruitment Team</p>
    """
    return await _send(
        candidate["candidate_id"],
        "NOT_SHORTLISTED",
        candidate["email"],
        "BIGWIGS WORKOS – Application Status Update",
        _wrap(body),
    )


def _score_text(result: dict) -> str:
    if result.get("round") == "typing":
        return f"{result['words_per_minute']} WPM, {result['accuracy']}% accuracy"
    return f"{result['obtained_marks']}/{result['total_marks']}"


def _result_body(candidate: dict, progress: dict, results: list[dict]) -> str:
    latest = {r.get("round"): r for r in results}
    rows = "".join(
        f'<tr><td style="padding:6px 0;color:#5a6472;">{r["label"]}</td>'
        f'<td style="padding:6px 0;font-weight:600;">{_score_text(latest[r["round"]])} &ndash; {r["status"]}</td></tr>'
        for r in progress["rounds"]
        if r["round"] in latest
    )
    return f"""
    <p>Dear {candidate['full_name']},</p>
    <p>Thank you for taking the BIGWIGS WORKOS assessment for the position of
    <strong>{candidate['job_role']}</strong>.</p>
    <table style="width:100%;margin:16px 0;border-collapse:collapse;">{rows}
      <tr><td style="padding:6px 0;color:#5a6472;">Overall result</td><td style="padding:6px 0;font-weight:700;">{progress['overall_status']}</td></tr>
    </table>
    <p>Further recruitment updates, if applicable, will be communicated through your registered
    email address.</p>
    <p>Regards,<br/>BIGWIGS WORKOS<br/>Recruitment Team</p>
    """


async def send_result_email(candidate: dict, progress: dict, results: list[dict]) -> bool:
    return await _send(
        candidate["candidate_id"],
        f"RESULT_{progress['overall_status']}",
        candidate["email"],
        "BIGWIGS WORKOS – Assessment Result",
        _wrap(_result_body(candidate, progress, results)),
    )
