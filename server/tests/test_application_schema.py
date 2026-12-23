from datetime import date, timedelta

import pytest
from pydantic import ValidationError

from app.schemas.application import ApplicationCreate


def _valid_payload(**overrides):
    base = dict(
        full_name="Jane Doe",
        job_role="Data Entry Agent",
        email="jane@example.com",
        dob=date(1995, 5, 1),
        phone="+91 9876543210",
    )
    base.update(overrides)
    return base


def test_valid_application_passes():
    ApplicationCreate(**_valid_payload())


def test_future_dob_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(dob=date.today() + timedelta(days=1)))


def test_today_dob_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(dob=date.today()))


def test_invalid_email_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(email="not-an-email"))


def test_invalid_phone_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(phone="call-me-maybe"))


def test_blank_name_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(full_name="   "))


def test_underage_dob_rejected():
    with pytest.raises(ValidationError):
        ApplicationCreate(**_valid_payload(dob=date.today() - timedelta(days=365 * 17)))
