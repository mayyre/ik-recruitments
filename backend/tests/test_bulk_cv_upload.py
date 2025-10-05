import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.core.models import HRCompany, HRUserProfile, Candidate


@pytest.mark.django_db
def test_bulk_cv_upload(client, tmp_path):
    hr = HRCompany.objects.create(name="HRCo")
    user = User.objects.create_user("hruser")
    HRUserProfile.objects.create(user=user, hr_company=hr)

    cand = Candidate.objects.create(first_name="", last_name="", email="", phone="", created_by=user, created_hr_company=hr)

    f1 = SimpleUploadedFile("r1.txt", b"Jane Doe\njane@example.com\n+90 555 111 2222\n", content_type="text/plain")
    f2 = SimpleUploadedFile("r2.txt", b"Foo Bar\nfoo@example.com\n+90 555 333 4444\n", content_type="text/plain")

    client.force_login(user)
    resp = client.post("/api/cvs/bulk_upload/", {"candidate": cand.id, "files": [f1, f2]})
    assert resp.status_code == 200
    data = resp.json()
    assert "created" in data and isinstance(data["created"], list) and len(data["created"]) == 2
