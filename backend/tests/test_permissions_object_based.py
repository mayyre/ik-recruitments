import pytest
from django.contrib.auth.models import User

from apps.core.models import HRCompany, ClientCompany, HRUserProfile, JobPosting, Candidate, CandidateFlow


@pytest.mark.django_db
def test_hr_user_job_creation_and_visibility(client):
    # Setup HR companies and client companies
    hr_x = HRCompany.objects.create(name="HR X")
    hr_y = HRCompany.objects.create(name="HR Y")

    client_a = ClientCompany.objects.create(name="A")
    client_b = ClientCompany.objects.create(name="B")

    # Users
    user_x1 = User.objects.create_user("x1", password="pw")
    profile_x1 = HRUserProfile.objects.create(user=user_x1, hr_company=hr_x)
    profile_x1.allowed_clients.set([client_a])

    user_x2 = User.objects.create_user("x2", password="pw")
    profile_x2 = HRUserProfile.objects.create(user=user_x2, hr_company=hr_x)
    profile_x2.allowed_clients.set([client_a, client_b])

    user_y1 = User.objects.create_user("y1", password="pw")
    profile_y1 = HRUserProfile.objects.create(user=user_y1, hr_company=hr_y)
    profile_y1.allowed_clients.set([client_a, client_b])

    # x1 can create job for A but not B
    client.force_login(user_x1)
    resp = client.post("/api/jobs/", {"code": "J1", "title": "Job1", "client_company": client_a.id, "close_date": "2099-01-01T00:00:00Z"})
    assert resp.status_code in (200, 201)

    resp2 = client.post("/api/jobs/", {"code": "J2", "title": "Job2", "client_company": client_b.id, "close_date": "2099-01-01T00:00:00Z"})
    assert resp2.status_code == 403

    # x2 can create for both
    client.force_login(user_x2)
    resp3 = client.post("/api/jobs/", {"code": "J3", "title": "Job3", "client_company": client_b.id, "close_date": "2099-01-01T00:00:00Z"})
    assert resp3.status_code in (200, 201)

    # y1 (different HR company) can create A and B but their jobs are separate
    client.force_login(user_y1)
    resp4 = client.post("/api/jobs/", {"code": "J4", "title": "Job4", "client_company": client_a.id, "close_date": "2099-01-01T00:00:00Z"})
    assert resp4.status_code in (200, 201)

    # Visibility: x1 should only see jobs for hr_x and allowed clients
    client.force_login(user_x1)
    list_resp = client.get("/api/jobs/")
    assert list_resp.status_code == 200
    data = list_resp.json()
    # all returned jobs should belong to hr_x and client in allowed_clients
    for item in data:
        assert item["hr_company"] == hr_x.id
        assert item["client_company"] in [c.id for c in profile_x1.allowed_clients.all()]

