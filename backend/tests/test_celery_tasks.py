import pytest
from django.utils import timezone
from datetime import timedelta

from apps.core.tasks import close_expired_job_postings
from apps.core.models import HRCompany, ClientCompany, JobPosting


@pytest.mark.django_db
def test_close_expired_job_postings():
    hr = HRCompany.objects.create(name="TstHR")
    client = ClientCompany.objects.create(name="TstClient")

    # active but not expired
    JobPosting.objects.create(
        hr_company=hr,
        client_company=client,
        code="NOT-EXP",
        title="Not expired",
        close_date=timezone.now() + timedelta(days=1),
        status="active",
    )

    # expired and active
    j = JobPosting.objects.create(
        hr_company=hr,
        client_company=client,
        code="EXP-1",
        title="Expired",
        close_date=timezone.now() - timedelta(days=1),
        status="active",
    )

    # call the task synchronously
    count = close_expired_job_postings()

    # task should report 1 and update the DB
    assert count >= 1
    j.refresh_from_db()
    assert j.status == "inactive"
