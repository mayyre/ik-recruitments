from django.contrib.auth.models import User
from django.db import models


class HRCompany(models.Model):
    name = models.CharField(max_length=255)

    def __str__(self):
        return self.name


class ClientCompany(models.Model):
    name = models.CharField(max_length=255)

    def __str__(self):
        return self.name


class HRUserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    hr_company = models.ForeignKey(HRCompany, on_delete=models.CASCADE)
    allowed_clients = models.ManyToManyField(ClientCompany, blank=True)

    def __str__(self):
        return f"{self.user.username} ({self.hr_company})"


class JobPosting(models.Model):
    STATUS_CHOICES = (("active", "Active"), ("inactive", "Inactive"))
    hr_company = models.ForeignKey(HRCompany, on_delete=models.CASCADE)
    client_company = models.ForeignKey(ClientCompany, on_delete=models.CASCADE)
    code = models.CharField(max_length=64, db_index=True)
    title = models.CharField(max_length=255, db_index=True)
    description = models.TextField(blank=True)
    close_date = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="active", db_index=True)

    class Meta:
        indexes = [
            models.Index(fields=["client_company", "code"]),
            # speed up queries that find active postings that have passed their close_date
            models.Index(fields=["status", "close_date"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.code})"


class Candidate(models.Model):
    first_name = models.CharField(max_length=128, db_index=True)
    last_name = models.CharField(max_length=128, db_index=True)
    email = models.EmailField(db_index=True)
    phone = models.CharField(max_length=32, blank=True, db_index=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_hr_company = models.ForeignKey(HRCompany, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class Education(models.Model):
    candidate = models.ForeignKey(Candidate, on_delete=models.CASCADE, related_name="educations")
    school = models.CharField(max_length=255, db_index=True)
    degree = models.CharField(max_length=255, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)


class WorkExperience(models.Model):
    candidate = models.ForeignKey(Candidate, on_delete=models.CASCADE, related_name="works")
    company = models.CharField(max_length=255, db_index=True)
    position = models.CharField(max_length=255, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)


class Status(models.Model):
    name = models.CharField(max_length=64)

    def __str__(self):
        return self.name


class Activity(models.Model):
    name = models.CharField(max_length=128)
    # allowed statuses for this activity; if empty, any status is allowed
    allowed_statuses = models.ManyToManyField("Status", blank=True)

    def __str__(self):
        return self.name


class CandidateFlow(models.Model):
    job_posting = models.ForeignKey(JobPosting, on_delete=models.CASCADE)
    candidate = models.ForeignKey(Candidate, on_delete=models.CASCADE)
    status = models.ForeignKey(Status, on_delete=models.SET_NULL, null=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="+")
    created_hr_company = models.ForeignKey(HRCompany, on_delete=models.SET_NULL, null=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            # common lookups by job + status
            models.Index(fields=["job_posting", "status"]),
            # queries that fetch flows for a candidate ordered by created_at
            models.Index(fields=["candidate", "created_at"]),
        ]


class CandidateActivity(models.Model):
    candidate_flow = models.ForeignKey(CandidateFlow, on_delete=models.CASCADE, related_name="activities")
    activity = models.ForeignKey(Activity, on_delete=models.SET_NULL, null=True)
    status = models.ForeignKey(Status, on_delete=models.SET_NULL, null=True)
    note = models.TextField(blank=True)
    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    performed_hr_company = models.ForeignKey(HRCompany, on_delete=models.SET_NULL, null=True)
    performed_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        # validate that if the activity has allowed_statuses configured, the chosen status is one of them
        from django.core.exceptions import ValidationError

        if self.activity and self.status:
            allowed = list(self.activity.allowed_statuses.all())
            if allowed:
                if self.status not in allowed:
                    raise ValidationError({"status": "This status is not allowed for the selected activity."})

    def save(self, *args, **kwargs):
        # call clean() to ensure validation runs across all create paths
        self.clean()
        return super().save(*args, **kwargs)


class CandidateCV(models.Model):
    candidate = models.ForeignKey(Candidate, on_delete=models.CASCADE, related_name="cvs")
    file = models.FileField(upload_to="cvs/")
    uploaded_at = models.DateTimeField(auto_now_add=True)
    # store parsed JSON results from CV parsing task (name choices flexible)
    parsed_data = models.JSONField(null=True, blank=True)

    def __str__(self):
        return f"CV {self.candidate} - {self.uploaded_at:%Y-%m-%d}"
