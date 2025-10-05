import logging

from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from .models import Candidate, JobPosting
from .models import ClientCompany

logger = logging.getLogger(__name__)


class JobPostingSerializer(serializers.ModelSerializer):
    close_date = serializers.DateTimeField(required=True)

    # human-readable display fields for frontend (read-only)
    client_company_display = serializers.CharField(source='client_company.name', read_only=True)
    hr_company_display = serializers.CharField(source='hr_company.name', read_only=True)

    class Meta:
        model = JobPosting
        # explicit fields: avoid accidentally accepting fields that are not model attrs
        fields = (
            "id",
            "hr_company",
            "hr_company_display",
            "client_company",
            "client_company_display",
            "code",
            "title",
            "description",
            "close_date",
            "status",
        )
        read_only_fields = ("hr_company",)

    def to_internal_value(self, data):
        """Preprocess a few user-friendly input variants:
        - allow client_company to be a name (string) or id
        - allow status like 'Open'/'Closed' (case-insensitive) and map to choices
        - accept common date format DD.MM.YYYY HH:MM and convert to ISO-like string
        """
        # make a mutable copy
        d = dict(data)

        # client_company: accept name instead of PK
        cc = d.get("client_company")
        if isinstance(cc, str):
            # try to interpret numeric string first
            if cc.isdigit():
                d["client_company"] = int(cc)
            else:
                try:
                    obj = ClientCompany.objects.filter(name__iexact=cc.strip()).first()
                    if obj:
                        d["client_company"] = obj.id
                except Exception:
                    # leave as-is and let validation fail
                    pass

        # status: map Open/Closed etc to API choices
        st = d.get("status")
        if isinstance(st, str):
            s = st.strip().lower()
            if s in ("open", "açık", "aktif", "active"):
                d["status"] = "active"
            elif s in ("closed", "kapalı", "pasif", "inactive"):
                d["status"] = "inactive"

        # close_date: accept DD.MM.YYYY HH:MM or DD.MM.YYYY HH:MM:SS
        cd = d.get("close_date")
        if isinstance(cd, str) and cd:
            import re

            m = re.match(r"^(\d{1,2})\.(\d{1,2})\.(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$", cd.strip())
            if m:
                day = m.group(1).zfill(2)
                month = m.group(2).zfill(2)
                year = m.group(3)
                hour = m.group(4).zfill(2)
                minute = m.group(5).zfill(2)
                sec = m.group(6)
                if sec:
                    sec = sec.zfill(2)
                    d["close_date"] = f"{year}-{month}-{day}T{hour}:{minute}:{sec}"
                else:
                    d["close_date"] = f"{year}-{month}-{day}T{hour}:{minute}"

        return super().to_internal_value(d)

    def create(self, validated_data):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        # superusers may set hr_company explicitly
        if user and getattr(user, "is_superuser", False):
            # If the superuser has an HR profile, prefer that HR company implicitly.
            # Otherwise require hr_company in the payload and return a clear validation error
            try:
                profile = user.hruserprofile
            except Exception:
                profile = None

            if profile and getattr(profile, 'hr_company', None):
                validated_data["hr_company"] = profile.hr_company
                return super().create(validated_data)

            if "hr_company" not in validated_data or validated_data.get("hr_company") is None:
                raise serializers.ValidationError({"hr_company": "hr_company is required when creating job postings as a superuser"})
            return super().create(validated_data)
        # Non-superusers must be HR users with a profile; otherwise deny
        if not (user and getattr(user, "is_superuser", False)):
            if not (user and hasattr(user, "hruserprofile")):
                logger.warning("Non-HR user attempted to create job posting: %s", getattr(user, "username", None))
                raise PermissionDenied("Only HR users may create job postings")

            profile = user.hruserprofile
            client = validated_data.get("client_company")
            if client not in profile.allowed_clients.all():
                logger.warning(
                    "User %s attempted to create job posting for forbidden client %s",
                    getattr(user, "username", None),
                    getattr(client, "id", None),
                )
                raise PermissionDenied("You are not allowed to create job postings for this client")
            # enforce hr_company ownership for HR users
            validated_data["hr_company"] = profile.hr_company

        return super().create(validated_data)

    def update(self, instance, validated_data):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        # superusers allowed to modify hr_company
        if user and getattr(user, "is_superuser", False):
            return super().update(instance, validated_data)

        if user and hasattr(user, "hruserprofile"):
            profile = user.hruserprofile
            client = validated_data.get("client_company")
            # if client provided, validate
            if client and client not in profile.allowed_clients.all():
                logger.warning(
                    "User %s attempted to assign forbidden client %s to job %s",
                    getattr(user, "username", None),
                    getattr(client, "id", None),
                    getattr(instance, "id", None),
                )
                raise PermissionDenied("You are not allowed to assign this client to the job posting")
            # prevent changing hr_company to a different HR for non-superusers
            validated_data["hr_company"] = profile.hr_company
        return super().update(instance, validated_data)


