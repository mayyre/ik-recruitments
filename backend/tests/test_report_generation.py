import os
from pathlib import Path

import pytest

from apps.core.tasks import generate_weekly_activity_report, generate_monthly_activity_summary


@pytest.mark.django_db
def test_generate_reports_creates_files(tmp_path, settings):
    # run tasks synchronously
    res1 = generate_weekly_activity_report()
    res2 = generate_monthly_activity_summary()

    # results are paths (strings)
    assert isinstance(res1, str)
    assert isinstance(res2, str)

    # ensure files exist (either pdf or txt)
    assert Path(res1).exists()
    assert Path(res2).exists()