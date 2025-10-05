import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.core.models import Candidate, HRCompany, HRUserProfile


@pytest.mark.django_db
def test_cv_upload_and_parsing(client, tmp_path):
    hr = HRCompany.objects.create(name="HRCo")
    user = User.objects.create_user("hruser")
    HRUserProfile.objects.create(user=user, hr_company=hr)

    cand = Candidate.objects.create(
        first_name="", last_name="", email="", phone="", created_by=user, created_hr_company=hr
    )

    # create a simple text CV content
    content = b"John Doe\njohn.doe@example.com\n+90 555 123 4567\nExperienced developer..."
    uploaded = SimpleUploadedFile("resume.txt", content, content_type="text/plain")

    client.force_login(user)
    resp = client.post("/api/cvs/", {"candidate": cand.id, "file": uploaded})
    assert resp.status_code in (200, 201)

    cand.refresh_from_db()
    assert cand.first_name == "John"
    assert cand.last_name == "Doe"
    assert cand.email == "john.doe@example.com"
    assert "555" in cand.phone
