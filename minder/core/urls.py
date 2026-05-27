from django.urls import path
from . import views

urlpatterns = [
    # Pages
    path('', views.index, name='index'),
    path('login/', views.login_page, name='login'),
    path('register/', views.register_page, name='register'),
    path('account/', views.account_page, name='account'),
    path('dashboard/', views.dashboard_page, name='dashboard'),
    path('database/', views.database_page, name='database'),
    path('note/<slug:slug>/', views.note_detail_page, name='note_detail'),

    # API
    path('api/register/', views.api_register, name='api_register'),
    path('api/login/', views.api_login, name='api_login'),
    path('api/logout/', views.api_logout, name='api_logout'),
    path('api/notes/', views.api_notes_list, name='api_notes_list'),
    path('api/notes/autocomplete/', views.api_notes_autocomplete, name='api_notes_autocomplete'),
    path('api/notes/create/', views.api_note_create, name='api_note_create'),
    path('api/notes/<slug:slug>/', views.api_note_detail, name='api_note_detail'),
    path('api/graph/', views.api_graph_data, name='api_graph'),
    path('api/profile/', views.api_update_profile, name='api_profile'),
]
