from django.shortcuts import render
from rest_framework import status, views, permissions
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.conf import settings
from google.oauth2 import id_token
from google.auth.transport import requests
from .serializers import UserSerializer, GoogleAuthSerializer, VerificationCodeSerializer, VerifyCodeSerializer, RegisterWithVerificationSerializer
from .models import User, GoogleAuth, VerificationCode
from mongoengine.errors import NotUniqueError, DoesNotExist
import requests
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
import socket
import dns.resolver
import os
import time
import random
import string
from django.core.mail import send_mail
import datetime
from django.core.mail import get_connection
from django.core.mail.message import EmailMessage
from django.http import HttpResponse

class RegisterView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            try:
                user = serializer.save()
                refresh = RefreshToken.for_user(user)
                return Response({
                    'user': UserSerializer(user).data,
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }, status=status.HTTP_201_CREATED)
            except NotUniqueError:
                return Response({'error': '邮箱已注册 / Email already registered'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LoginView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        
        print(f"Attempting login: email={email}, password length={len(password) if password else 0}")

        try:
            user = User.objects.get(email=email)
            print(f"User found: {user.email}, User ID: {user.id}")
            
            # Check password
            password_correct = user.check_password(password)
            print(f"Password verification result: {password_correct}")
            
            if not password_correct:
                return Response({'error': '密码错误 / Incorrect password'}, status=status.HTTP_400_BAD_REQUEST)

            # Get user's subscription status
            from apps.subscription.models import Subscription
            active_subscription = Subscription.objects(
                user=user, 
                status='active',
                current_period_end__gt=datetime.datetime.utcnow()
            ).first()

            refresh = RefreshToken.for_user(user)
            return Response({
                'user': {
                    'id': str(user.id),
                    'email': user.email,
                    'username': user.username,
                    'is_verified': user.is_verified,
                    'avatar_url': user.avatar_url,
                    'display_name': user.display_name,
                    'is_premium': bool(active_subscription)  # Add subscription status
                },
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            })
        except DoesNotExist:
            print(f"User not found: {email}")
            return Response({'error': '用户不存在 / User not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"Error during login: {str(e)}")
            import traceback
            print(f"Error stack: {traceback.format_exc()}")
            return Response({'error': f'登录失败 / Login failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GoogleLoginView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        print("Received Google login request")
        code = request.data.get('code')
        redirect_uri = request.data.get('redirect_uri')
        print(f"Authorization code: {code[:10]}...")  # Print only the first 10 characters
        print(f"Redirect URI: {redirect_uri}")

        if not code:
            return Response({'error': '缺少授权码 / Authorization code is required'}, 
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Use authorization code to get access token
            token_url = 'https://oauth2.googleapis.com/token'
            token_data = {
                'code': code,
                'client_id': settings.GOOGLE_OAUTH2_CLIENT_ID,
                'client_secret': settings.GOOGLE_OAUTH2_CLIENT_SECRET,
                'redirect_uri': redirect_uri,
                'grant_type': 'authorization_code'
            }
            
            print("Google OAuth2 configuration:")
            print(f"Client ID: {settings.GOOGLE_OAUTH2_CLIENT_ID}")
            print(f"Client Secret: {settings.GOOGLE_OAUTH2_CLIENT_SECRET[:5]}...")
            print(f"Full request data: {token_data}")
            
            print("Sending token request to Google...")
            try:
                # Set request headers
                headers = {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36'
                }
                print(f"Headers: {headers}")
                
                # Use session for request to handle connection better
                session = requests.Session()
                session.headers.update(headers)
                
                # Configure session
                session.verify = True
                
                # Configure retry strategy
                from requests.adapters import HTTPAdapter
                from urllib3.util.retry import Retry
                
                retry_strategy = Retry(
                    total=3,  # Max retries 3 times
                    backoff_factor=1,  # Retry interval
                    status_forcelist=[429, 500, 502, 503, 504],  # HTTP status codes to retry
                )
                adapter = HTTPAdapter(max_retries=retry_strategy)
                session.mount("https://", adapter)
                session.mount("http://", adapter)
                
                print("Starting request...")
                print(f"Request URL: {token_url}")
                print(f"Request data: {token_data}")
                
                try:
                    # First test proxy connection
                    print("Testing proxy connection...")
                    test_response = session.get('https://www.google.com', timeout=5)
                    print(f"Proxy connection test successful, status code: {test_response.status_code}")
                except Exception as e:
                    print(f"Proxy connection test failed: {str(e)}")
                    return Response({
                        'error': 'Proxy Connection Error',
                        'details': 'Unable to connect to Google server through proxy, please check proxy settings'
                    }, status=status.HTTP_502_BAD_GATEWAY)
                
                # Send token request
                print("Sending token request...")
                token_response = session.post(
                    token_url, 
                    data=token_data, 
                    timeout=(30, 30),  # (connect timeout, read timeout)
                    allow_redirects=True
                )
                print("Request sent, waiting for response...")
                
                print(f"Google response status code: {token_response.status_code}")
                print(f"Google response headers: {dict(token_response.headers)}")
                
                try:
                    response_json = token_response.json()
                    print(f"Google response content: {response_json}")
                    if 'error' in response_json:
                        error_msg = response_json.get('error_description', response_json['error'])
                        print(f"Google returned error: {error_msg}")
                        return Response({
                            'error': 'Google OAuth Error',
                            'details': error_msg
                        }, status=status.HTTP_400_BAD_REQUEST)
                except ValueError as json_error:
                    print(f"Failed to parse JSON response: {str(json_error)}")
                    print(f"Original response content: {token_response.text}")
                    if token_response.status_code != 200:
                        print(f"HTTP error status code: {token_response.status_code}")
                        return Response({
                            'error': 'HTTP Error',
                            'details': f'Server returned error status code: {token_response.status_code}'
                        }, status=status.HTTP_400_BAD_REQUEST)
                    return Response({
                        'error': 'Invalid JSON Response',
                        'details': 'Server returned invalid response format'
                    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
                token_response.raise_for_status()
                token_info = response_json
                print("Successfully received token response")
                
            except requests.exceptions.Timeout:
                print("Request to Google timed out")
                return Response({
                    'error': 'Google OAuth Timeout',
                    'details': 'Connection to Google server timed out, please try again'
                }, status=status.HTTP_504_GATEWAY_TIMEOUT)
            except requests.exceptions.SSLError as ssl_error:
                print(f"SSL error: {str(ssl_error)}")
                return Response({
                    'error': 'SSL Error',
                    'details': 'Failed to establish secure connection to Google server'
                }, status=status.HTTP_502_BAD_GATEWAY)
            except requests.exceptions.ConnectionError as conn_error:
                print(f"Connection error: {str(conn_error)}")
                return Response({
                    'error': 'Connection Error',
                    'details': 'Unable to connect to Google server'
                }, status=status.HTTP_502_BAD_GATEWAY)
            except requests.exceptions.RequestException as e:
                print(f"Request to Google failed: {str(e)}")
                print(f"Error type: {type(e)}")
                if hasattr(e, 'response'):
                    print(f"Response status code: {e.response.status_code}")
                    print(f"Response headers: {dict(e.response.headers)}")
                    print(f"Response content: {e.response.text}")
                return Response({
                    'error': 'Google OAuth Error',
                    'details': str(e)
                }, status=status.HTTP_400_BAD_REQUEST)

            if 'id_token' not in token_info:
                print(f"Error: id_token field not found in response. Full response: {token_info}")
                return Response({'error': 'Invalid response from Google'}, 
                              status=status.HTTP_400_BAD_REQUEST)

            # Verify ID token
            print("Starting ID token verification...")
            try:
                print(f"Preparing to verify token, length: {len(token_info['id_token'])}")
                print("Using client_id:", settings.GOOGLE_OAUTH2_CLIENT_ID)
                
                # Create request object
                request = google_requests.Request(session=session)  # Use already configured session
                print("Request object created")
                
                try:
                    idinfo = id_token.verify_oauth2_token(
                        token_info['id_token'],
                        request,
                        settings.GOOGLE_OAUTH2_CLIENT_ID,
                        clock_skew_in_seconds=60,  # Increase clock skew tolerance
                    )
                    
                    # Verify token is not expired
                    if idinfo.get('exp', 0) < time.time():
                        raise ValueError('Token has expired')
                    
                    # Verify audience
                    if idinfo.get('aud') != settings.GOOGLE_OAUTH2_CLIENT_ID:
                        raise ValueError('Wrong audience')
                    
                    # Verify issuer
                    if idinfo.get('iss') not in ['accounts.google.com', 'https://accounts.google.com']:
                        raise ValueError('Wrong issuer')
                    
                    print("ID token verification successful")
                    print(f"Verified user information: {idinfo}")
                    
                    # Extract user information
                    google_id = idinfo['sub']
                    email = idinfo['email']
                    name = idinfo.get('name', '').replace(' ', '')  # Remove spaces from name
                    picture = idinfo.get('picture')
                    
                    print(f"Google user information: email={email}, name={name}, picture={picture}")
                    
                    try:
                        # First check if there is a user with the same google_id
                        existing_user = User.objects.filter(google_id=google_id).first()
                        if existing_user:
                            print(f"Found user with same google_id: {existing_user.email}")
                            user = existing_user
                            # Update user information
                            if picture and user.avatar_url != picture:
                                user.avatar_url = picture
                                user.save()
                        else:
                            # If there is no user with the same google_id, check if there is a user with the same email
                            try:
                                user = User.objects.get(email=email)
                                print(f"Found existing user with same email: {email}")
                                # Update user's google_id
                                user.google_id = google_id
                                user.save()
                            except DoesNotExist:
                                print(f"Creating new user: {email}")
                                # Create new user
                                user = User(
                                    username=email.split('@')[0],
                                    email=email,
                                    display_name=name,
                                    avatar_url=picture,
                                    is_verified=True,
                                    google_id=google_id
                                )
                                user.set_password(''.join(random.choices(string.ascii_letters + string.digits, k=16)))
                                user.save()
                                print("New user created successfully")
                        
                        print("Creating new Google Auth record")
                        # Create new Google Auth record
                        google_auth = GoogleAuth(
                            user=user,
                            google_id=google_id,
                            email=email,
                            avatar_url=picture,
                            refresh_token=token_info.get('refresh_token')
                        )
                        try:
                            google_auth.save()
                            print("Google Auth record created successfully")
                        except NotUniqueError:
                            # If duplicate found during saving, get existing record
                            google_auth = GoogleAuth.objects.get(google_id=google_id)
                            print("Found existing Google Auth record")
                    
                    except DoesNotExist:
                        print("No existing Google Auth record found, creating new user...")
                        # If Google Auth record does not exist, check if there is a user with the same email
                        try:
                            user = User.objects.get(email=email)
                            print(f"Found existing user with same email: {email}")
                        except DoesNotExist:
                            print(f"Creating new user: {email}")
                            # Create new user
                            user = User(
                                username=email.split('@')[0],
                                email=email,
                                display_name=name,
                                avatar_url=picture,
                                is_verified=True
                            )
                            user.set_password(''.join(random.choices(string.ascii_letters + string.digits, k=16)))
                            user.save()
                            print("New user created successfully")
                        
                        print("Creating new Google Auth record")
                        # Create new Google Auth record
                        google_auth = GoogleAuth(
                            user=user,
                            google_id=google_id,
                            email=email,
                            avatar_url=picture,
                            refresh_token=token_info.get('refresh_token')  # Save refresh_token
                        )
                        google_auth.save()
                        print("Google Auth record created successfully")
                    
                    # Generate JWT token
                    print("Generating JWT token")
                    refresh = RefreshToken.for_user(user)
                    print("Login process completed")
                    
                    return Response({
                        'user': UserSerializer(user).data,
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    })
                except ValueError as verify_error:
                    print(f"Specific error in verification process: {str(verify_error)}")
                    print(f"Error type: {type(verify_error)}")
                    return Response({
                        'error': 'Token Validation Error',
                        'details': str(verify_error)
                    }, status=status.HTTP_400_BAD_REQUEST)
                except Exception as verify_error:
                    print(f"Other error in verification process: {str(verify_error)}")
                    print(f"Error type: {type(verify_error)}")
                    raise
                
            except Exception as e:
                print(f"Error in ID token verification process: {str(e)}")
                print(f"Error type: {type(e)}")
                return Response({
                    'error': 'Token Verification Failed',
                    'details': str(e)
                }, status=status.HTTP_400_BAD_REQUEST)
        except requests.exceptions.RequestException as e:
            print(f"Failed to obtain access token: {str(e)}")
            print(f"Error details: {e.response.text if hasattr(e, 'response') else 'No response'}")
            return Response({
                'error': 'Failed to obtain access token',
                'details': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
        except ValueError as e:
            print(f"ID token verification failed: {str(e)}")
            return Response({
                'error': 'Invalid token',
                'details': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            print(f"Unexpected error occurred: {str(e)}")
            print(f"Error type: {type(e)}")
            import traceback
            print(f"Error stack: {traceback.format_exc()}")
            return Response({
                'error': 'Login process encountered error',
                'details': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SendVerificationCodeView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def generate_code(self):
        """Generate a 6-digit verification code"""
        return ''.join(random.choices(string.digits, k=6))

    def post(self, request):
        # Disable SSL verification in development environment
        if settings.DEBUG:
            import ssl
            ssl._create_default_https_context = ssl._create_unverified_context
        
        serializer = VerificationCodeSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            
            # Check if there is an unexpired verification code
            existing_code = VerificationCode.objects.filter(
                email=email,
                expires_at__gt=datetime.datetime.utcnow(),
                is_used=False
            ).first()
            
            if existing_code:
                time_diff = (existing_code.expires_at - datetime.datetime.utcnow()).total_seconds()
                if time_diff > 540:  # 9 minutes
                    return Response(
                        {'error': f'Please wait {int(time_diff-540)} seconds before requesting a new code'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

            code = self.generate_code()
            
            try:
                # Create SMTP connection
                import smtplib
                smtp = smtplib.SMTP_SSL(settings.EMAIL_HOST, settings.EMAIL_PORT, timeout=5)
                smtp.login(settings.EMAIL_HOST_USER, settings.EMAIL_HOST_PASSWORD)
                
                # Create email content
                from email.mime.text import MIMEText
                from email.header import Header
                
                message = MIMEText(f'Your verification code is: {code}. Valid for 10 minutes.', 'plain', 'utf-8')
                message['Subject'] = Header('Verification Code - Chinese Idioms Learning Platform', 'utf-8')
                message['From'] = settings.DEFAULT_FROM_EMAIL
                message['To'] = email
                
                # Send email
                smtp.sendmail(settings.DEFAULT_FROM_EMAIL, [email], message.as_string())
                smtp.quit()
                
                # Save verification code
                VerificationCode(
                    email=email,
                    code=code
                ).save()
                
                return Response({'message': 'Verification code sent'})
            except Exception as e:
                print(f"Error sending email: {str(e)}")
                print(f"Error type: {type(e)}")
                import traceback
                print(f"Error stack: {traceback.format_exc()}")
                
                # Return user-friendly error message
                error_message = 'Failed to send verification code'
                if settings.DEBUG:
                    error_message = f'{error_message}: {str(e)}'
                
                return Response(
                    {'error': error_message},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class VerifyCodeView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        action = request.data.get('action', 'verify')  # Add action parameter to distinguish different operations
        
        print(f"Verification code verification: email={email}, code={code}, action={action}")
        
        verification = VerificationCode.objects.filter(
            email=email,
            code=code,
            is_used=False,
            expires_at__gt=datetime.datetime.utcnow()
        ).first()
        
        if not verification:
            return Response(
                {'error': 'Invalid or expired verification code'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Only mark verification code as used when registering
        if action == 'register':
            verification.is_used = True
            verification.save()
        
        return Response({'message': 'Verification successful'})

class RegisterWithVerificationView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = RegisterWithVerificationSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            code = serializer.validated_data['code']
            
            # Verify verification code
            verification = VerificationCode.objects.filter(
                email=email,
                code=code,
                is_used=False,
                expires_at__gt=datetime.datetime.utcnow()
            ).first()
            
            if not verification:
                return Response(
                    {'error': 'Invalid or expired verification code'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                # Check if email is already registered
                if User.objects.filter(email=email).first():
                    return Response(
                        {'error': 'Email already registered'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Create user
                username = serializer.validated_data['username']
                user = User(
                    email=email,
                    username=username,
                    display_name=username,  # Use username as default display name
                    is_verified=True,  # Passed email verification
                    is_active=True,
                    created_at=datetime.datetime.now(),
                    updated_at=datetime.datetime.now()
                )
                user.set_password(serializer.validated_data['password'])
                user.save()
                
                print(f"New user created successfully: {user.email}, ID: {user.id}")
                
                # Mark verification code as used
                verification.is_used = True
                verification.save()
                
                # Generate token
                refresh = RefreshToken.for_user(user)
                
                return Response({
                    'user': UserSerializer(user).data,
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }, status=status.HTTP_201_CREATED)
            except NotUniqueError as e:
                print(f"Failed to create user - Duplicate error: {str(e)}")
                return Response(
                    {'error': 'Email already registered'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            except Exception as e:
                print(f"Failed to create user: {str(e)}")
                print(f"Error type: {type(e)}")
                import traceback
                print(f"Error stack: {traceback.format_exc()}")
                return Response(
                    {'error': 'Registration failed, please try again later'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class CheckGoogleAuthView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        try:
            # Get token from request headers
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return Response({'success': False, 'error': 'No token provided'}, 
                              status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(' ')[1]
            
            # Decode token to get user information
            try:
                decoded_token = RefreshToken(token)
                user_id = decoded_token['user_id']
            except Exception as e:
                return Response({'success': False, 'error': 'Invalid token'}, 
                              status=status.HTTP_401_UNAUTHORIZED)

            # Find user
            try:
                user = User.objects.get(id=user_id)
            except User.DoesNotExist:
                return Response({'success': False, 'error': 'User not found'}, 
                              status=status.HTTP_404_NOT_FOUND)

            # Find user's Google authorization record
            try:
                google_auth = GoogleAuth.objects.get(user=user)
            except GoogleAuth.DoesNotExist:
                return Response({'success': False, 'error': 'No Google auth record found'}, 
                              status=status.HTTP_404_NOT_FOUND)

            if not google_auth.refresh_token:
                return Response({'success': False, 'error': 'No refresh token found'}, 
                              status=status.HTTP_401_UNAUTHORIZED)

            # Use refresh_token to get new access_token
            token_url = 'https://oauth2.googleapis.com/token'
            token_data = {
                'client_id': settings.GOOGLE_OAUTH2_CLIENT_ID,
                'client_secret': settings.GOOGLE_OAUTH2_CLIENT_SECRET,
                'refresh_token': google_auth.refresh_token,
                'grant_type': 'refresh_token'
            }

            response = requests.post(token_url, data=token_data)
            if response.status_code != 200:
                return Response({'success': False, 'error': 'Failed to refresh token'}, 
                              status=status.HTTP_401_UNAUTHORIZED)

            # Generate new JWT token
            refresh = RefreshToken.for_user(user)
            
            return Response({
                'success': True,
                'user': UserSerializer(user).data,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            })

        except Exception as e:
            return Response({'success': False, 'error': str(e)}, 
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ProxyImageView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def options(self, request, *args, **kwargs):
        response = HttpResponse()
        response['Access-Control-Allow-Origin'] = '*'
        response['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
        response['Access-Control-Allow-Headers'] = '*'
        response['Access-Control-Max-Age'] = '86400'  # 24 hours
        return response

    def get(self, request):
        url = request.GET.get('url')
        if not url:
            return Response({'error': 'URL parameter is required'}, 
                          status=status.HTTP_400_BAD_REQUEST)
            
        try:
            # Set timeout and retry
            session = requests.Session()
            session.max_redirects = 5
            
            response = session.get(
                url,
                timeout=10,
                headers={
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                },
                stream=True
            )
            
            if response.status_code != 200:
                return Response({'error': f'Failed to fetch image: {response.status_code}'}, 
                              status=status.HTTP_502_BAD_GATEWAY)
                
            # Get content type
            content_type = response.headers.get('content-type', 'image/jpeg')
            
            # Create streaming response
            django_response = HttpResponse(
                response.iter_content(chunk_size=8192),
                content_type=content_type
            )
            
            # Set security and caching headers
            django_response['Cache-Control'] = 'public, max-age=86400'
            django_response['Access-Control-Allow-Origin'] = '*'
            django_response['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
            django_response['Access-Control-Allow-Headers'] = '*'
            django_response['Access-Control-Max-Age'] = '86400'
            django_response['Cross-Origin-Resource-Policy'] = 'cross-origin'
            django_response['Content-Security-Policy'] = "default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval' https: http:;"
            django_response['X-Content-Type-Options'] = 'nosniff'
            
            return django_response
            
        except requests.RequestException as e:
            return Response({'error': str(e)}, 
                          status=status.HTTP_502_BAD_GATEWAY)

class ResetPasswordView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        new_password = request.data.get('new_password')
        
        print(f"Attempting to reset password: email={email}, code={code}, new_password length={len(new_password) if new_password else 0}")
        
        # Verify verification code
        verification = VerificationCode.objects.filter(
            email=email,
            code=code,
            is_used=False,
            expires_at__gt=datetime.datetime.utcnow()
        ).first()
        
        if not verification:
            return Response(
                {'error': 'Invalid or expired verification code'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            # Find user
            user = User.objects.get(email=email)
            
            # Set new password
            user.set_password(new_password)
            user.save()
            
            # Mark verification code as used
            verification.is_used = True
            verification.save()
            
            return Response({'message': 'Password reset successful'})
        except DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            print(f"Password reset failed: {str(e)}")
            import traceback
            print(f"Error stack: {traceback.format_exc()}")
            return Response(
                {'error': 'Password reset failed, please try again later'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
