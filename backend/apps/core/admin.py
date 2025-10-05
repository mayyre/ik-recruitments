from django.contrib import admin

from .models import (Activity, Candidate, CandidateActivity, CandidateFlow,
                     ClientCompany, Education, HRCompany, HRUserProfile,
                     JobPosting, Status, WorkExperience)

admin.site.register(HRCompany)
admin.site.register(ClientCompany)
admin.site.register(HRUserProfile)
admin.site.register(JobPosting)
admin.site.register(Candidate)
admin.site.register(Education)
admin.site.register(WorkExperience)
admin.site.register(CandidateFlow)
admin.site.register(Activity)
admin.site.register(Status)
admin.site.register(CandidateActivity)
