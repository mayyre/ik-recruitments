from django.urls import include, path
from rest_framework_simplejwt.views import (TokenObtainPairView,
                                            TokenRefreshView)

from .routers import router
from .views import ProfileView

urlpatterns = [
    path("", include(router.urls)),
        path("profile/", ProfileView.as_view(), name='profile'),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]
