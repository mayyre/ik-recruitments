import logging

from rest_framework import permissions

logger = logging.getLogger(__name__)


class IsHRForClient(permissions.BasePermission):
    """Object-level permission to allow HR users to operate only on allowed client companies."""

    def has_permission(self, request, view):
        # Require authentication
        user = request.user
        if not (user and user.is_authenticated):
            logger.info("Anonymous or unauthenticated request blocked: %s %s", request.method, request.path)
            return False
        # allow superusers
        if getattr(user, "is_superuser", False):
            return True
        # otherwise ensure HR profile exists
        ok = hasattr(user, "hruserprofile")
        if not ok:
            logger.warning("User without HR profile attempted access: %s", getattr(user, "username", None))
        return ok

    def has_object_permission(self, request, view, obj):
        # If object has client_company attribute, check it's in user's allowed clients
        user = request.user
        if getattr(user, "is_superuser", False):
            return True
        try:
            profile = user.hruserprofile
        except Exception:
            logger.warning("User without HR profile attempted object access: %s", getattr(user, "username", None))
            return False
        allowed = profile.allowed_clients.all()
        # CandidateFlow does not have client_company directly; derive from related job_posting
        client = getattr(obj, 'client_company', None)
        if client is None and hasattr(obj, 'job_posting'):
            try:
                client = getattr(obj.job_posting, 'client_company', None)
            except Exception:
                client = None

        if client is None:
            logger.info("Object %s has no client_company, denying access", getattr(obj, "pk", None))
            return False

        # hr_company may be on the object as created_hr_company, or on the related job_posting/flow
        obj_hr = getattr(obj, 'hr_company', None) or getattr(obj, 'created_hr_company', None)
        if obj_hr is None and hasattr(obj, 'job_posting'):
            try:
                obj_hr = getattr(obj.job_posting, 'hr_company', None)
            except Exception:
                obj_hr = None

        ok = (client in allowed) and (obj_hr == profile.hr_company)
        if not ok:
            logger.info(
                "Access denied for user %s to object %s; client not allowed or hr mismatch",
                getattr(user, "username", None),
                getattr(obj, "pk", None),
            )
        return ok
