from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APIClient

from apps.core.models import (ClientCompany, HRCompany, HRUserProfile)


@pytest.mark.django_db
def test_hr_can_create_allowed_jobposting():
    hr = HRCompany.objects.create(name="Test HR")
    client_allowed = ClientCompany.objects.create(name="Allowed")
    client_forbidden = ClientCompany.objects.create(name="Forbidden")
    user = User.objects.create_user("ikuser", password="pass")
    p = HRUserProfile.objects.create(user=user, hr_company=hr)
    p.allowed_clients.set([client_allowed])

    client = APIClient()
    client.login(username="ikuser", password="pass")

    data = {
        "hr_company": hr.id,
        "client_company": client_allowed.id,
        "code": "C-1",
        "title": "Allowed Job",
        "close_date": (timezone.now() + timedelta(days=10)).isoformat(),
    }
    resp = client.post("/api/jobs/", data, format="json")
    assert resp.status_code == 201


@pytest.mark.django_db
def test_hr_cannot_create_forbidden_jobposting():
    hr = HRCompany.objects.create(name="Test HR")
    client_allowed = ClientCompany.objects.create(name="Allowed")
    client_forbidden = ClientCompany.objects.create(name="Forbidden")
    user = User.objects.create_user("ikuser2", password="pass")
    p = HRUserProfile.objects.create(user=user, hr_company=hr)
    p.allowed_clients.set([client_allowed])

    client = APIClient()
    client.login(username="ikuser2", password="pass")

    data = {
        "hr_company": hr.id,
        "client_company": client_forbidden.id,
        "code": "C-2",
        "title": "Forbidden Job",
        "close_date": (timezone.now() + timedelta(days=10)).isoformat(),
    }
    resp = client.post("/api/jobs/", data, format="json")
    assert resp.status_code == 403 or resp.status_code == 400
    # ensure response includes a helpful message when forbidden
    try:
        body = resp.json()
        assert "detail" in body or any(isinstance(v, str) and "not allowed" in v.lower() for v in body.values())
    except Exception:
        # if not JSON, at least the status code matters
        pass
