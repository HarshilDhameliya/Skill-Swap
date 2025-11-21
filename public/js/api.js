// API Configuration
const API_CONFIG = {
    BASE_URL: 'http://localhost:3001/api',
    ENDPOINTS: {
        SKILLS: '/skills',
        USERS: '/users',
        CONVERSATIONS: '/conversations',
        MESSAGES: '/messages',
        AUTH: '/auth'
    }
};

// API Client Class
class ApiClient {
    constructor(baseUrl = API_CONFIG.BASE_URL) {
        this.baseUrl = baseUrl;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {})
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                // Include status and message in error
                const error = new Error(data.message || `HTTP error! status: ${response.status}`);
                error.status = response.status;
                error.response = data;
                throw error;
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
            // If error already has status, re-throw it
            if (error.status) {
                throw error;
            }
            // Otherwise wrap it
            const wrappedError = new Error(error.message || 'API request failed');
            wrappedError.originalError = error;
            throw wrappedError;
        }
    }

    // -------------------- SKILLS API --------------------
    async getSkills(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString();
        const endpoint = queryParams
            ? `${API_CONFIG.ENDPOINTS.SKILLS}?${queryParams}`
            : API_CONFIG.ENDPOINTS.SKILLS;

        return this.request(endpoint);
    }

    async createSkill(skillData) {
        return this.request(API_CONFIG.ENDPOINTS.SKILLS, {
            method: 'POST',
            body: JSON.stringify(skillData)
        });
    }

    async updateSkill(skillId, skillData) {
        return this.request(`${API_CONFIG.ENDPOINTS.SKILLS}/${skillId}`, {
            method: 'PUT',
            body: JSON.stringify(skillData)
        });
    }

    async deleteSkill(skillId) {
        return this.request(`${API_CONFIG.ENDPOINTS.SKILLS}/${skillId}`, {
            method: 'DELETE'
        });
    }

    // -------------------- USERS API --------------------
    async getUser(userId) {
        return this.request(`${API_CONFIG.ENDPOINTS.USERS}/${userId}`);
    }

    async updateUser(userId, userData) {
        return this.request(`${API_CONFIG.ENDPOINTS.USERS}/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    }

    // -------------------- CONVERSATIONS API --------------------
    async getConversations(userId) {
        return this.request(
            `${API_CONFIG.ENDPOINTS.CONVERSATIONS}?userId=${userId}`
        );
    }

    async createConversation(conversationData) {
        return this.request(API_CONFIG.ENDPOINTS.CONVERSATIONS, {
            method: 'POST',
            body: JSON.stringify(conversationData)
        });
    }

    // -------------------- MESSAGES API --------------------
    async getMessages(conversationId) {
        return this.request(
            `${API_CONFIG.ENDPOINTS.MESSAGES}/${conversationId}`
        );
    }

    async sendMessage(conversationId, messageData) {
        return this.request(
            `${API_CONFIG.ENDPOINTS.MESSAGES}/${conversationId}`,
            {
                method: 'POST',
                body: JSON.stringify(messageData)
            }
        );
    }

    // -------------------- AUTH API --------------------
    async login(credentials) {
        return this.request(`${API_CONFIG.ENDPOINTS.AUTH}/login`, {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    async register(userData) {
        return this.request(`${API_CONFIG.ENDPOINTS.AUTH}/register`, {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async logout(token) {
        return this.request(`${API_CONFIG.ENDPOINTS.AUTH}/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
    }
}

// Global Instance
const api = new ApiClient();
window.api = api;
window.API_CONFIG = API_CONFIG;
