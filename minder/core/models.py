import re
from django.db import models
from django.contrib.auth.models import User
from django.utils.text import slugify


class Note(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notes')
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, blank=True)
    content = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_pinned = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)

    class Meta:
        ordering = ['-is_pinned', '-updated_at']
        unique_together = ['owner', 'slug']

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title) or 'note'
            slug = base_slug
            counter = 1
            while Note.objects.filter(owner=self.owner, slug=slug).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)
        self.update_links()

    def update_links(self):
        # Clear existing links
        NoteLink.objects.filter(from_note=self).delete()
        # Find wiki-style links [[Note Title]]
        links = re.findall(r'\[\[(.*?)\]\]', self.content)
        for link_title in links:
            link_title = link_title.strip()
            try:
                to_note = Note.objects.get(owner=self.owner, title__iexact=link_title)
                NoteLink.objects.get_or_create(from_note=self, to_note=to_note)
            except Note.DoesNotExist:
                pass

    def get_linked_notes(self):
        return Note.objects.filter(incoming_links__from_note=self)

    def get_backlinks(self):
        return Note.objects.filter(outgoing_links__to_note=self)

    def __str__(self):
        return self.title


class NoteLink(models.Model):
    from_note = models.ForeignKey(Note, on_delete=models.CASCADE, related_name='outgoing_links')
    to_note = models.ForeignKey(Note, on_delete=models.CASCADE, related_name='incoming_links')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['from_note', 'to_note']

    def __str__(self):
        return f"{self.from_note.title} -> {self.to_note.title}"


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    bio = models.TextField(blank=True, max_length=500)
    avatar = models.CharField(max_length=1, default='U+1F464')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.username
