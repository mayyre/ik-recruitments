"""Add partial index on JobPosting.close_date for active postings

This creates an index that only covers rows where status='active', which
greatly helps the query that finds active postings whose close_date < now.
"""
from django.db import migrations


INDEX_NAME = "core_jobpos_close_active_idx"


class Migration(migrations.Migration):
    atomic = False

    dependencies = [
        ("core", "0003_candidateflow_core_candid_job_pos_2821d4_idx_and_more"),
    ]

    operations = [
        migrations.RunSQL(
            sql=f"CREATE INDEX IF NOT EXISTS {INDEX_NAME} ON core_jobposting (close_date) WHERE status = 'active';",
            reverse_sql=f"DROP INDEX IF EXISTS {INDEX_NAME};",
        ),
    ]
