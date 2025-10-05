import pytest

from django.core.exceptions import ValidationError


def test_candidate_activity_allows_configured_status(django_db_blocker):
    with django_db_blocker.unblock():
        from django.contrib.auth.models import User
        from apps.core.models import Activity, Status, Candidate, CandidateFlow

        user = User.objects.create_user("testuser", password="password")
        s_ok = Status.objects.create(name="Ok")
        s_bad = Status.objects.create(name="Bad")
        act = Activity.objects.create(name="Telefon araması")
        act.allowed_statuses.set([s_ok])

        cand = Candidate.objects.create(first_name="T", last_name="U", email="t@example.com")
        from apps.core.models import HRCompany, ClientCompany, JobPosting
        hr = HRCompany.objects.create(name="HR Test")
        client = ClientCompany.objects.create(name="Client Test")
        from django.utils import timezone
        from datetime import timedelta
        job = JobPosting.objects.create(hr_company=hr, client_company=client, code="T-001", title="TJob", close_date=timezone.now()+timedelta(days=5))
        flow = CandidateFlow.objects.create(job_posting=job, candidate=cand, created_by=user)

        # allowed status should not raise
        from apps.core.models import CandidateActivity

        ca = CandidateActivity(candidate_flow=flow, activity=act, status=s_ok, performed_by=user)
        ca.save()  # should not raise


def test_candidate_activity_forbids_unconfigured_status(django_db_blocker):
    with django_db_blocker.unblock():
        from django.contrib.auth.models import User
        from apps.core.models import Activity, Status, Candidate, CandidateFlow

        user = User.objects.create_user("testuser2", password="password")
        s_ok = Status.objects.create(name="Ok2")
        s_bad = Status.objects.create(name="Bad2")
        act = Activity.objects.create(name="Mail gönderildi")
        act.allowed_statuses.set([s_ok])

        cand = Candidate.objects.create(first_name="A", last_name="B", email="a@example.com")
        from apps.core.models import HRCompany, ClientCompany, JobPosting
        hr = HRCompany.objects.create(name="HR Test 2")
        client = ClientCompany.objects.create(name="Client Test 2")
        from django.utils import timezone
        from datetime import timedelta
        job = JobPosting.objects.create(hr_company=hr, client_company=client, code="T-002", title="TJob2", close_date=timezone.now()+timedelta(days=5))
        flow = CandidateFlow.objects.create(job_posting=job, candidate=cand, created_by=user)

        from apps.core.models import CandidateActivity

        ca = CandidateActivity(candidate_flow=flow, activity=act, status=s_bad, performed_by=user)
        with pytest.raises(ValidationError):
            ca.save()
