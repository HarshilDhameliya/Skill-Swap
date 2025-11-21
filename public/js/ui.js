// UI Module - Handles UI interactions and utilities
class UIManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupThemeToggle();
        this.setupMobileMenu();
        this.setupTooltips();
        this.setupAnimations();
        this.setupScrollEffects();
    }

    setupThemeToggle() {
        const savedTheme = localStorage.getItem('skillswap_theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.addThemeToggle();
    }

    addThemeToggle() {
        const themeToggle = document.createElement('button');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        themeToggle.className = 'theme-toggle';
        themeToggle.setAttribute('aria-label', 'Toggle dark mode');

        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';

            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('skillswap_theme', newTheme);

            const icon = themeToggle.querySelector('i');
            icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        });

        const sidebarFooter = document.querySelector('.sidebar-footer');
        if (sidebarFooter) {
            sidebarFooter.insertBefore(themeToggle, sidebarFooter.firstChild);
        }
    }

    setupMobileMenu() {
        const handleResize = () => {
            const isMobile = window.innerWidth <= 768;
            const sidebar = document.getElementById('sidebar');

            if (sidebar) {
                sidebar.classList.toggle('mobile', isMobile);
            }
        };

        window.addEventListener('resize', handleResize);
        handleResize();
    }

    setupTooltips() {
        const tooltipElements = document.querySelectorAll('[data-tooltip]');

        tooltipElements.forEach(element => {
            element.addEventListener('mouseenter', (e) => {
                this.showTooltip(e.target);
            });

            element.addEventListener('mouseleave', () => {
                this.hideTooltip();
            });
        });
    }

    showTooltip(element) {
        const tooltipText = element.getAttribute('data-tooltip');
        if (!tooltipText) return;

        this.hideTooltip();

        const tooltip = document.createElement('div');
        tooltip.className = 'ui-tooltip';
        tooltip.textContent = tooltipText;

        document.body.appendChild(tooltip);

        const rect = element.getBoundingClientRect();
        tooltip.style.left = `${rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2)}px`;
        tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;

        setTimeout(() => {
            tooltip.style.opacity = '1';
            tooltip.style.transform = 'translateY(-5px)';
        }, 10);
    }

    hideTooltip() {
        const existingTooltip = document.querySelector('.ui-tooltip');
        if (existingTooltip) existingTooltip.remove();
    }

    setupAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                }
            });
        }, observerOptions);

        const animatedElements = document.querySelectorAll('.skill-card, .stat-card, .category-card');
        animatedElements.forEach(el => observer.observe(el));
    }

    setupScrollEffects() {
        let lastScrollTop = 0;
        let scrollDirection = 'down';

        const handleScroll = () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            scrollDirection = scrollTop > lastScrollTop ? 'down' : 'up';
            lastScrollTop = scrollTop;

            const topBar = document.querySelector('.top-bar');
            const hero = document.querySelector('.hero');

            if (topBar) {
                topBar.classList.toggle('scrolled', scrollTop > 100);
            }

            if (hero && scrollDirection === 'down') {
                hero.style.transform = `translateY(${scrollTop * 0.5}px)`;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
    }

    // Modal Management
    showModal(content, title = '') {
        this.hideModal();

        const modal = document.createElement('div');
        modal.className = 'ui-modal';
        modal.innerHTML = `
            <div class="modal-overlay">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>${title}</h3>
                        <button class="modal-close" onclick="ui.hideModal()">&times;</button>
                    </div>
                    <div class="modal-body">${content}</div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        setTimeout(() => modal.classList.add('show'), 10);
    }

    hideModal() {
        const modal = document.querySelector('.ui-modal');
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => modal.remove(), 300);
        }
    }

    // Loading state
    showLoading(element) {
        if (!element) return;

        element.classList.add('loading');
        element.disabled = true;

        element.dataset.originalContent = element.innerHTML;
        element.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
    }

    hideLoading(element) {
        if (!element || !element.dataset.originalContent) return;

        element.classList.remove('loading');
        element.disabled = false;
        element.innerHTML = element.dataset.originalContent;

        delete element.dataset.originalContent;
    }

    // Form Validation
    validateForm(form) {
        const errors = [];
        const formData = new FormData(form);

        const rules = {
            skillTitle: { required: true, minLength: 3, pattern: /^[a-zA-Z0-9\s]+$/ },
            skillDescription: { required: true, minLength: 10 },
            skillCategory: { required: true },
            skillLevel: { required: true }
        };

        for (const [field, rule] of Object.entries(rules)) {
            const value = formData.get(field);
            const error = this.validateField(value, rule, field);

            if (error) {
                errors.push(error);
                this.showFieldError(field, error);
            } else {
                this.hideFieldError(field);
            }
        }

        return errors.length === 0;
    }

    validateField(value, rule, fieldName) {
        if (rule.required && (!value || value.trim() === '')) {
            return { field: fieldName, message: 'This field is required' };
        }

        if (rule.minLength && value.length < rule.minLength) {
            return { field: fieldName, message: `Must be at least ${rule.minLength} characters` };
        }

        if (rule.pattern && !rule.pattern.test(value)) {
            return { field: fieldName, message: 'Invalid format' };
        }

        return null;
    }

    showFieldError(field, error) {
        const input = document.querySelector(`[name="${field}"]`);
        if (!input) return;

        input.classList.add('error');

        let errorElement = input.parentNode.querySelector('.error-message');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            input.parentNode.appendChild(errorElement);
        }

        errorElement.textContent = error.message;
    }

    hideFieldError(field) {
        const input = document.querySelector(`[name="${field}"]`);
        if (!input) return;

        input.classList.remove('error');

        const errorElement = input.parentNode.querySelector('.error-message');
        if (errorElement) errorElement.remove();
    }

    // Notification System
    showNotification(message, type = 'info', duration = 5000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;

        const icon = type === 'success'
            ? 'check-circle'
            : type === 'error'
            ? 'exclamation-circle'
            : 'info-circle';

        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${icon}"></i>
                <span>${message}</span>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.classList.add('hide');
                setTimeout(() => notification.remove(), 300);
            }
        }, duration);
    }

    // Utilities
    debounce(func, wait) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    throttle(func, limit) {
        let inThrottle = false;
        return (...args) => {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => (inThrottle = false), limit);
            }
        };
    }

    // File Upload
    handleFileUpload(input, callback) {
        const file = input.files[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm'];
        if (!allowedTypes.includes(file.type)) {
            this.showNotification('Invalid file type. Upload image or video.', 'error');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            this.showNotification('File must be under 10MB', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => callback(e.target.result);
        reader.readAsDataURL(file);
    }

    // Local Storage
    saveToLocalStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error('LS save failed:', e);
        }
    }

    getFromLocalStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('LS read failed:', e);
            return null;
        }
    }

    removeFromLocalStorage(key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error('LS remove failed:', e);
        }
    }
}

// Create global UI instance
const ui = new UIManager();
window.ui = ui;
