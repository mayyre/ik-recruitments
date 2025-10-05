import os

from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "project.settings")
app = Celery("project")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "sync-job-posting-statuses-every-3-minutes": {
        "task": "apps.core.tasks.sync_job_posting_statuses",
        "schedule": 180.0,  # 3 minutes
    },
    # Report generation would be scheduled monthly; placeholder below
    "monthly-report-generation": {
        "task": "apps.core.tasks.generate_monthly_reports",
        "schedule": crontab(day_of_month="1", hour=1, minute=0),
    },
    # Weekly activity report (runs every Monday at 02:00)
    "weekly-activity-report": {
        "task": "apps.core.tasks.generate_weekly_activity_report",
        "schedule": crontab(day_of_week="mon", hour=2, minute=0),
    },
    # Monthly activity summary (runs first day of month at 03:00)
    "monthly-activity-summary": {
        "task": "apps.core.tasks.generate_monthly_activity_summary",
        "schedule": crontab(day_of_month="1", hour=3, minute=0),
    },
}
