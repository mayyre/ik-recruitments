from rest_framework import permissions, viewsets
from rest_framework import filters as drf_filters
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser
from .serializers import ClientCompanySerializer
import logging

from .cv_parser import parse_cv
from .filters import JobPostingFilter
from .models import (
    Activity,
    Candidate,
    CandidateCV,
    CandidateFlow,
    JobPosting,
    Status,
    ClientCompany,
    Education,
    WorkExperience,
)
from .permissions import IsHRForClient
from .serializers import (
    ActivitySerializer,
    CandidateCVSerializer,
    CandidateFlowSerializer,
    CandidateSerializer,
    JobPostingSerializer,
    StatusSerializer,
    CandidateActivitySerializer,
    EducationSerializer,
    WorkExperienceSerializer,
)
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from django.conf import settings
from pathlib import Path
import os
from django.http import FileResponse, Http404
from django.db import IntegrityError

logger = logging.getLogger(__name__)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        data = {
            "username": user.username,
            "email": getattr(user, 'email', None),
            "is_superuser": getattr(user, 'is_superuser', False),
        }
        # try to attach HR profile info if present
        try:
            profile = user.hruserprofile
            data['hr_company'] = profile.hr_company.id if profile.hr_company else None
            data['allowed_clients'] = list(profile.allowed_clients.values_list('id', flat=True))
        except Exception:
            data['hr_company'] = None
            data['allowed_clients'] = []

        return Response(data)


class JobPostingViewSet(viewsets.ModelViewSet):
    queryset = JobPosting.objects.all()
    serializer_class = JobPostingSerializer
    permission_classes = [IsHRForClient]
    filterset_class = JobPostingFilter
    search_fields = ["code", "title"]

    def get_queryset(self):
        user = self.request.user
        # Superusers may see all job postings
        if getattr(user, 'is_superuser', False):
            return JobPosting.objects.all()

        # Object-based authorization: limit to HR user's allowed client companies if profile exists
        try:
            profile = user.hruserprofile
            return JobPosting.objects.filter(
                client_company__in=profile.allowed_clients.all(), hr_company=profile.hr_company
            )
        except Exception:
            return JobPosting.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        # Let the serializer handle assignment/validation of hr_company and client permissions.
        # Do not pass unknown model fields (created_by/created_hr_company) to serializer.save()
        try:
            job = serializer.save()
            # Log minimal info; serializer enforces hr_company for HR users
            try:
                profile = user.hruserprofile
                client = serializer.validated_data.get('client_company')
                logger.info(
                    f"JobPosting created by {user.username}",
                    extra={
                        'job_id': getattr(job, 'id', None),
                        'hr_company': getattr(profile.hr_company, 'id', None),
                        'client_company': getattr(client, 'id', client),
                    },
                )
            except Exception:
                logger.info(f"JobPosting created by {getattr(user, 'username', None)}", extra={'job_id': getattr(job, 'id', None)})
        except Exception as e:
            # Surface the exception so DRF can return a proper error response
            raise


class CandidateViewSet(viewsets.ModelViewSet):
    queryset = Candidate.objects.all()
    serializer_class = CandidateSerializer
    permission_classes = [permissions.IsAuthenticated]
    # enable search on first name, last name, email and phone
    from rest_framework import filters as drf_filters
    filter_backends = [drf_filters.SearchFilter]
    search_fields = ["first_name", "last_name", "email", "phone"]

    def perform_create(self, serializer):
        user = self.request.user
        try:
            profile = user.hruserprofile
            # Validate client_company is allowed
            client = serializer.validated_data.get("client_company")
            if client not in profile.allowed_clients.all():
                raise PermissionDenied("You are not allowed to create job postings for this client")
            serializer.save(
                created_by=user,
                created_hr_company=profile.hr_company,
                hr_company=profile.hr_company,
            )
            logger.info(f"Candidate created by {user.username}", extra={'candidate_email': serializer.validated_data.get('email')})
        except Exception:
            serializer.save(created_by=user)
            logger.info(f"Candidate created (fallback) by {user.username}", extra={'candidate_email': serializer.validated_data.get('email')})


