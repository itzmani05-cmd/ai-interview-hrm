from app.services.scoring_service import _final_status


def test_pass_at_exact_threshold():
    attempt = {"attempt_status": "COMPLETED"}
    assert _final_status(attempt, 33) == "PASSED"


def test_fail_below_threshold():
    attempt = {"attempt_status": "COMPLETED"}
    assert _final_status(attempt, 32) == "FAILED"


def test_disqualified_overrides_score():
    attempt = {"attempt_status": "DISQUALIFIED"}
    assert _final_status(attempt, 40) == "DISQUALIFIED"


def test_incomplete_overrides_score():
    attempt = {"attempt_status": "INCOMPLETE"}
    assert _final_status(attempt, 10) == "INCOMPLETE"


def test_zero_score_fails():
    attempt = {"attempt_status": "COMPLETED"}
    assert _final_status(attempt, 0) == "FAILED"


def test_full_marks_passes():
    attempt = {"attempt_status": "COMPLETED"}
    assert _final_status(attempt, 40) == "PASSED"
