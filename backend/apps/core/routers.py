from rest_framework.routers import DefaultRouter

from .views import (ActivityViewSet, CandidateCVViewSet, CandidateFlowViewSet,
                    CandidateViewSet, JobPostingViewSet, StatusViewSet,
                    ClientCompanyViewSet, CandidateActivityViewSet,
                    EducationViewSet, WorkExperienceViewSet)
from .views import ReportsView
from .views import ReportsDownloadView

router = DefaultRouter()
router.register("jobs", JobPostingViewSet)
router.register("candidates", CandidateViewSet)
router.register("flows", CandidateFlowViewSet)
router.register("activities", ActivityViewSet)
router.register("statuses", StatusViewSet)
router.register("cvs", CandidateCVViewSet)
router.register("clients", ClientCompanyViewSet)
router.register("candidate-activities", CandidateActivityViewSet)
router.register("educations", EducationViewSet)
router.register("works", WorkExperienceViewSet)


urlpatterns = router.urls
from django.urls import path
urlpatterns += [
    path('reports/', ReportsView.as_view(), name='reports'),
    path('reports/download/', ReportsDownloadView.as_view(), name='reports-download'),
]