class CandidateFlowViewSet(viewsets.ModelViewSet):
    queryset = CandidateFlow.objects.all()
    serializer_class = CandidateFlowSerializer
    permission_classes = [IsHRForClient]

    def get_queryset(self):
        user = self.request.user
        # collect filtering params early
        params = self.request.query_params
        job_code = params.get('job_code')
        job_title = params.get('job_title')
        candidate_name = params.get('candidate_name')
        candidate_email = params.get('candidate_email')
        candidate_phone = params.get('candidate_phone')
        company = params.get('company')
        school = params.get('school')

        # Superusers may see all flows
        if getattr(user, 'is_superuser', False):
            qs = CandidateFlow.objects.all()
        else:
            # restrict to HR user's allowed clients and hr_company
            try:
                profile = user.hruserprofile
                qs = CandidateFlow.objects.filter(
                    job_posting__client_company__in=profile.allowed_clients.all(), created_hr_company=profile.hr_company
                )
            except Exception:
                return CandidateFlow.objects.none()

        # apply any query filters
        if job_code:
            qs = qs.filter(job_posting__code__icontains=job_code)
        if job_title:
            qs = qs.filter(job_posting__title__icontains=job_title)
        if candidate_name:
            qs = qs.filter(
                models.Q(candidate__first_name__icontains=candidate_name) | models.Q(candidate__last_name__icontains=candidate_name)
            )
        if candidate_email:
            qs = qs.filter(candidate__email__icontains=candidate_email)
        if candidate_phone:
            qs = qs.filter(candidate__phone__icontains=candidate_phone)
        if company:
            qs = qs.filter(candidate__works__company__icontains=company).distinct()
        if school:
            qs = qs.filter(candidate__educations__school__icontains=school).distinct()

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        try:
            profile = user.hruserprofile
            serializer.save(created_by=user, created_hr_company=profile.hr_company)
            logger.info(f"CandidateFlow created by {user.username}", extra={})
        except Exception:
            serializer.save(created_by=user)
            logger.info(f"CandidateFlow created (fallback) by {user.username}", extra={})


class ActivityViewSet(viewsets.ModelViewSet):
    queryset = Activity.objects.all()
    serializer_class = ActivitySerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        try:
            profile = user.hruserprofile
            activity = serializer.save(created_by=user, created_hr_company=profile.hr_company)
            logger.info(f"Activity created by {user.username}", extra={'activity_id': getattr(activity, 'id', None)})
        except Exception:
            activity = serializer.save(created_by=user)
            logger.info(f"Activity created (fallback) by {user.username}", extra={'activity_id': getattr(activity, 'id', None)})


class StatusViewSet(viewsets.ModelViewSet):
    queryset = Status.objects.all()
    serializer_class = StatusSerializer
    permission_classes = [permissions.IsAuthenticated]


class CandidateActivityViewSet(viewsets.ModelViewSet):
    queryset = __import__("apps.core.models", fromlist=["CandidateActivity"]).CandidateActivity.objects.all()
    serializer_class = CandidateActivitySerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        try:
            profile = user.hruserprofile
            serializer.save(performed_by=user, performed_hr_company=profile.hr_company)
            logger.info(f"CandidateActivity created by {user.username}", extra={'performed_by': user.username})
        except Exception:
            serializer.save(performed_by=user)
            logger.info(f"CandidateActivity created (fallback) by {user.username}")


class EducationViewSet(viewsets.ModelViewSet):
    queryset = __import__("apps.core.models", fromlist=["Education"]).Education.objects.all()
    serializer_class = EducationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save()


class WorkExperienceViewSet(viewsets.ModelViewSet):
    queryset = __import__("apps.core.models", fromlist=["WorkExperience"]).WorkExperience.objects.all()
    serializer_class = WorkExperienceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save()


