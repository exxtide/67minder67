/**
 * Minder Note Detail Page
 * With formatting toolbar, wikilink autocomplete, and context menu
 */

var isEditing = false;
var currentTextColor = '#1a1a2e';

function toggleEdit() {
    isEditing = !isEditing;
    var viewEl = document.getElementById('note-view');
    var editEl = document.getElementById('note-edit');
    var editBtn = document.getElementById('edit-btn');

    if (isEditing) {
        if (viewEl) viewEl.style.display = 'none';
        if (editEl) editEl.style.display = 'block';
        if (editBtn) {
            editBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg> U+041E+0442+043C+0435+043D+0430';
        }
        initFormatToolbar();
        initWikilinkAutocomplete();
        initContextMenu();
    } else {
        if (viewEl) viewEl.style.display = 'block';
        if (editEl) editEl.style.display = 'none';
        if (editBtn) {
            editBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> U+0420+0435+0434+0430+043A+0442+0438+0440+043E+0432+0430+0442+044C';
        }
    }
}

function cancelEdit() {
    isEditing = false;
    toggleEdit();
    if (window.noteContent !== undefined) {
        var contentInput = document.getElementById('edit-content');
        if (contentInput) contentInput.value = window.noteContent;
    }
}

async function saveNote() {
    var titleInput = document.getElementById('edit-title');
    var contentInput = document.getElementById('edit-content');

    var title = titleInput ? titleInput.value.trim() : '';
    var content = contentInput ? contentInput.value : '';

    if (!title) {
        showToast('U+041DU+0430+0437+0432+0430+043D+0438+0435 U+043D+0435 U+043C+043E+0436+0435+0442 U+0431+044B+0442+044C U+043F+0443+0441+0442+044B+043C', 'error');
        return;
    }

    try {
        var response = await API.updateNote(window.currentNoteSlug, {
            title: title,
            content: content,
        });

        if (response && response.success) {
            showToast('U+0417+0430+043C+0435+0442+043A+0430 U+0441+043E+0445+0440+0430+043D+0435+043D+0430!', 'success');

            var viewTitle = document.querySelector('.note-view .note-title');
            var viewContent = document.getElementById('rendered-content');
            var viewMeta = document.querySelector('.note-meta');

            if (viewTitle) viewTitle.textContent = response.note.title;
            if (viewContent) viewContent.innerHTML = renderMarkdown(response.note.content);
            if (viewMeta) {
                viewMeta.innerHTML = '<span>U+0421+043E+0437+0434+0430+043D+043E: ' + formatDate(response.note.created_at || new Date().toISOString()) + '</span>' +
                    '<span>U+041E+0431+043D+043E+0432+043B+0435+043D+043E: ' + formatDate(response.note.updated_at) + '</span>';
            }

            window.noteContent = response.note.content;
            window.currentNoteSlug = response.note.slug;

            if (window.location.pathname !== '/note/' + response.note.slug + '/') {
                window.history.replaceState({}, '', '/note/' + response.note.slug + '/');
            }

            toggleEdit();
        } else {
            showToast('U+041E+0448+0438+0431+043A+0430 U+0441+043E+0445+0440+0430+043D+0435+043D+0438+044F', 'error');
        }
    } catch (error) {
        var msg = (error && error.message) ? error.message : 'U+041E+0448+0438+0431+043A+0430 U+0441+043E+0445+0440+0430+043D+0435+043D+0438+044F';
        showToast(msg, 'error');
    }
}

