from django.contrib import admin
from .models import Note, NoteLink, UserProfile


@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ['title', 'owner', 'updated_at', 'is_pinned', 'is_archived']
    list_filter = ['is_pinned', 'is_archived', 'created_at']
    search_fields = ['title', 'content', 'owner__username']
    date_hierarchy = 'created_at'


@admin.register(NoteLink)
class NoteLinkAdmin(admin.ModelAdmin):
    list_display = ['from_note', 'to_note', 'created_at']
    list_filter = ['created_at']


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'created_at']
    search_fields = ['user__username']
