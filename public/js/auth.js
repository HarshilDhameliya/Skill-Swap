// Authentication Module
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.token = null;
        this.init();
    }

    init() {
        this.checkAuthStatus();
        this.setupAuthListeners();
    }

    checkAuthStatus() {
        const savedUser = localStorage.getItem('skillswap_user');
        const savedToken = localStorage.getItem('skillswap_token');
        
        if (savedUser && savedToken) {
            this.currentUser = JSON.parse(savedUser);
            this.token = savedToken;
            this.updateUI();
        }
    }

    setupAuthListeners() {
        // Login form listeners would be set up here
        // For now, we'll use mock authentication
        this.setupMockAuth();
    }

    setupMockAuth() {
        // Mock login for demonstration
        window.mockLogin = (userData) => {
            this.currentUser = userData;
            this.token = 'mock-jwt-token-' + Date.now();
            
            localStorage.setItem('skillswap_user', JSON.stringify(userData));
            localStorage.setItem('skillswap_token', this.token);
            
            this.updateUI();
            this.showSuccessMessage('Login successful!');
        };

        window.mockRegister = (userData) => {
            this.currentUser = userData;
            this.token = 'mock-jwt-token-' + Date.now();
            
            localStorage.setItem('skillswap_user', JSON.stringify(userData));
            localStorage.setItem('skillswap_token', this.token);
            
            this.updateUI();
            this.showSuccessMessage('Registration successful!');
        };

        window.logout = () => {
            this.currentUser = null;
            this.token = null;
            
            localStorage.removeItem('skillswap_user');
            localStorage.removeItem('skillswap_token');
            
            this.updateUI();
            this.showSuccessMessage('Logged out successfully!');
        };
    }

    updateUI() {
        const userName = document.getElementById('userName');
        const userEmail = document.getElementById('userEmail');
        const userAvatar = document.getElementById('userAvatar');
        const avatarFallback = document.getElementById('avatarFallback');
        
        if (this.currentUser && userName) {
            userName.textContent = this.currentUser.name || 'User';
            userEmail.textContent = this.currentUser.email || 'user@example.com';
            
            if (this.currentUser.avatar && userAvatar) {
                userAvatar.src = this.currentUser.avatar;
                userAvatar.style.display = 'block';
                if (avatarFallback) avatarFallback.style.display = 'none';
            } else if (avatarFallback) {
                avatarFallback.textContent = (this.currentUser.name || 'U').charAt(0).toUpperCase();
                avatarFallback.style.display = 'flex';
                if (userAvatar) userAvatar.style.display = 'none';
            }
        } else {
            // Reset to default state
            userName.textContent = 'Guest User';
            userEmail.textContent = 'Not logged in';
            if (avatarFallback) {
                avatarFallback.textContent = 'G';
                avatarFallback.style.display = 'flex';
            }
            if (userAvatar) {
                userAvatar.style.display = 'none';
            }
        }
    }

    showSuccessMessage(message) {
        // Use the toast system from app.js
        if (window.showToast) {
            window.showToast(message, 'success');
        }
    }

    showErrorMessage(message) {
        if (window.showToast) {
            window.showToast(message, 'error');
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getToken() {
        return this.token;
    }

    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Method to check if user has permission for specific actions
    hasPermission(action) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        // Define user permissions
        const permissions = {
            'read': true,
            'write': true,
            'delete': false,
            'admin': false
        };
        
        return permissions[action] || false;
    }

    // Update user profile
    updateProfile(userData) {
        if (this.isAuthenticated()) {
            this.currentUser = { ...this.currentUser, ...userData };
            localStorage.setItem('skillswap_user', JSON.stringify(this.currentUser));
            this.updateUI();
        }
    }
}

// Create global auth instance
const auth = new AuthManager();

// Export for use in other files
window.auth = auth;