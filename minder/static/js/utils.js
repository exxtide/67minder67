/**
 * Minder Utility Functions (Light Theme)
 * Core utilities used across all pages
 */

// Toast notifications
function showToast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    var toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(function() {
        if (toast.parentNode) toast.remove();
    }, 3300);
}

// Toggle password visibility
function togglePassword(inputId) {
    var input = document.getElementById(inputId);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

// Set button loading state
function setLoading(button, loading) {
    if (!button) return;
    var text = button.querySelector('.btn-text');
    var loader = button.querySelector('.btn-loader');

    if (text) text.style.display = loading ? 'none' : 'inline';
    if (loader) loader.style.display = loading ? 'flex' : 'none';
    button.disabled = loading;
}

// Format date to Russian locale
function formatDate(dateString) {
    if (!dateString) return '';
    var date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    var day = String(date.getDate()).padStart(2, '0');
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var year = date.getFullYear();
    var hours = String(date.getHours()).padStart(2, '0');
    var minutes = String(date.getMinutes()).padStart(2, '0');

    return day + '.' + month + '.' + year + ' ' + hours + ':' + minutes;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Render markdown-like text to HTML
function renderMarkdown(text) {
    if (!text) return '';

    var html = escapeHtml(text);

    // Headers
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // Bold and italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Colored text [color:#ff0000]text[/color]
    html = html.replace(/\[color:([^\]]+)\]([^\[]*)\[\/color\]/g, '<span style="color:$1" class="colored-text">$2</span>');

    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Wiki links [[Title]]
    html = html.replace(/\[\[([^\]]+)\]\]/g, function(match, title) {
        return '<a href="/note/' + encodeURIComponent(title.trim()) + '/" class="wiki-link">' + escapeHtml(title.trim()) + '</a>';
    });

    // Regular links [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

    // Blockquotes
    html = html.replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>');

    // Line breaks
    html = html.replace(/\n/g, '<br>');

    return html;
}

// Sidebar toggle for mobile
document.addEventListener('DOMContentLoaded', function() {
    var menuToggle = document.getElementById('menu-toggle');
    var sidebar = document.getElementById('sidebar');
    var sidebarClose = document.getElementById('sidebar-close');

    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('open');
        });
    }

    if (sidebarClose && sidebar) {
        sidebarClose.addEventListener('click', function() {
            sidebar.classList.remove('open');
        });
    }

    document.addEventListener('click', function(e) {
        if (window.innerWidth < 960 && sidebar && sidebar.classList.contains('open')) {
            if (!sidebar.contains(e.target) && !(menuToggle && menuToggle.contains(e.target))) {
                sidebar.classList.remove('open');
            }
        }
    });
});
