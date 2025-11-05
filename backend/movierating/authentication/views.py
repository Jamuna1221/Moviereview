from datetime import timedelta
import random

from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import EmailOTP


def _generate_otp() -> str:
    return f"{random.randint(0, 999999):06d}"


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    username = request.data.get('username')
    email = request.data.get('email')
    password = request.data.get('password')

    if not username or not password or not email:
        return Response(
            {'error': 'Username, email, and password are required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(username=username).exists():
        return Response({'error': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email=email).exists():
        return Response({'error': 'Email already exists'}, status=status.HTTP_400_BAD_REQUEST)

    # Create user inactive until email is verified
    user = User.objects.create_user(username=username, email=email, password=password)
    user.is_active = False
    user.save()

    # Create and send OTP
    code = _generate_otp()
    otp = EmailOTP.objects.create(
        user=user,
        code=code,
        expires_at=timezone.now() + timedelta(minutes=10),
    )

    send_mail(
        subject='Your verification code',
        message=f'Your OTP code is {otp.code}. It expires in 10 minutes.',
        from_email=None,  # uses DEFAULT_FROM_EMAIL
        recipient_list=[email],
        fail_silently=False,
    )

    return Response(
        {'message': 'Registration successful. OTP sent to email. Please verify to activate your account.'},
        status=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    email = request.data.get('email')
    username = request.data.get('username')
    code = request.data.get('code')

    if not code or (not email and not username):
        return Response({'error': 'Provide code and email or username'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = (
            User.objects.get(email=email) if email else User.objects.get(username=username)
        )
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    otp = (
        EmailOTP.objects.filter(user=user, code=code, is_used=False)
        .order_by('-created_at')
        .first()
    )
    if not otp:
        return Response({'error': 'Invalid code'}, status=status.HTTP_400_BAD_REQUEST)
    if otp.is_expired:
        return Response({'error': 'Code expired'}, status=status.HTTP_400_BAD_REQUEST)

    # Mark used and activate user
    otp.is_used = True
    otp.save(update_fields=['is_used'])
    if not user.is_active:
        user.is_active = True
        user.save(update_fields=['is_active'])

    refresh = RefreshToken.for_user(user)
    return Response(
        {
            'message': 'Email verified successfully',
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {'id': user.id, 'username': user.username, 'email': user.email},
        }
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def resend_otp(request):
    email = request.data.get('email')
    username = request.data.get('username')

    if not email and not username:
        return Response({'error': 'Provide email or username'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = (
            User.objects.get(email=email) if email else User.objects.get(username=username)
        )
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    code = _generate_otp()
    otp = EmailOTP.objects.create(
        user=user, code=code, expires_at=timezone.now() + timedelta(minutes=10)
    )

    send_mail(
        subject='Your verification code',
        message=f'Your OTP code is {otp.code}. It expires in 10 minutes.',
        from_email=None,  # uses DEFAULT_FROM_EMAIL
        recipient_list=[user.email],
        fail_silently=False,
    )

    return Response({'message': 'OTP resent to email'}, status=status.HTTP_200_OK)
