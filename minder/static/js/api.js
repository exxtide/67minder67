/**
 * Minder API Client
 * Handles all API requests with JWT authentication
 */

const API = {
    baseUrl: '',

    getToken() {
        return localStorage.getItem('minder_token') || sessionStorage.getItem('minder_token') || '';
    },

    setToken(token) {
        localStorage.setItem('minder_token', token);
        sessionStorage.setItem('minder_token', token);
    },

    clearToken() {
        localStorage.removeItem('minder_token');
        sessionStorage.removeItem('minder_token');
    },

    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'X-CSRFToken': this.getCSRFToken(),
        };
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = 'Bearer ' + token;
        }
        return headers;
    },

    getCSRFToken() {
        const name = 'csrftoken';
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue || '';
    },

    async request(url, options) {
        options = options || {};
        const response = await fetch(url, {
            method: options.method || 'GET',
            headers: Object.assign({}, this.getHeaders(), options.headers || {}),
            body: options.body || null,
        });

        if (response.status === 401) {
            this.clearToken();
            window.location.href = '/login/';
            return { error: 'Unauthorized' };
        }

        let data = null;
        try {
            data = await response.json();
        } catch (e) {
            data = null;
        }

        if (!response.ok) {
            const errorMsg = (data && (data.error || (data.errors && data.errors.__all__))) || 
                           'HTTP ' + response.status;
            throw new Error(errorMsg);
        }

        return data;
    },

    async get(url) {
        return this.request(url, { method: 'GET' });
    },

    async post(url, body) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(body),
        });
    },

    async put(url, body) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(body),
        });
    },

    async delete(url) {
        return this.request(url, { method: 'DELETE' });
    },

    // Auth endpoints
    async register(data) {
        const response = await this.post('/api/register/', data);
        if (response && response.token) {
            this.setToken(response.token);
        }
        return response;
    },

    async login(data) {
        const response = await this.post('/api/login/', data);
        if (response && response.token) {
            this.setToken(response.token);
        }
        return response;
    },

    async logout() {
        await this.post('/api/logout/', {});
        this.clearToken();
    },

    // Notes endpoints
    async getNotes(query) {
        var url = '/api/notes/';
        if (query) {
            url = url + '?q=' + encodeURIComponent(query);
        }
        return this.get(url);
    },

    async createNote(data) {
        return this.post('/api/notes/create/', data);
    },

    async getNote(slug) {
        return this.get('/api/notes/' + slug + '/');
    },

    async updateNote(slug, data) {
        return this.put('/api/notes/' + slug + '/', data);
    },

    async deleteNote(slug) {
        return this.delete('/api/notes/' + slug + '/');
    },

    // Graph
    async getGraphData() {
        return this.get('/api/graph/');
    },

    // Autocomplete
    async getNotesAutocomplete(query) {
        var url = '/api/notes/autocomplete/';
        if (query) {
            url = url + '?q=' + encodeURIComponent(query);
        }
        return this.get(url);
    },

    // Profile
    async updateProfile(data) {
        return this.put('/api/profile/', data);
    },
};

// Make available globally
window.API = API;