class CandidateSerializer(serializers.ModelSerializer):
    educations = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    works = serializers.PrimaryKeyRelatedField(many=True, read_only=True)

    class Meta:
        model = Candidate
        fields = "__all__"


class CandidateFlowSerializer(serializers.ModelSerializer):
    # include some read-only display fields for convenience on the frontend
    job_posting_display = serializers.CharField(source='job_posting.title', read_only=True)
    status_display = serializers.CharField(source='status.name', read_only=True)
    candidate_display = serializers.SerializerMethodField(read_only=True)
    # include nested recent activities and notes (read-only)
    activities = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = __import__("apps.core.models", fromlist=["CandidateFlow"]).CandidateFlow
        fields = "__all__"

    def get_candidate_display(self, obj):
        try:
            c = obj.candidate
            return f"{c.first_name} {c.last_name}"
        except Exception:
            return None

    def get_activities(self, obj):
        # return minimal activity info (id, activity_display/name, status_display/name, note, performed_at)
        out = []
        try:
            for a in obj.activities.all().order_by('-performed_at'):
                out.append({
                    'id': a.id,
                    'activity': getattr(a.activity, 'name', None),
                    'status': getattr(a.status, 'name', None),
                    'note': a.note,
                    'performed_at': a.performed_at,
                })
        except Exception:
            pass
        return out


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = __import__("apps.core.models", fromlist=["Activity"]).Activity
        fields = "__all__"


class StatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = __import__("apps.core.models", fromlist=["Status"]).Status
        fields = "__all__"


class CandidateCVSerializer(serializers.ModelSerializer):
    # access parsed_data defensively: the database schema may not yet have the column in some dev setups,
    # so avoid triggering a deferred field load which would cause a SQL error. We expose parsed_data via a
    # SerializerMethodField and read the value only if it is already present on the instance.__dict__.
    parsed_data = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = __import__("apps.core.models", fromlist=["CandidateCV"]).CandidateCV
        fields = ("id", "candidate", "file", "uploaded_at", "parsed_data")

    def get_parsed_data(self, obj):
        # If the parsed_data column doesn't exist in the DB or wasn't selected, return None instead of
        # triggering a deferred field load which would raise a ProgrammingError. This keeps read endpoints
        # safe until migrations are applied.
        try:
            if 'parsed_data' in getattr(obj, '__dict__', {}):
                return obj.__dict__.get('parsed_data')
        except Exception:
            pass
        return None


class ClientCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientCompany
        fields = ("id", "name")


class CandidateActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = __import__("apps.core.models", fromlist=["CandidateActivity"]).CandidateActivity
        fields = "__all__"


class EducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = __import__("apps.core.models", fromlist=["Education"]).Education
        fields = "__all__"


class WorkExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = __import__("apps.core.models", fromlist=["WorkExperience"]).WorkExperience
        fields = "__all__"


# now redefine CandidateSerializer with nested representations
class CandidateSerializer(serializers.ModelSerializer):
    educations = EducationSerializer(many=True, read_only=True)
    works = WorkExperienceSerializer(many=True, read_only=True)

    class Meta:
        model = Candidate
        fields = "__all__"
