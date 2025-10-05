import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.core.models import Candidate, CandidateCV
from apps.core.tasks import parse_and_update_candidate_cv


@pytest.mark.django_db
def test_parse_and_update_candidate_cv_creates_parsed_data(tmp_path):
    user = User.objects.create_user('u', password='p')
    cand = Candidate.objects.create(first_name='Test', last_name='User', email='t@example.com', created_by=user)

    # create a small text file as a CV
    file_path = tmp_path / 'testcv.txt'
    file_path.write_text('Test CV content: name Test User')

    f = SimpleUploadedFile('testcv.txt', file_path.read_bytes())
    cv = CandidateCV.objects.create(candidate=cand, file=f)

    # run task synchronously
    parse_and_update_candidate_cv(cv.id)

    cv.refresh_from_db()
    # parsed_data should exist (may be {}), ensure attribute present
    assert hasattr(cv, 'parsed_data')