class CandidateCVViewSet(viewsets.ModelViewSet):
    # In some development environments the parsed_data column may be missing (migrations not applied).
    # Compute the queryset at request time so we do not touch the DB during module import.
    # If the full column set can't be selected, fall back to a limited queryset.
    serializer_class = CandidateCVSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser]

    # Provide a safe default queryset for DRF router registration (no DB hit).
    queryset = CandidateCV.objects.none()

    def get_queryset(self):
        try:
            return CandidateCV.objects.all()
        except Exception:
            # e.g. ProgrammingError if parsed_data column missing; limit selected fields
            return CandidateCV.objects.only('id', 'candidate', 'file', 'uploaded_at')
    # bulk upload endpoint

    # bulk upload endpoint
    @action(detail=False, methods=["post"], url_path="bulk_upload")
    def bulk_upload(self, request, *args, **kwargs):
        files = request.FILES.getlist("files")
        candidate_id = request.data.get("candidate")
        if not candidate_id:
            return Response({"detail": "Missing 'candidate' parameter (candidate id is required)"}, status=400)
        created = []
        from .models import CandidateCV
        from .tasks import parse_and_update_candidate_cv

        for f in files:
            try:
                cv = CandidateCV.objects.create(candidate_id=candidate_id, file=f)
            except IntegrityError as e:
                # likely missing/invalid candidate_id or file issues; return a clear error instead of 500
                return Response({"detail": str(e)}, status=400)
            created.append(cv.id)
            # enqueue background parse
            try:
                parse_and_update_candidate_cv.delay(cv.id)
            except Exception:
                # fallback to synchronous
                parse_and_update_candidate_cv(cv.id)

        # avoid using 'created' as an extra key because LogRecord already has a 'created' attribute
        logger.info(
            f"CV bulk upload by {request.user.username if request.user.is_authenticated else 'anonymous'}",
            extra={'created_ids': created},
        )
        return Response({"created": created})

    def perform_create(self, serializer):
        # attach uploader info if available
        try:
            cv = serializer.save()
            # attempt to parse uploaded file and update candidate
            try:
                path = cv.file.path
                parsed = parse_cv(path)
                if parsed and cv.candidate:
                    changed = False
                    cand = cv.candidate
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
            except Exception:
                # non-fatal: parsing failures shouldn't break upload
                pass
            logger.info(f"CV uploaded by {getattr(request, 'user', None)}", extra={'cv_id': getattr(cv, 'id', None), 'candidate_id': getattr(cv.candidate, 'id', None)})
        except Exception:
            cv = serializer.save()
            try:
                path = cv.file.path
                parse_cv(path)
            except Exception:
                pass
            logger.info(f"CV uploaded (fallback)", extra={'cv_id': getattr(cv, 'id', None)})

class ClientCompanyViewSet(viewsets.ModelViewSet):
    """API for client companies used by frontend selectors.

    Switched to full ModelViewSet to allow creating/updating/deleting companies
    from the frontend. Access is restricted by `get_queryset` for non-superusers.
    """
    serializer_class = ClientCompanySerializer
    queryset = ClientCompany.objects.all().order_by("name")
    permission_classes = [IsAuthenticated]
    # enable simple name search via ?search=foo
    filter_backends = [drf_filters.SearchFilter]
    search_fields = ["name"]

    def perform_create(self, serializer):
        # simple create; don't attach extra fields here. Permissions are handled
        # via `permission_classes` and `get_queryset` filtering for visibility.
        company = serializer.save()
        logger.info(f"ClientCompany created by {getattr(self.request.user, 'username', None)}", extra={'company_id': getattr(company, 'id', None)})

    def get_queryset(self):
        qs = super().get_queryset()
        # Non-superusers see only allowed clients if they have an HR profile
        user = self.request.user
        if user.is_anonymous or user.is_superuser:
            return qs
        try:
            hr_profile = user.hruserprofile
        except Exception:
            return ClientCompany.objects.none()
        allowed = hr_profile.allowed_clients.all()
        return qs.filter(id__in=[c.id for c in allowed])


class ReportsView(APIView):
    """Simple endpoint to list generated report files in the reports directory."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reports_dir = Path(settings.BASE_DIR) / 'reports'
        if not reports_dir.exists():
            return Response({'files': []})
        files = []
        for f in sorted(os.listdir(reports_dir)):
            # only include known extensions
            if f.lower().endswith(('.pdf', '.txt')):
                files.append(f)
        return Response({'files': files})


class ReportsDownloadView(APIView):
    """Securely serve a report file from the reports directory.

    Query param: name=<filename>
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        name = request.query_params.get('name')
        if not name:
            return Response({'detail': 'Missing file name'}, status=400)

        # prevent path traversal
        if os.path.basename(name) != name:
            raise Http404()

        reports_dir = Path(settings.BASE_DIR) / 'reports'
        file_path = reports_dir / name
        if not file_path.exists() or not file_path.is_file():
            raise Http404()

        # TODO: further permission checks could go here (e.g., only certain HR users can download certain reports)
        try:
            response = FileResponse(open(file_path, 'rb'), as_attachment=True, filename=name)
            return response
        except Exception:
            raise Http404()
