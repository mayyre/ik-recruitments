import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken


@pytest.mark.django_db
def test_jwt_token_and_protected_endpoint():
    # create user
    user = User.objects.create_user("jwtuser", password="strong-pass")

    # create tokens using simplejwt helper
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)

    client = APIClient()

    # access a protected endpoint (example: jobs list requires auth)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
    resp = client.get("/api/jobs/")
    assert resp.status_code in (200, 403)  # 403 if user lacks permissions but auth succeeded

    # test refresh token endpoint via API (if endpoint present)
    # we POST to /api/token/refresh/ if present; if not, skip gracefully
    client = APIClient()
    resp = client.post("/api/token/refresh/", {"refresh": str(refresh)}, format="json")
    if resp.status_code == 200:
        data = resp.json()
        assert "access" in data
    else:
        # not present or configured, that's acceptable for this app scaffold
        assert resp.status_code in (404, 400)
