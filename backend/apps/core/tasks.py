import logging
from datetime import datetime
from pathlib import Path

from celery import shared_task
from django.conf import settings
from django.utils import timezone

from .models import JobPosting


logger = logging.getLogger(__name__)


@shared_task
def sync_job_posting_statuses():
    """Ensure JobPosting.status matches close_date:
    - if close_date < now -> status = 'inactive'
    - else -> status = 'active'

    This keeps the DB consistent both ways (re-activating postings whose close_date was moved
    into the future and deactivating those that expired).
    """
    now = timezone.now()
    # Activate postings where close_date is in the future (or now) but not marked active
    to_activate = JobPosting.objects.filter(close_date__gte=now).exclude(status="active")
    activated = to_activate.update(status="active")

    # Deactivate postings where close_date passed but still marked active
    to_deactivate = JobPosting.objects.filter(close_date__lt=now).exclude(status="inactive")
    deactivated = to_deactivate.update(status="inactive")

    logger.info(
        "Synced job posting statuses at %s: activated=%s deactivated=%s",
        now,
        activated,
        deactivated,
    )
    return {"activated": activated, "deactivated": deactivated}


@shared_task
def close_expired_job_postings():
    """Backward-compatible wrapper: older code/tests/beat entries call
    apps.core.tasks.close_expired_job_postings. Ensure a task with that
    name exists and delegates to the real implementation.
    """
    return sync_job_posting_statuses()


@shared_task
def generate_monthly_reports():
    from .latex_report import create_monthly_pdf

    reports_dir = Path(settings.BASE_DIR) / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    filename = reports_dir / f"monthly_report_{datetime.utcnow().strftime('%Y_%m')}.pdf"

    # Simple report content (should be replaced with real aggregated stats)
    title = f"Aylık Aktivite Raporu - {datetime.utcnow().strftime('%Y-%m')}"
    body = "Bu rapor örnek verilerle oluşturulmuştur. Gerçek veriler burada toplanıp tablolandırılacaktır."

    try:
        create_monthly_pdf(filename, title, body)
        logger.info(f"Generated monthly report PDF: {filename}")
        return str(filename)
    except Exception as e:
        logger.exception("PDF oluşturulurken hata oluştu")
        # Fallback: write a text file
        txt = reports_dir / f"monthly_report_{datetime.utcnow().strftime('%Y_%m')}.txt"
        with open(txt, "w", encoding="utf-8") as f:
            f.write(body + "\n\n" + str(e))
        return str(txt)


@shared_task
def generate_weekly_activity_report():
    """Aggregate activity counts since start of year and produce a monthly PDF (fallback to txt)."""
    from django.db.models import Count
    from django.utils import timezone
    from .models import CandidateActivity

    reports_dir = Path(settings.BASE_DIR) / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    filename = reports_dir / f"weekly_activity_report_{datetime.utcnow().strftime('%Y_%m')}.pdf"

    now = timezone.now()
    # create a timezone-aware start_of_year
    start_of_year = timezone.make_aware(datetime(now.year, 1, 1))

    # Aggregate counts per activity name since start of year
    agg = (
        CandidateActivity.objects.filter(performed_at__gte=start_of_year)
        .values("activity__name")
        .annotate(count=Count("id"))
        .order_by("activity__name")
    )

    title = f"Haftalık Aktivite Özeti - {now.strftime('%Y-%m')}"
    lines = [f"{row['activity__name']}: {row['count']}" for row in agg]
    body = "\n".join(lines) if lines else "Hiç aktivite yok"

    try:
        from .latex_report import create_monthly_pdf

        create_monthly_pdf(filename, title, body)
        logger.info(f"Generated weekly activity PDF: {filename}")
        return str(filename)
    except Exception:
        logger.exception("Failed to generate weekly activity PDF, writing txt fallback")
        txt = reports_dir / f"weekly_activity_report_{datetime.utcnow().strftime('%Y_%m')}.txt"
        with open(txt, "w", encoding="utf-8") as f:
            f.write(title + "\n\n" + body)
        return str(txt)


@shared_task
def generate_monthly_activity_summary():
    """Aggregate monthly counts per activity since start of year and produce PDF (fallback to txt)."""
    from django.db.models import Count
    from django.utils import timezone
    from .models import CandidateActivity

    reports_dir = Path(settings.BASE_DIR) / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    filename = reports_dir / f"monthly_activity_summary_{datetime.utcnow().strftime('%Y_%m')}.pdf"

    now = timezone.now()
    # create a timezone-aware start_of_year
    start_of_year = timezone.make_aware(datetime(now.year, 1, 1))

    agg = (
        CandidateActivity.objects.filter(performed_at__gte=start_of_year)
        .values("activity__name")
        .annotate(count=Count("id"))
        .order_by("activity__name")
    )

    title = f"Aylık Aktivite Özeti - {now.strftime('%Y-%m')}"
    lines = [f"{row['activity__name']}: {row['count']}" for row in agg]
    body = "\n".join(lines) if lines else "Hiç aktivite yok"

    try:
        from .latex_report import create_monthly_pdf

        create_monthly_pdf(filename, title, body)
        logger.info(f"Generated monthly activity PDF: {filename}")
        return str(filename)
    except Exception:
        logger.exception("Failed to generate monthly activity PDF, writing txt fallback")
        txt = reports_dir / f"monthly_activity_summary_{datetime.utcnow().strftime('%Y_%m')}.txt"
        with open(txt, "w", encoding="utf-8") as f:
            f.write(title + "\n\n" + body)
        return str(txt)


@shared_task
def ping_task(value: str = "pong"):
    return value


@shared_task
def parse_and_update_candidate_cv(cv_id: int):
    """Background task: parse a CandidateCV file and update the linked Candidate."""
    from .models import CandidateCV, Education, WorkExperience

    try:
        cv = CandidateCV.objects.get(pk=cv_id)
    except CandidateCV.DoesNotExist:
        logger.warning("CandidateCV %s not found for parsing", cv_id)
        return None

    path = cv.file.path
    try:
        parsed = {}
        from .cv_parser import parse_cv

        parsed = parse_cv(path)
    except Exception:
        logger.exception("Error parsing CV %s", path)
        parsed = {}

    cand = cv.candidate
    if not cand:
        logger.info("CV %s has no candidate attached", cv_id)
        return None

    changed = False
    if parsed.get("first_name") and not cand.first_name:
        cand.first_name = parsed.get("first_name")
        changed = True
    if parsed.get("last_name") and not cand.last_name:
        cand.last_name = parsed.get("last_name")
        changed = True
    if parsed.get("email") and not cand.email:
        cand.email = parsed.get("email")
        changed = True
    if parsed.get("phone") and not cand.phone:
        cand.phone = parsed.get("phone")
        changed = True

    if changed:
        cand.save()

    # persist parsed details on the CandidateCV instance for frontend polling
    try:
        # Save the parsed dict even if empty so the frontend can distinguish
        # "not yet parsed" (no value) from "parsed but nothing found" ({}).
        cv.parsed_data = parsed
        cv.save()
    except Exception:
        logger.exception("Failed to save parsed_data for CV %s", cv_id)
    # Future: extract education/work entries and create models
    return cv_id
