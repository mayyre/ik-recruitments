from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Register required periodic tasks in django_celery_beat if not present'

    def handle(self, *args, **options):
        try:
            from django_celery_beat.models import PeriodicTask, IntervalSchedule, CrontabSchedule
            from apps.core.tasks import close_expired_job_postings, generate_weekly_activity_report, generate_monthly_activity_summary
        except Exception as e:
            self.stderr.write('django_celery_beat not installed or tasks import failed: %s' % e)
            return

        # every 3 minutes schedule
        sched, _ = IntervalSchedule.objects.get_or_create(every=3, period=IntervalSchedule.MINUTES)
        PeriodicTask.objects.get_or_create(
            name='close-expired-job-postings',
            defaults={'interval': sched, 'task': 'apps.core.tasks.close_expired_job_postings'},
        )

        # weekly report - run every Monday at 01:00
        weekly_cron, _ = CrontabSchedule.objects.get_or_create(minute='0', hour='1', day_of_week='1')
        PeriodicTask.objects.get_or_create(
            name='weekly-activity-report',
            defaults={'crontab': weekly_cron, 'task': 'apps.core.tasks.generate_weekly_activity_report'},
        )

        # monthly summary - first day of month at 02:00
        monthly_cron, _ = CrontabSchedule.objects.get_or_create(minute='0', hour='2', day_of_month='1')
        PeriodicTask.objects.get_or_create(
            name='monthly-activity-summary',
            defaults={'crontab': monthly_cron, 'task': 'apps.core.tasks.generate_monthly_activity_summary'},
        )

        self.stdout.write(self.style.SUCCESS('Registered periodic tasks (if django_celery_beat present)'))
