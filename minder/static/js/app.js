/**
 * Minder App Core
 * Common app functionality
 */

async function logout() {
    try {
        await API.logout();
        showToast('U+0412U+044B U+0432U+044BU+0448U+043Bu+0438 U+0438U+0437 U+0441U+0438U+0441U+0442U+0435U+043C+044B', 'info');
        window.location.href = '/';
    } catch (error) {
        API.clearToken();
        window.location.href = '/';
    }
}

async function saveBio() {
    var bioInput = document.getElementById('bio-input');
    if (!bioInput) return;

    try {
        await API.updateProfile({ bio: bioInput.value });
        showToast('U+0411U+0438U+043E+0433+0440+0430+0444+0438+044F U+0441+043E+0445+0440+0430+043D+0435+043D+0430', 'success');
    } catch (error) {
        showToast('U+041E+0448+0438+0431+043A+0430 U+0441+043E+0445+0440+0430+043D+0435+043D+0438+044F', 'error');
    }
}

function deleteAccount() {
    if (!confirm('U+0412U+044B U+0443+0432+0435+0440+0435+043D+044B? U+042D+0442+043E U+0434+0435+0439+0441+0442+0432+0438+0435 U+043D+0435+043E+0431+0440+0430+0442+0438+043C+043E. U+0412+0441+0435 U+0432+0430+0448+0438 U+0434+0430+043D+043D+044B+0435 U+0431+0443+0434+0443+0442 U+0443+0434+0430+043B+0435+043D+044B.')) {
        return;
    }
    showToast('U+0424+0443+043D+043A+0446+0438+044F U+0443+0434+0430+043B+0435+043D+0438+044F U+0430+043A+043A+0430+0443+043D+0442+0430 U+0442+0440+0435+0431+0443+0435+0442 U+043F+043E+0434+0442+0432+0435+0440+0436+0434+0435+043D+0438+044F U+0430+0434+043C+0438+043D+0438+0441+0442+0440+0430+0442+043E+0440+0430', 'info');
}

// Search functionality
document.addEventListener('DOMContentLoaded', function() {
    var sidebarSearch = document.getElementById('sidebar-search');

    if (sidebarSearch) {
        sidebarSearch.addEventListener('input', debounce(async function(e) {
            var query = e.target.value;
            try {
                var data = await API.getNotes(query);
                updateSidebarNotes(data.notes || []);
            } catch (error) {
                console.error('Search error:', error);
            }
        }, 300));
    }
});

function debounce(func, wait) {
    var timeout;
    return function() {
        var context = this, args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function() {
            func.apply(context, args);
        }, wait);
    };
}

function updateSidebarNotes(notes) {
    var container = document.getElementById('sidebar-notes');
    if (!container) return;

    if (!notes || notes.length === 0) {
        container.innerHTML = '<p class="sidebar-empty">U+041D+0435+0442 U+0437+0430+043C+0435+0442+043E+043A</p>';
        return;
    }

    var html = '';
    for (var i = 0; i < notes.length; i++) {
        var note = notes[i];
        var pinnedClass = note.is_pinned ? 'pinned' : '';
        var pinIcon = note.is_pinned 
            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M16 12V4H17V2H7V4H8V12L6 14V16H11.2V22H12.8V16H18V14L16 12Z"/></svg>'
            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/></svg>';

        html += '<a href="/note/' + note.slug + '/" class="sidebar-note ' + pinnedClass + '">' +
            pinIcon +
            '<span class="note-title">' + escapeHtml(note.title) + '</span>' +
        '</a>';
    }
    container.innerHTML = html;
}
