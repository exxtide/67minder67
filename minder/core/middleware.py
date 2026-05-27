import jwt
from django.conf import settings
from django.contrib.auth import get_user_model

User = get_user_model()


class JWTAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Skip for static files
        if request.path.startswith('/static/'):
            return self.get_response(request)

        auth_header = request.headers.get('Authorization', '')
        if auth_header.startswith('Bearer '):
            token = auth_header[7:]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
                user_id = payload.get('user_id')
                if user_id:
                    try:
                        request.user = User.objects.get(pk=user_id)
                        request.jwt_authenticated = True
                    except User.DoesNotExist:
                        request.jwt_error = 'User not found'
            except jwt.ExpiredSignatureError:
                request.jwt_error = 'Token expired'
            except jwt.InvalidTokenError:
                request.jwt_error = 'Invalid token'

        if not hasattr(request, 'jwt_authenticated'):
            request.jwt_authenticated = False

        response = self.get_response(request)
        return response
