import json
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login as django_login, logout as django_logout
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Q
from .forms import RegisterForm, LoginForm
from .utils import generate_jwt_token, verify_jwt_token
from .models import Note, NoteLink, UserProfile


def jwt_required(view_func):
    """Decorator that checks either session auth or JWT token."""
    def wrapper(request, *args, **kwargs):
        if request.user.is_authenticated:
            return view_func(request, *args, **kwargs)

        auth_header = request.headers.get('Authorization', '')
        if auth_header.startswith('Bearer '):
            token = auth_header[7:]
            payload = verify_jwt_token(token)
            if payload:
                try:
                    request.user = User.objects.get(pk=payload['user_id'])
                    return view_func(request, *args, **kwargs)
                except User.DoesNotExist:
                    pass

        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'error': 'Authentication required'}, status=401)
        return redirect('login')
    return wrapper


# ==================== PAGES ====================

def index(request):
    """Landing page."""
    return render(request, 'core/index.html')


def login_page(request):
    """Login page template."""
    if request.user.is_authenticated:
        return redirect('database')
    return render(request, 'core/login.html')


def register_page(request):
    """Register page template."""
    if request.user.is_authenticated:
        return redirect('database')
    return render(request, 'core/register.html')


@jwt_required
def account_page(request):
    """User account page."""
    profile, _ = UserProfile.objects.get_or_create(user=request.user)
    context = {
        'username': request.user.username,
        'email': request.user.email,
        'date_joined': request.user.date_joined,
        'bio': profile.bio,
        'avatar': profile.avatar,
        'notes_count': request.user.notes.filter(is_archived=False).count(),
    }
    return render(request, 'core/account.html', context)


@jwt_required
def database_page(request):
    """Main database/Obsidian-like page."""
    notes = request.user.notes.filter(is_archived=False)
    context = {
        'notes': notes,
        'notes_json': json.dumps([{'id': n.id, 'title': n.title, 'slug': n.slug} for n in notes]),
    }
    return render(request, 'core/database.html', context)


@jwt_required
def note_detail_page(request, slug):
    """Individual note view."""
    note = get_object_or_404(Note, owner=request.user, slug=slug)
    backlinks = note.get_backlinks()
    linked_notes = note.get_linked_notes()

    context = {
        'note': note,
        'backlinks': backlinks,
        'linked_notes': linked_notes,
        'content_json': json.dumps(note.content),
    }
    return render(request, 'core/note_detail.html', context)


@jwt_required
def dashboard_page(request):
    """Dashboard with statistics."""
    notes = request.user.notes.filter(is_archived=False)
    recent_notes = notes.order_by('-updated_at')[:5]
    pinned_notes = notes.filter(is_pinned=True)
    total_notes = notes.count()
    total_links = NoteLink.objects.filter(from_note__owner=request.user).count()

    context = {
        'recent_notes': recent_notes,
        'pinned_notes': pinned_notes,
        'total_notes': total_notes,
        'total_links': total_links,
    }
    return render(request, 'core/dashboard.html', context)


# ==================== API ====================

