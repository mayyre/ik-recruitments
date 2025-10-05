from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.utils import timezone

from apps.core.models import (Candidate, CandidateFlow, ClientCompany,
                              Education, HRCompany, HRUserProfile, JobPosting,
                              WorkExperience)


@pytest.mark.django_db
def test_jobposting_filters(client):
    # setup HR, client, user
    hr = HRCompany.objects.create(name="HRCo")
    client_company = ClientCompany.objects.create(name="ClientCo")
    user = User.objects.create_user("hruser")
    p = HRUserProfile.objects.create(user=user, hr_company=hr)
    p.allowed_clients.add(client_company)

    # job postings
    job1 = JobPosting.objects.create(
        hr_company=hr,
        client_company=client_company,
        code="ABC-1",
        title="Engineer",
        close_date=timezone.now() + timedelta(days=10),
    )
    JobPosting.objects.create(
        hr_company=hr,
        client_company=client_company,
        code="XYZ-2",
        title="Manager",
        close_date=timezone.now() + timedelta(days=10),
    )

    # candidate and flow for job1
    cand = Candidate.objects.create(
        first_name="Ali",
        last_name="Veli",
        email="ali@example.com",
        phone="555-0001",
        created_by=user,
        created_hr_company=hr,
    )
    CandidateFlow.objects.create(job_posting=job1, candidate=cand)
    # add work and education
    WorkExperience.objects.create(candidate=cand, company="Globex")
    Education.objects.create(candidate=cand, school="Istanbul University")

    # authenticate client as hr user
    client.force_login(user)

    # filter by code
    resp = client.get("/api/jobs/?code=ABC")
    assert resp.status_code == 200
    data = resp.json()
    # expect at least one result and check returned object's code
    assert any(item["code"].startswith("ABC") for item in data)

    # filter by candidate name (first_name)
    resp = client.get("/api/jobs/?candidate_name=Ali")
    assert resp.status_code == 200
    data = resp.json()
    assert any(item["id"] == job1.id for item in data)

    # filter by work company
    resp = client.get("/api/jobs/?work_company=Globex")
    assert resp.status_code == 200
    data = resp.json()
    assert any(item["id"] == job1.id for item in data)

    # filter by education school
    resp = client.get("/api/jobs/?education_school=Istanbul")
    assert resp.status_code == 200
    data = resp.json()
    assert any(item["id"] == job1.id for item in data)
