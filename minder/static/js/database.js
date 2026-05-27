/**
 * Minder Database Page
 */

var currentView = 'list';

function setView(view) {
    currentView = view;
    var container = document.getElementById('notes-list');
    var buttons = document.querySelectorAll('.view-btn');

    buttons.forEach(function(btn) {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    if (container) {
        container.className = 'notes-list ' + view + '-view';
    }
}

function openCreateModal() {
    var modal = document.getElementById('create-modal');
    if (modal) modal.classList.add('active');
}

function closeCreateModal() {
    var modal = document.getElementById('create-modal');
    if (modal) modal.classList.remove('active');
    var form = document.getElementById('create-note-form');
    if (form) form.reset();
}

async function createNote() {
    var titleInput = document.getElementById('new-note-title');
    var contentInput = document.getElementById('new-note-content');

    var title = titleInput ? titleInput.value.trim() : '';
    var content = contentInput ? contentInput.value : '';

    if (!title) {
        showToast('U+0412U+0432U+0435U+0434U+0438U+0442U+0435 U+043DU+0430U+0437U+0432U+0430U+043DU+0438U+0435 U+0437U+0430U+043CU+0435U+0442U+043AU+0438', 'error');
        return;
    }

    try {
        var response = await API.createNote({ title: title, content: content });
        if (response && response.success) {
            showToast('U+0417U+0430U+043CU+0435U+0442U+043AU+0430 U+0441U+043EU+0437U+0434U+0430U+043DU+0430!', 'success');
            closeCreateModal();
            window.location.href = '/note/' + response.note.slug + '/';
        } else {
            var errMsg = (response && response.errors && response.errors.title) ? response.errors.title : 'U+041EU+0448U+0438U+0431U+043AU+0430 U+0441U+043EU+0437U+0434U+0430U+043DU+0438U+044F';
            showToast(errMsg, 'error');
        }
    } catch (error) {
        var msg = (error && error.message) ? error.message : 'U+041EU+0448U+0438U+0431U+043AU+0430 U+0441U+043EU+0437U+0434U+0430U+043DU+0438U+044F U+0437U+0430U+043CU+0435U+0442U+043AU+0438';
        showToast(msg, 'error');
    }
}

function refreshGraph() {
    if (window.graphApp && typeof window.graphApp.loadData === 'function') {
        window.graphApp.loadData();
    }
}

function zoomToFit() {
    if (window.graphApp && typeof window.graphApp.zoomToFit === 'function') {
        window.graphApp.zoomToFit();
    }
}

function resetGraphView() {
    if (window.graphApp && typeof window.graphApp.resetView === 'function') {
        window.graphApp.resetView();
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        var searchInput = document.getElementById('main-search');
        if (searchInput) searchInput.focus();
    }

    if (e.key === 'Escape') {
        closeCreateModal();
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        openCreateModal();
    }
});

// Initialize search on database page
document.addEventListener('DOMContentLoaded', function() {
    var mainSearch = document.getElementById('main-search');
    if (mainSearch) {
        mainSearch.addEventListener('input', debounce(async function(e) {
            var query = e.target.value;
            try {
                var data = await API.getNotes(query);
                updateNotesList(data.notes || []);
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

function updateNotesList(notes) {
    var container = document.getElementById('notes-list');
    if (!container) return;

    if (!notes || notes.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">U+1F50D</div><h3>U+041DU+0438U+0447U+0435U+0433U+043E U+043DU+0435 U+043DU+0430U+0439U+0434U+0435U+043DU+043E</h3><p>U+041FU+043EU+043FU+0440U+043EU+0431U+0443U+0439U+0442U+0435 U+0438U+0437U+043CU+0435U+043DU+0438U+0442U+044C U+0437U+0430U+043FU+0440U+043EU+0441</p></div>';
        return;
    }

    var html = '';
    for (var i = 0; i < notes.length; i++) {
        var note = notes[i];
        html += '<a href="/note/' + note.slug + '/" class="note-card ' + (note.is_pinned ? 'pinned' : '') + '">' +
            '<div class="note-card-header">' +
                '<h3 class="note-card-title">' + escapeHtml(note.title) + '</h3>' +
                (note.is_pinned ? '<span class="pin-badge">U+1F4CC</span>' : '') +
            '</div>' +
            '<p class="note-card-preview">' + escapeHtml(note.content_preview || '') + '</p>' +
            '<div class="note-card-meta">' +
                '<span>' + formatDate(note.updated_at) + '</span>' +
            '</div>' +
        '</a>';
    }
    container.innerHTML = html;
}