@csrf_exempt
@require_http_methods(["POST"])
def api_register(request):
    """API registration endpoint."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'errors': {'__all__': 'Invalid JSON'}}, status=400)

    form = RegisterForm(data)
    if form.is_valid():
        user = User.objects.create_user(
            username=form.cleaned_data['username'],
            email=form.cleaned_data['email'],
            password=form.cleaned_data['password']
        )
        UserProfile.objects.create(user=user)
        token = generate_jwt_token(user)

        django_login(request, user)

        return JsonResponse({
            'success': True,
            'token': token,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
            }
        })
    else:
        errors = {}
        for field, error_list in form.errors.items():
            errors[field] = error_list[0]
        return JsonResponse({'success': False, 'errors': errors}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_login(request):
    """API login endpoint."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'errors': {'__all__': 'Invalid JSON'}}, status=400)

    form = LoginForm(data)
    if form.is_valid():
        username = form.cleaned_data['username']
        password = form.cleaned_data['password']
        user = authenticate(request, username=username, password=password)

        if user is not None:
            token = generate_jwt_token(user)
            django_login(request, user)
            return JsonResponse({
                'success': True,
                'token': token,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                }
            })
        else:
            return JsonResponse({
                'success': False,
                'errors': {'__all__': 'U+041DU+0435+0432+0435+0440+043D+044B+0439 U+043B+043E+0433+0438+043D U+0438+043B+0438 U+043F+0430+0440+043E+043B+044C.'}
            }, status=400)
    else:
        errors = {}
        for field, error_list in form.errors.items():
            errors[field] = error_list[0]
        return JsonResponse({'success': False, 'errors': errors}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_logout(request):
    """API logout endpoint."""
    django_logout(request)
    return JsonResponse({'success': True})


@jwt_required
@require_http_methods(["GET"])
def api_notes_list(request):
    """List all user notes."""
    notes = request.user.notes.filter(is_archived=False)
    query = request.GET.get('q', '')
    if query:
        notes = notes.filter(Q(title__icontains=query) | Q(content__icontains=query))

    data = [{
        'id': n.id,
        'title': n.title,
        'slug': n.slug,
        'content_preview': n.content[:200] if n.content else '',
        'is_pinned': n.is_pinned,
        'updated_at': n.updated_at.isoformat(),
        'created_at': n.created_at.isoformat(),
    } for n in notes]

    return JsonResponse({'notes': data})


@jwt_required
@csrf_exempt
@require_http_methods(["POST"])
def api_note_create(request):
    """Create a new note."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'errors': {'__all__': 'Invalid JSON'}}, status=400)

    title = data.get('title', '').strip()
    content = data.get('content', '')

    if not title:
        return JsonResponse({'success': False, 'errors': {'title': 'U+041D+0430+0437+0432+0430+043D+0438+0435 U+043E+0431+044F+0437+0430+0442+0435+043B+044C+043D+043E'}}, status=400)

    note = Note.objects.create(
        owner=request.user,
        title=title,
        content=content
    )

    return JsonResponse({
        'success': True,
        'note': {
            'id': note.id,
            'title': note.title,
            'slug': note.slug,
            'content': note.content,
            'updated_at': note.updated_at.isoformat(),
        }
    })


@jwt_required
@csrf_exempt
@require_http_methods(["GET", "PUT", "DELETE"])
def api_note_detail(request, slug):
    """Get, update or delete a note."""
    note = get_object_or_404(Note, owner=request.user, slug=slug)

    if request.method == 'GET':
        backlinks = [{'id': n.id, 'title': n.title, 'slug': n.slug} for n in note.get_backlinks()]
        linked = [{'id': n.id, 'title': n.title, 'slug': n.slug} for n in note.get_linked_notes()]

        return JsonResponse({
            'note': {
                'id': note.id,
                'title': note.title,
                'slug': note.slug,
                'content': note.content,
                'is_pinned': note.is_pinned,
                'is_archived': note.is_archived,
                'created_at': note.created_at.isoformat(),
                'updated_at': note.updated_at.isoformat(),
                'backlinks': backlinks,
                'linked_notes': linked,
            }
        })

    elif request.method == 'PUT':
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'errors': {'__all__': 'Invalid JSON'}}, status=400)

        if 'title' in data:
            note.title = data['title'].strip()
        if 'content' in data:
            note.content = data['content']
        if 'is_pinned' in data:
            note.is_pinned = data['is_pinned']
        if 'is_archived' in data:
            note.is_archived = data['is_archived']

        note.save()

        return JsonResponse({
            'success': True,
            'note': {
                'id': note.id,
                'title': note.title,
                'slug': note.slug,
                'content': note.content,
                'updated_at': note.updated_at.isoformat(),
            }
        })

    elif request.method == 'DELETE':
        note.delete()
        return JsonResponse({'success': True})


@jwt_required
@require_http_methods(["GET"])
def api_graph_data(request):
    """Get graph data for visualization."""
    notes = request.user.notes.filter(is_archived=False)
    links = NoteLink.objects.filter(from_note__owner=request.user)

    nodes = [{
        'id': n.id,
        'title': n.title,
        'slug': n.slug,
    } for n in notes]

    edges = [{
        'source': l.from_note_id,
        'target': l.to_note_id,
    } for l in links]

    return JsonResponse({'nodes': nodes, 'edges': edges})


@jwt_required
@require_http_methods(["GET"])
def api_notes_autocomplete(request):
    """Get notes for autocomplete wikilinks."""
    query = request.GET.get('q', '').lower()
    notes = request.user.notes.filter(is_archived=False)
    if query:
        notes = notes.filter(title__icontains=query)
    notes = notes[:10]
    data = [{'id': n.id, 'title': n.title, 'slug': n.slug} for n in notes]
    return JsonResponse({'notes': data})


@jwt_required
@csrf_exempt
@require_http_methods(["PUT"])
def api_update_profile(request):
    """Update user profile."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'errors': {'__all__': 'Invalid JSON'}}, status=400)

    profile, _ = UserProfile.objects.get_or_create(user=request.user)

    if 'bio' in data:
        profile.bio = data['bio'][:500]
    if 'avatar' in data:
        profile.avatar = data['avatar'][:1]

    profile.save()

    return JsonResponse({'success': True})
