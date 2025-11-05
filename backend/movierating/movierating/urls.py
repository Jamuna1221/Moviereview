from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from reviews.views import MovieReviewViewSet, WatchlistViewSet, TopRatedViewSet
from authentication.views import register, verify_otp, resend_otp
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

router = DefaultRouter()
router.register(r'reviews', MovieReviewViewSet, basename='review')
router.register(r'watchlist', WatchlistViewSet, basename='watchlist')
router.register(r'top-rated', TopRatedViewSet, basename='top_rated')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/auth/register/', register, name='register'),
    path('api/auth/verify-otp/', verify_otp, name='verify_otp'),
    path('api/auth/resend-otp/', resend_otp, name='resend_otp'),
    path('api/auth/login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