async function togglePin() {
    try {
        var note = await API.getNote(window.currentNoteSlug);
        if (!note || !note.note) {
            showToast('U+041E+0448+0438+0431+043A+0430 U+0437+0430+0433+0440+0443+0437+043A+0438 U+0437+0430+043C+0435+0442+043A+0438', 'error');
            return;
        }
        var response = await API.updateNote(window.currentNoteSlug, {
            is_pinned: !note.note.is_pinned,
        });

        if (response && response.success) {
            var pinBtn = document.getElementById('pin-btn');
            if (pinBtn) pinBtn.textContent = response.note.is_pinned ? 'U+1F4CC' : 'U+1F4CD';
            showToast(response.note.is_pinned ? 'U+0417+0430+043C+0435+0442+043A+0430 U+0437+0430+043A+0440+0435+043F+043B+0435+043D+0430' : 'U+0417+0430+043C+0435+0442+043A+0430 U+043E+0442+043A+0440+0435+043F+043B+0435+043D+0430', 'success');
        }
    } catch (error) {
        showToast('U+041E+0448+0438+0431+043A+0430', 'error');
    }
}

async function deleteNote() {
    if (!confirm('U+0423+0434+0430+043B+0438+0442+044C U+044D+0442+0443 U+0437+0430+043C+0435+0442+043A+0443? U+042D+0442+043E U+0434+0435+0439+0441+0442+0432+0438+0435 U+043D+0435+043E+0431+0440+0430+0442+0438+043C+043E.')) {
        return;
    }

    try {
        await API.deleteNote(window.currentNoteSlug);
        showToast('U+0417+0430+043C+0435+0442+043A+0430 U+0443+0434+0430+043B+0435+043D+0430', 'info');
        window.location.href = '/database/';
    } catch (error) {
        showToast('U+041E+0448+0438+0431+043A+0430 U+0443+0434+0430+043B+0435+043D+0438+044F', 'error');
    }
}

// ==================== FORMAT TOOLBAR ====================

function initFormatToolbar() {
    var toolbarContainer = document.getElementById('format-toolbar');
    if (!toolbarContainer) return;

    toolbarContainer.innerHTML =
        '<button type="button" class="format-btn" data-format="bold" title="Bold (Ctrl+B)">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 4h8a4 4 0 014 4 4 4 0 01-4 4H6z"/><path d="M6 12h9a4 4 0 014 4 4 4 0 01-4 4H6z"/></svg>' +
        '</button>' +
        '<button type="button" class="format-btn" data-format="italic" title="Italic (Ctrl+I)">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>' +
        '</button>' +
        '<div class="format-divider"></div>' +
        '<div class="color-picker" id="color-picker">' +
            '<button type="button" class="color-btn active" data-color="#1a1a2e" style="background:#1a1a2e" title="Default"></button>' +
            '<button type="button" class="color-btn" data-color="#ef4444" style="background:#ef4444" title="Red"></button>' +
            '<button type="button" class="color-btn" data-color="#f59e0b" style="background:#f59e0b" title="Orange"></button>' +
            '<button type="button" class="color-btn" data-color="#22c55e" style="background:#22c55e" title="Green"></button>' +
            '<button type="button" class="color-btn" data-color="#3b82f6" style="background:#3b82f6" title="Blue"></button>' +
            '<button type="button" class="color-btn" data-color="#8b5cf6" style="background:#8b5cf6" title="Purple"></button>' +
        '</div>';

    // Format buttons
    toolbarContainer.querySelectorAll('.format-btn[data-format]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            applyFormat(this.dataset.format);
        });
    });

    // Color buttons
    toolbarContainer.querySelectorAll('.color-btn[data-color]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            currentTextColor = this.dataset.color;
            toolbarContainer.querySelectorAll('.color-btn').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            applyColor(currentTextColor);
        });
    });
}

function applyFormat(format) {
    var textarea = document.getElementById('edit-content');
    if (!textarea) return;

    var start = textarea.selectionStart;
    var end = textarea.selectionEnd;
    var text = textarea.value;
    var selected = text.substring(start, end);

    if (!selected) return;

    var before = text.substring(0, start);
    var after = text.substring(end);
    var replacement;

    switch (format) {
        case 'bold':
            replacement = '**' + selected + '**';
            break;
        case 'italic':
            replacement = '*' + selected + '*';
            break;
        default:
            return;
    }

    textarea.value = before + replacement + after;
    textarea.selectionStart = start;
    textarea.selectionEnd = start + replacement.length;
    textarea.focus();
}

