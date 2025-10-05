from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.utils import timezone

from apps.core.models import (ClientCompany, HRCompany, HRUserProfile,
                              JobPosting)


@pytest.mark.django_db
def test_create_jobposting_and_close():
    hr = HRCompany.objects.create(name="Test HR")
    client = ClientCompany.objects.create(name="Test Client")
    user = User.objects.create_user("testuser")
    HRUserProfile.objects.create(user=user, hr_company=hr)
    job = JobPosting.objects.create(
        hr_company=hr, client_company=client, code="T-1", title="Test", close_date=timezone.now() - timedelta(days=1)
    )
    assert job.status == "active"
    # Run the task
    from apps.core.tasks import close_expired_job_postings

    result = close_expired_job_postings()
    assert isinstance(result, int)
    job.refresh_from_db()
    assert job.status == "inactive"
