import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from apps.core.models import HRCompany, ClientCompany, HRUserProfile
from rest_framework_simplejwt.tokens import RefreshToken


@pytest.mark.django_db
def test_profile_endpoint_returns_user_and_hr_info():
    user = User.objects.create_user('hruser', password='pass')
    hr = HRCompany.objects.create(name='X Company')
    client_a = ClientCompany.objects.create(name='A')
    profile = HRUserProfile.objects.create(user=user, hr_company=hr)
    profile.allowed_clients.add(client_a)

    refresh = RefreshToken.for_user(user)
    access = str(refresh.access_token)

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
    resp = client.get('/api/profile/')
    assert resp.status_code == 200
    data = resp.json()
    assert data['username'] == 'hruser'
    assert data['hr_company'] == hr.id
    assert client_a.id in data['allowed_clients']