function applyColor(color) {
    var textarea = document.getElementById('edit-content');
    if (!textarea) return;

    var start = textarea.selectionStart;
    var end = textarea.selectionEnd;
    var text = textarea.value;
    var selected = text.substring(start, end);

    if (!selected) return;

    var before = text.substring(0, start);
    var after = text.substring(end);
    var replacement = '[color:' + color + ']' + selected + '[/color]';

    textarea.value = before + replacement + after;
    textarea.selectionStart = start;
    textarea.selectionEnd = start + replacement.length;
    textarea.focus();
}

// ==================== WIKILINK AUTOCOMPLETE ====================

function initWikilinkAutocomplete() {
    var textarea = document.getElementById('edit-content');
    if (!textarea) return;

    var autocompleteContainer = document.createElement('div');
    autocompleteContainer.className = 'wikilink-autocomplete';
    autocompleteContainer.style.display = 'none';
    document.body.appendChild(autocompleteContainer);

    textarea.addEventListener('input', function(e) {
        var cursorPos = textarea.selectionStart;
        var text = textarea.value.substring(0, cursorPos);

        // Check if we're typing inside [[...]]
        var lastOpen = text.lastIndexOf('[[');
        var lastClose = text.lastIndexOf(']]');

        if (lastOpen !== -1 && lastOpen > lastClose) {
            var query = text.substring(lastOpen + 2);
            showAutocomplete(query, textarea, autocompleteContainer, lastOpen);
        } else {
            autocompleteContainer.style.display = 'none';
        }
    });

    textarea.addEventListener('keydown', function(e) {
        if (autocompleteContainer.style.display === 'none') return;

        var items = autocompleteContainer.querySelectorAll('.autocomplete-item');
        var active = autocompleteContainer.querySelector('.autocomplete-item.active');
        var activeIndex = Array.from(items).indexOf(active);

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (active) active.classList.remove('active');
            var next = items[Math.min(activeIndex + 1, items.length - 1)];
            if (next) next.classList.add('active');
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (active) active.classList.remove('active');
            var prev = items[Math.max(activeIndex - 1, 0)];
            if (prev) prev.classList.add('active');
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (active) active.click();
        } else if (e.key === 'Escape') {
            autocompleteContainer.style.display = 'none';
        }
    });

    // Hide autocomplete on click outside
    document.addEventListener('click', function(e) {
        if (!autocompleteContainer.contains(e.target) && e.target !== textarea) {
            autocompleteContainer.style.display = 'none';
        }
    });
}

var autocompleteTimeout = null;
var allNotesCache = [];

