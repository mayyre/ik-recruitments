# Generated migration to add parsed_data JSONField to CandidateCV
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_activity_allowed_statuses'),
    ]

    operations = [
        migrations.AddField(
            model_name='candidatecv',
            name='parsed_data',
            field=models.JSONField(blank=True, null=True),
        ),
    ]
