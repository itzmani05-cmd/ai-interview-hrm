from datetime import datetime, timedelta, timezone

import pytest

from app.services.eligibility import add_months, normalise_aadhaar, wait_until


def test_aadhaar_format_and_check_digit():
    assert normalise_aadhaar("2345 6789 0124") == "234567890124"
    for bad in ("234567890123", "134567890124", "23456789012", "abcd56789012"):
        with pytest.raises(ValueError):
            normalise_aadhaar(bad)


def test_months_clamp_to_the_end_of_a_short_month():
    assert add_months(datetime(2026, 8, 31), 6) == datetime(2027, 2, 28)


def test_wait_lasts_six_months():
    now = datetime.now(timezone.utc)
    assert wait_until(None) is None
    assert wait_until(now - timedelta(days=170))
    assert wait_until(now - timedelta(days=190)) is None