function showAutocomplete(query, textarea, container, openBracketPos) {
    if (autocompleteTimeout) clearTimeout(autocompleteTimeout);

    autocompleteTimeout = setTimeout(async function() {
        try {
            var data;
            if (allNotesCache.length === 0) {
                data = await API.getNotesAutocomplete('');
                allNotesCache = data.notes || [];
            }

            var matches = allNotesCache;
            if (query) {
                var lowerQuery = query.toLowerCase();
                matches = allNotesCache.filter(function(n) {
                    return n.title.toLowerCase().indexOf(lowerQuery) !== -1;
                });
            }

            matches = matches.slice(0, 8);

            if (matches.length === 0 && !query) {
                container.style.display = 'none';
                return;
            }

            // Position
            var coords = getCaretCoordinates(textarea, textarea.selectionStart);
            var rect = textarea.getBoundingClientRect();
            container.style.left = (rect.left + coords.left) + 'px';
            container.style.top = (rect.top + coords.top + 20) + 'px';
            container.style.display = 'block';

            var html = '';
            if (query && matches.length === 0) {
                html += '<div class="autocomplete-item" data-create="' + escapeHtml(query) + '">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
                    '<span class="create-new">U+0421+043E+0437+0434+0430+0442+044C "' + escapeHtml(query) + '"</span>' +
                '</div>';
            } else {
                matches.forEach(function(note, i) {
                    html += '<div class="autocomplete-item ' + (i === 0 ? 'active' : '') + '" data-slug="' + note.slug + '" data-title="' + escapeHtml(note.title) + '">' +
                        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>' +
                        '<span class="note-title">' + escapeHtml(note.title) + '</span>' +
                    '</div>';
                });
            }
            container.innerHTML = html;

            container.querySelectorAll('.autocomplete-item').forEach(function(item) {
                item.addEventListener('click', function() {
                    var cursorPos = textarea.selectionStart;
                    var text = textarea.value;
                    var bracketStart = text.lastIndexOf('[[', cursorPos - 1);
                    var before = text.substring(0, bracketStart);
                    var after = text.substring(cursorPos);
                    var title = this.dataset.title || this.dataset.create || '';
                    textarea.value = before + '[[' + title + ']]' + after;
                    container.style.display = 'none';
                    textarea.focus();
                    var newPos = before.length + '[[' + title + ']]'.length;
                    textarea.selectionStart = newPos;
                    textarea.selectionEnd = newPos;
                });
            });
        } catch (error) {
            console.error('Autocomplete error:', error);
        }
    }, 100);
}

function getCaretCoordinates(element, position) {
    var div = document.createElement('div');
    var style = getComputedStyle(element);
    div.style.cssText = 'position:absolute;white-space:pre-wrap;word-wrap:break-word;visibility:hidden;';
    div.style.font = style.font;
    div.style.padding = style.padding;
    div.style.border = style.border;
    div.style.width = style.width;
    div.style.lineHeight = style.lineHeight;

    var text = element.value.substring(0, position);
    div.textContent = text;

    var span = document.createElement('span');
    span.textContent = element.value.substring(position) || '.';
    div.appendChild(span);

    document.body.appendChild(div);
    var rect = element.getBoundingClientRect();
    var spanRect = span.getBoundingClientRect();
    var divRect = div.getBoundingClientRect();
    document.body.removeChild(div);

    return {
        left: spanRect.left - divRect.left,
        top: spanRect.top - divRect.top + parseInt(style.lineHeight)
    };
}

// ==================== CONTEXT MENU ====================

function initContextMenu() {
    var textarea = document.getElementById('edit-content');
    if (!textarea) return;

    // Remove existing context menu
    var existing = document.getElementById('note-context-menu');
    if (existing) existing.remove();

    var menu = document.createElement('div');
    menu.id = 'note-context-menu';
    menu.className = 'context-menu';
    menu.style.display = 'none';
    document.body.appendChild(menu);

    textarea.addEventListener('contextmenu', function(e) {
        e.preventDefault();

        var hasSelection = textarea.selectionStart !== textarea.selectionEnd;

        menu.innerHTML =
            '<div class="context-menu-item" data-action="cut">' +
                '<span class="context-menu-icon">&#9986;</span> U+0412+044B+0440+0435+0437+0430+0442+044C <span class="context-menu-shortcut">Ctrl+X</span>' +
            '</div>' +
            '<div class="context-menu-item" data-action="copy">' +
                '<span class="context-menu-icon">&#128203;</span> U+041A+043E+043F+0438+0440+043E+0432+0430+0442+044C <span class="context-menu-shortcut">Ctrl+C</span>' +
            '</div>' +
            '<div class="context-menu-item" data-action="paste">' +
                '<span class="context-menu-icon">&#128194;</span> U+0412+0441+0442+0430+0432+0438+0442+044C <span class="context-menu-shortcut">Ctrl+V</span>' +
            '</div>' +
            '<div class="context-menu-item context-menu-divider"></div>' +
            '<div class="context-menu-item" data-action="bold">' +
                '<span class="context-menu-icon"><b>B</b></span> <b>U+0416+0438+0440+043D+044B+0439</b> <span class="context-menu-shortcut">Ctrl+B</span>' +
            '</div>' +
            '<div class="context-menu-item" data-action="italic">' +
                '<span class="context-menu-icon"><i>I</i></span> <i>U+041A+0443+0440+0441+0438+0432</i> <span class="context-menu-shortcut">Ctrl+I</span>' +
            '</div>';

        if (hasSelection) {
            menu.innerHTML += '<div class="context-menu-item context-menu-divider"></div>' +
                '<div class="context-menu-header">U+0426+0432+0435+0442 U+0442+0435+043A+0441+0442+0430</div>' +
                '<div class="context-menu-item" data-action="color-red"><span style="color:#ef4444">&#11044;</span> U+041A+0440+0430+0441+043D+044B+0439</div>' +
                '<div class="context-menu-item" data-action="color-orange"><span style="color:#f59e0b">&#11044;</span> U+041E+0440+0430+043D+0436+0435+0432+044B+0439</div>' +
                '<div class="context-menu-item" data-action="color-green"><span style="color:#22c55e">&#11044;</span> U+0417+0435+043B+0451+043D+044B+0439</div>' +
                '<div class="context-menu-item" data-action="color-blue"><span style="color:#3b82f6">&#11044;</span> U+0421+0438+043D+0438+0439</div>' +
                '<div class="context-menu-item" data-action="color-purple"><span style="color:#8b5cf6">&#11044;</span> U+0424+0438+043E+043B+0435+0442+043E+0432+044B+0439</div>';
        }

        menu.style.display = 'block';
        menu.style.left = e.pageX + 'px';
        menu.style.top = e.pageY + 'px';

        // Keep within viewport
        var menuRect = menu.getBoundingClientRect();
        if (menuRect.right > window.innerWidth) {
            menu.style.left = (e.pageX - menuRect.width) + 'px';
        }
        if (menuRect.bottom > window.innerHeight) {
            menu.style.top = (e.pageY - menuRect.height) + 'px';
        }

        menu.querySelectorAll('.context-menu-item[data-action]').forEach(function(item) {
            item.addEventListener('click', function() {
                var action = this.dataset.action;
                handleContextAction(action, textarea);
                menu.style.display = 'none';
            });
        });
    });

    document.addEventListener('click', function(e) {
        if (!menu.contains(e.target)) {
            menu.style.display = 'none';
        }
    });
}

function handleContextAction(action, textarea) {
    switch (action) {
        case 'cut':
            textarea.setRangeText('', textarea.selectionStart, textarea.selectionEnd, 'end');
            break;
        case 'copy':
            navigator.clipboard.writeText(textarea.value.substring(textarea.selectionStart, textarea.selectionEnd));
            break;
        case 'paste':
            navigator.clipboard.readText().then(function(text) {
                textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, 'end');
            });
            break;
        case 'bold':
            applyFormat('bold');
            break;
        case 'italic':
            applyFormat('italic');
            break;
        case 'color-red':
            applyColor('#ef4444');
            break;
        case 'color-orange':
            applyColor('#f59e0b');
            break;
        case 'color-green':
            applyColor('#22c55e');
            break;
        case 'color-blue':
            applyColor('#3b82f6');
            break;
        case 'color-purple':
            applyColor('#8b5cf6');
            break;
    }
}

// Keyboard shortcuts for formatting
document.addEventListener('keydown', function(e) {
    if (!isEditing) return;

    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        applyFormat('bold');
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
        e.preventDefault();
        applyFormat('italic');
    }
});

// Render markdown on load
document.addEventListener('DOMContentLoaded', function() {
    var contentEl = document.getElementById('rendered-content');
    if (contentEl && window.noteContent !== undefined) {
        contentEl.innerHTML = renderMarkdown(window.noteContent);
    }
});
