// Application State
const AppState = {
    currentUser: null,
    currentPage: 'dashboard',
    skills: [],
    conversations: [],
    currentConversation: null,
    isLoading: false
};

// DOM Elements
const elements = {
    sidebar: document.getElementById('sidebar'),
    mainContent: document.getElementById('mainContent'),
    pageContent: document.getElementById('pageContent'),
    loadingScreen: document.getElementById('loadingScreen'),
    sidebarToggle: document.getElementById('sidebarToggle'),
    searchInput: document.getElementById('searchInput'),
    messageBadge: document.getElementById('messageBadge'),
    toastContainer: document.getElementById('toastContainer')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', function () {
    try {
        checkAuthentication();
        setupEventListeners();
        hideLoading();
    } catch (error) {
        console.error('Error initializing app:', error);
        hideLoading();
        showToast('Error loading application. Please refresh the page.', 'error');
    }
});

function checkAuthentication() {
    const savedUser = localStorage.getItem('skillswap_user');
    const authPage = document.getElementById('authPage');
    const mainApp = document.getElementById('mainApp');
    
    if (!savedUser) {
        // Show auth page, hide main app
        if (authPage) authPage.classList.remove('hidden');
        if (mainApp) mainApp.classList.add('hidden');
        setupAuthForms();
    } else {
        // User is authenticated, show main app
        AppState.currentUser = JSON.parse(savedUser);
        if (authPage) authPage.classList.add('hidden');
        if (mainApp) mainApp.classList.remove('hidden');
        initializeApp();
        // Try to load from API first, fallback to mock data
        if (AppState.currentPage === 'dashboard') {
            loadSkills();
        } else {
            loadMockData();
        }
        updateMessageBadge();
    }
}

function setupAuthForms() {
    // Tab switching
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Update tabs
            document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // Update forms
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            if (targetTab === 'login') {
                document.getElementById('loginForm').classList.add('active');
            } else {
                document.getElementById('registerForm').classList.add('active');
            }
        });
    });

    // Password toggle
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', function() {
            const input = this.parentElement.querySelector('input');
            const icon = this.querySelector('i');
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });

    // Login form
    const loginForm = document.getElementById('loginFormElement');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Register form
    const registerForm = document.getElementById('registerFormElement');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

    try {
        if (window.api && navigator.onLine) {
            try {
                const response = await window.api.login({ email, password });
                if (response.success) {
                    const userData = {
                        id: response.user.id,
                        name: response.user.name,
                        email: response.user.email,
                        avatar: response.user.avatar
                    };
                    localStorage.setItem('skillswap_user', JSON.stringify(userData));
                    localStorage.setItem('skillswap_token', response.token);
                    AppState.currentUser = userData;
                    
                    showToast('Login successful!', 'success');
                    setTimeout(() => {
                        document.getElementById('authPage').classList.add('hidden');
                        document.getElementById('mainApp').classList.remove('hidden');
                        initializeApp();
                        updateUserProfile();
                        loadSkills();
                    }, 500);
                } else {
                    // Check if user doesn't exist
                    if (response.status === 401 || response.message?.toLowerCase().includes('not found') || 
                        response.message?.toLowerCase().includes("doesn't exist") ||
                        response.message?.toLowerCase().includes('register first')) {
                        showToast('Account not found. Please register first.', 'warning');
                        setTimeout(() => {
                            switchToRegisterTab(email);
                        }, 1000);
                    } else {
                        showToast(response.message || 'Login failed. Please check your credentials.', 'error');
                    }
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            } catch (error) {
                // Handle API errors
                if (error.status === 401 || error.response?.status === 401) {
                    const errorMessage = error.response?.message || error.message || 'Account not found';
                    if (errorMessage.toLowerCase().includes('register') || 
                        errorMessage.toLowerCase().includes('not found')) {
                        showToast('Account not found. Please register first.', 'warning');
                        setTimeout(() => {
                            switchToRegisterTab(email);
                        }, 1000);
                    } else {
                        showToast(errorMessage, 'error');
                    }
                } else {
                    showToast(error.response?.message || error.message || 'Login failed. Please try again.', 'error');
                }
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        } else {
            // Mock login for offline - check if user exists in localStorage
            const allUsers = JSON.parse(localStorage.getItem('skillswap_all_users') || '[]');
            const existingUser = allUsers.find(u => u.email === email);
            
            if (!existingUser) {
                // User doesn't exist, redirect to register
                showToast('Account not found. Please register first.', 'warning');
                setTimeout(() => {
                    switchToRegisterTab(email);
                }, 1000);
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                return;
            }
            
            // Check password
            if (existingUser.password !== password) {
                showToast('Invalid password. Please try again.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                return;
            }
            
            // Login successful
            const userData = {
                id: existingUser.id,
                name: existingUser.name,
                email: existingUser.email,
                avatar: existingUser.avatar
            };
            localStorage.setItem('skillswap_user', JSON.stringify(userData));
            AppState.currentUser = userData;
            showToast('Login successful!', 'success');
            setTimeout(() => {
                document.getElementById('authPage').classList.add('hidden');
                document.getElementById('mainApp').classList.remove('hidden');
                initializeApp();
                updateUserProfile();
                loadSkills();
            }, 500);
        }
    } catch (error) {
        console.error('Login error:', error);
        // Check if it's a 401 or user not found error
        if (error.message?.includes('401') || error.message?.toLowerCase().includes('not found')) {
            showToast('Account not found. Please register first.', 'warning');
            setTimeout(() => {
                switchToRegisterTab(email);
            }, 1000);
        } else {
            showToast('Login failed. Please try again.', 'error');
        }
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

function switchToRegisterTab(email) {
    // Switch to register tab
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="register"]').classList.add('active');
    
    // Switch forms
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById('registerForm').classList.add('active');
    
    // Pre-fill email if provided
    if (email) {
        const registerEmailInput = document.getElementById('registerEmail');
        if (registerEmailInput) {
            registerEmailInput.value = email;
            registerEmailInput.focus();
        }
    }
    
    // Focus on name field
    const nameInput = document.getElementById('registerName');
    if (nameInput) {
        nameInput.focus();
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;

    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }

    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';

    try {
        if (window.api && navigator.onLine) {
            const response = await window.api.register({ name, email, password });
            if (response.success) {
                const userData = {
                    id: response.user.id,
                    name: response.user.name,
                    email: response.user.email,
                    avatar: response.user.avatar
                };
                localStorage.setItem('skillswap_user', JSON.stringify(userData));
                AppState.currentUser = userData;
                
                showToast('Registration successful! You can now login.', 'success');
                setTimeout(() => {
                    // Auto-login after registration
                    document.getElementById('authPage').classList.add('hidden');
                    document.getElementById('mainApp').classList.remove('hidden');
                    initializeApp();
                    updateUserProfile();
                    loadSkills();
                }, 1000);
            } else {
                // Check if user already exists
                if (response.message?.toLowerCase().includes('already exists') || 
                    response.message?.toLowerCase().includes('already registered')) {
                    showToast('This email is already registered. Please login instead.', 'warning');
                    setTimeout(() => {
                        switchToLoginTab(email);
                    }, 1000);
                } else {
                    showToast(response.message || 'Registration failed', 'error');
                }
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        } else {
            // Mock register for offline - check if user already exists
            const allUsers = JSON.parse(localStorage.getItem('skillswap_all_users') || '[]');
            const existingUser = allUsers.find(u => u.email === email);
            
            if (existingUser) {
                showToast('This email is already registered. Please login instead.', 'warning');
                setTimeout(() => {
                    switchToLoginTab(email);
                }, 1000);
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                return;
            }
            
            // Create new user
            const userData = {
                id: Date.now().toString(),
                name: name,
                email: email,
                avatar: null,
                password: password // Store for offline login
            };
            
            // Save to all users list
            allUsers.push(userData);
            localStorage.setItem('skillswap_all_users', JSON.stringify(allUsers));
            
            // Set as current user
            const currentUserData = {
                id: userData.id,
                name: userData.name,
                email: userData.email,
                avatar: userData.avatar
            };
            localStorage.setItem('skillswap_user', JSON.stringify(currentUserData));
            AppState.currentUser = currentUserData;
            
            showToast('Registration successful! You can now login.', 'success');
            setTimeout(() => {
                document.getElementById('authPage').classList.add('hidden');
                document.getElementById('mainApp').classList.remove('hidden');
                initializeApp();
                updateUserProfile();
                loadSkills();
            }, 1000);
        }
    } catch (error) {
        console.error('Registration error:', error);
        // Check if it's a duplicate user error
        if (error.message?.toLowerCase().includes('already exists') || 
            error.message?.toLowerCase().includes('already registered')) {
            showToast('This email is already registered. Please login instead.', 'warning');
            setTimeout(() => {
                switchToLoginTab(email);
            }, 1000);
        } else {
            showToast('Registration failed. Please try again.', 'error');
        }
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

function switchToLoginTab(email) {
    // Switch to login tab
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="login"]').classList.add('active');
    
    // Switch forms
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById('loginForm').classList.add('active');
    
    // Pre-fill email if provided
    if (email) {
        const loginEmailInput = document.getElementById('loginEmail');
        if (loginEmailInput) {
            loginEmailInput.value = email;
            loginEmailInput.focus();
        }
    }
    
    // Focus on password field
    const passwordInput = document.getElementById('loginPassword');
    if (passwordInput) {
        passwordInput.focus();
    }
}

// Handle page visibility changes
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && AppState.currentPage === 'dashboard') {
        // Reload data when page becomes visible
        loadSkills();
    }
});

// Handle online/offline status
window.addEventListener('online', function() {
    showToast('Connection restored', 'success');
    if (AppState.currentPage === 'dashboard') {
        loadSkills();
    }
});

window.addEventListener('offline', function() {
    showToast('You are offline. Some features may not work.', 'warning');
});

function initializeApp() {
    const savedUser = localStorage.getItem('skillswap_user');
    if (savedUser) {
        AppState.currentUser = JSON.parse(savedUser);
        updateUserProfile();
        // Also update profile page if it's the current page
        if (AppState.currentPage === 'profile') {
            loadProfileData();
        }
    }

    showPage(AppState.currentPage);
    updateMessageBadge();
    
    // Load skills from API or use mock data
    if (AppState.currentPage === 'dashboard') {
        loadSkills();
    }
}

function setupEventListeners() {
    if (elements.sidebarToggle) {
        elements.sidebarToggle.addEventListener('click', toggleSidebar);
    }

    // Keyboard shortcut for sidebar toggle (Ctrl/Cmd + B)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
            e.preventDefault();
            toggleSidebar();
        }
        // Escape key to close sidebar on mobile
        if (e.key === 'Escape' && window.innerWidth <= 768) {
            elements.sidebar?.classList.remove('mobile-open');
        }
    });

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            showPage(page);
            // Close mobile sidebar after navigation
            if (window.innerWidth <= 768) {
                elements.sidebar?.classList.remove('mobile-open');
            }
        });
    });

    const messagesBtn = document.getElementById('messagesBtn');
    if (messagesBtn) messagesBtn.addEventListener('click', () => showPage('messages'));

    const postSkillBtn = document.getElementById('postSkillBtn');
    if (postSkillBtn) postSkillBtn.addEventListener('click', () => showPage('post'));

    if (elements.searchInput) elements.searchInput.addEventListener('input', handleSearch);

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    const settingsLink = document.querySelector('.settings-link');
    if (settingsLink) {
        settingsLink.addEventListener('click', function(e) {
            e.preventDefault();
            showPage('settings');
        });
    }

    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', saveSettings);

    const resetSettingsBtn = document.getElementById('resetSettingsBtn');
    if (resetSettingsBtn) resetSettingsBtn.addEventListener('click', resetSettings);

    const skillForm = document.getElementById('skillForm');
    if (skillForm) skillForm.addEventListener('submit', handleSkillSubmission);
    
    const applyFiltersBtn = document.getElementById('applyFilters');
    if (applyFiltersBtn) applyFiltersBtn.addEventListener('click', () => {
        loadBrowseSkills();
    });

    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendMessageBtn');

    if (messageInput && sendBtn) {
        messageInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                sendMessage();
            }
        });
        sendBtn.addEventListener('click', sendMessage);
    }
}

function toggleSidebar() {
    if (window.innerWidth <= 768) {
        // Mobile: toggle visibility
        elements.sidebar.classList.toggle('mobile-open');
    } else {
        // Desktop: toggle collapsed state
        elements.sidebar.classList.toggle('collapsed');
    }
    const icon = elements.sidebarToggle.querySelector('i');
    if (elements.sidebar.classList.contains('collapsed') || elements.sidebar.classList.contains('mobile-open')) {
        icon.className = 'fas fa-bars';
    } else {
        icon.className = 'fas fa-times';
    }
}

function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
        page.classList.add('hidden');
    });
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));

    const targetPage = document.getElementById(pageName);
    if (targetPage) {
        targetPage.classList.add('active');
        targetPage.classList.remove('hidden');
    }

    const activeNavLink = document.querySelector(`[data-page="${pageName}"]`);
    if (activeNavLink) activeNavLink.classList.add('active');

    AppState.currentPage = pageName;

    updatePageTitle(pageName);
    
    // Load page-specific data
    if (pageName === 'dashboard') {
        renderSkills();
    } else if (pageName === 'browse') {
        loadBrowseSkills();
    } else if (pageName === 'messages') {
        loadConversations();
    } else if (pageName === 'settings') {
        loadSettings();
    } else if (pageName === 'community') {
        loadCommunityData();
    } else if (pageName === 'profile') {
        loadProfileData();
    }
}

function updatePageTitle(pageName) {
    const titles = {
        dashboard: 'SkillSwap - Dashboard',
        browse: 'SkillSwap - Browse Skills',
        post: 'SkillSwap - Post Skill',
        messages: 'SkillSwap - Messages',
        community: 'SkillSwap - Community',
        profile: 'SkillSwap - Profile',
        settings: 'SkillSwap - Settings',
        about: 'SkillSwap - About & Help'
    };
    document.title = titles[pageName] || 'SkillSwap';
}

// Community Functions
function loadCommunityData() {
    loadFeaturedMembers();
    loadDiscussions();
    loadContributors();
    loadActivities();
}

function loadFeaturedMembers() {
    const members = [
        {
            id: 1,
            name: 'Sarah Chen',
            avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
            role: 'Expert Teacher',
            skills: ['Web Development', 'React', 'TypeScript'],
            rating: 4.9,
            students: 156,
            online: true
        },
        {
            id: 2,
            name: 'Alex Rivera',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
            role: 'Design Mentor',
            skills: ['UI/UX Design', 'Figma', 'Prototyping'],
            rating: 4.8,
            students: 134,
            online: false
        },
        {
            id: 3,
            name: 'Mike Johnson',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
            role: 'Marketing Guru',
            skills: ['Digital Marketing', 'SEO', 'Content Strategy'],
            rating: 4.7,
            students: 98,
            online: true
        },
        {
            id: 4,
            name: 'Emma Wilson',
            avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
            role: 'Photography Expert',
            skills: ['Photography', 'Lightroom', 'Composition'],
            rating: 4.9,
            students: 87,
            online: false
        },
        {
            id: 5,
            name: 'David Lee',
            avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf8f9d7?w=100&h=100&fit=crop&crop=face',
            role: 'Music Instructor',
            skills: ['Guitar', 'Music Theory', 'Songwriting'],
            rating: 4.8,
            students: 112,
            online: true
        },
        {
            id: 6,
            name: 'Lisa Anderson',
            avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=face',
            role: 'Language Teacher',
            skills: ['Spanish', 'French', 'Language Learning'],
            rating: 4.9,
            students: 203,
            online: true
        }
    ];

    const membersGrid = document.getElementById('membersGrid');
    if (!membersGrid) return;

    membersGrid.innerHTML = '';
    members.forEach(member => {
        membersGrid.appendChild(createMemberCard(member));
    });
}

function createMemberCard(member) {
    const card = document.createElement('div');
    card.className = 'member-card';
    
    const avatarInitial = member.name.charAt(0);
    const skillsList = member.skills.slice(0, 2).join(', ');
    
    card.innerHTML = `
        <div class="member-avatar-container">
            <div class="member-avatar">
                <img src="${member.avatar}" alt="${member.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="avatar-fallback" style="display: none;">${avatarInitial}</div>
            </div>
            ${member.online ? '<span class="online-indicator"></span>' : ''}
        </div>
        <div class="member-info">
            <h3>${member.name}</h3>
            <p class="member-role">${member.role}</p>
            <div class="member-rating">
                <i class="fas fa-star"></i>
                <span>${member.rating}</span>
                <span class="member-students">${member.students} students</span>
            </div>
            <div class="member-skills">
                <i class="fas fa-tags"></i>
                <span>${skillsList}</span>
            </div>
            <button class="btn btn-primary btn-small" style="width: 100%; margin-top: 12px;">
                <i class="fas fa-user-plus"></i>
                Connect
            </button>
        </div>
    `;

    return card;
}

function loadDiscussions() {
    const discussions = [
        {
            id: 1,
            title: 'Best practices for teaching React to beginners?',
            author: 'Sarah Chen',
            authorAvatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face',
            category: 'Teaching Tips',
            replies: 24,
            views: 156,
            time: '2 hours ago',
            pinned: true
        },
        {
            id: 2,
            title: 'How to structure a skill exchange session?',
            author: 'Alex Rivera',
            authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face',
            category: 'General Discussion',
            replies: 18,
            views: 98,
            time: '5 hours ago',
            pinned: false
        },
        {
            id: 3,
            title: 'Looking for a photography mentor in NYC',
            author: 'Emma Wilson',
            authorAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop&crop=face',
            category: 'Mentorship',
            replies: 12,
            views: 67,
            time: '1 day ago',
            pinned: false
        },
        {
            id: 4,
            title: 'Share your success stories!',
            author: 'Mike Johnson',
            authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face',
            category: 'Success Stories',
            replies: 45,
            views: 234,
            time: '2 days ago',
            pinned: true
        }
    ];

    const discussionsList = document.getElementById('discussionsList');
    if (!discussionsList) return;

    discussionsList.innerHTML = '';
    discussions.forEach(discussion => {
        discussionsList.appendChild(createDiscussionCard(discussion));
    });
}

function createDiscussionCard(discussion) {
    const card = document.createElement('div');
    card.className = `discussion-card ${discussion.pinned ? 'pinned' : ''}`;
    
    card.innerHTML = `
        <div class="discussion-header">
            <div class="discussion-author">
                <img src="${discussion.authorAvatar}" alt="${discussion.author}">
                <div>
                    <strong>${discussion.author}</strong>
                    <span class="discussion-time">${discussion.time}</span>
                </div>
            </div>
            ${discussion.pinned ? '<span class="pinned-badge"><i class="fas fa-thumbtack"></i> Pinned</span>' : ''}
        </div>
        <h3 class="discussion-title">${discussion.title}</h3>
        <div class="discussion-meta">
            <span class="discussion-category">${discussion.category}</span>
            <div class="discussion-stats">
                <span><i class="fas fa-comments"></i> ${discussion.replies}</span>
                <span><i class="fas fa-eye"></i> ${discussion.views}</span>
            </div>
        </div>
    `;

    card.addEventListener('click', () => {
        showToast(`Opening discussion: ${discussion.title}`, 'info');
    });

    return card;
}

function loadContributors() {
    const contributors = [
        { name: 'Sarah Chen', contributions: 234, avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face', rank: 1 },
        { name: 'Alex Rivera', contributions: 198, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face', rank: 2 },
        { name: 'Mike Johnson', contributions: 167, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face', rank: 3 },
        { name: 'Emma Wilson', contributions: 145, avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop&crop=face', rank: 4 },
        { name: 'David Lee', contributions: 132, avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf8f9d7?w=40&h=40&fit=crop&crop=face', rank: 5 }
    ];

    const contributorsList = document.getElementById('contributorsList');
    if (!contributorsList) return;

    contributorsList.innerHTML = '';
    contributors.forEach(contributor => {
        contributorsList.appendChild(createContributorCard(contributor));
    });
}

function createContributorCard(contributor) {
    const card = document.createElement('div');
    card.className = 'contributor-card';
    
    const medal = contributor.rank === 1 ? '🥇' : contributor.rank === 2 ? '🥈' : contributor.rank === 3 ? '🥉' : '';
    
    card.innerHTML = `
        <div class="contributor-rank">${contributor.rank}${medal}</div>
        <div class="contributor-avatar">
            <img src="${contributor.avatar}" alt="${contributor.name}">
        </div>
        <div class="contributor-info">
            <h4>${contributor.name}</h4>
            <p>${contributor.contributions} contributions</p>
        </div>
        <div class="contributor-badge">
            <i class="fas fa-trophy"></i>
        </div>
    `;

    return card;
}

function loadActivities() {
    const activities = [
        { type: 'skill_posted', user: 'Sarah Chen', action: 'posted a new skill', skill: 'Advanced React Patterns', time: '10 minutes ago', icon: 'fa-plus-circle', color: 'primary' },
        { type: 'skill_learned', user: 'Alex Rivera', action: 'completed learning', skill: 'UI/UX Design Fundamentals', time: '1 hour ago', icon: 'fa-check-circle', color: 'success' },
        { type: 'connection', user: 'Mike Johnson', action: 'connected with', target: 'Emma Wilson', time: '2 hours ago', icon: 'fa-user-plus', color: 'info' },
        { type: 'review', user: 'David Lee', action: 'left a review for', skill: 'Guitar for Beginners', rating: 5, time: '3 hours ago', icon: 'fa-star', color: 'warning' },
        { type: 'discussion', user: 'Lisa Anderson', action: 'started a discussion', topic: 'Language Learning Tips', time: '5 hours ago', icon: 'fa-comments', color: 'primary' }
    ];

    const activitiesList = document.getElementById('activitiesList');
    if (!activitiesList) return;

    activitiesList.innerHTML = '';
    activities.forEach(activity => {
        activitiesList.appendChild(createActivityCard(activity));
    });
}

function createActivityCard(activity) {
    const card = document.createElement('div');
    card.className = 'activity-card';
    
    let activityText = '';
    if (activity.skill) {
        activityText = `${activity.user} ${activity.action} <strong>${activity.skill}</strong>`;
    } else if (activity.target) {
        activityText = `${activity.user} ${activity.action} <strong>${activity.target}</strong>`;
    } else if (activity.topic) {
        activityText = `${activity.user} ${activity.action}: <strong>${activity.topic}</strong>`;
    }
    
    const ratingStars = activity.rating ? '<span class="activity-rating">' + '⭐'.repeat(activity.rating) + '</span>' : '';
    
    card.innerHTML = `
        <div class="activity-icon ${activity.color}">
            <i class="fas ${activity.icon}"></i>
        </div>
        <div class="activity-content">
            <p>${activityText} ${ratingStars}</p>
            <span class="activity-time">${activity.time}</span>
        </div>
    `;

    return card;
}

function updateUserProfile() {
    if (!AppState.currentUser) return;

    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const userAvatar = document.getElementById('userAvatar');
    const avatarFallback = document.getElementById('avatarFallback');

    if (userName) userName.textContent = AppState.currentUser.name;
    if (userEmail) userEmail.textContent = AppState.currentUser.email;

    if (AppState.currentUser.avatar && userAvatar) {
        userAvatar.src = AppState.currentUser.avatar;
        userAvatar.style.display = 'block';
        if (avatarFallback) avatarFallback.style.display = 'none';
    } else if (avatarFallback) {
        avatarFallback.textContent = AppState.currentUser.name.charAt(0).toUpperCase();
        avatarFallback.style.display = 'flex';
        if (userAvatar) userAvatar.style.display = 'none';
    }
}

function loadProfileData() {
    // Get current user from AppState or localStorage
    const currentUser = AppState.currentUser || JSON.parse(localStorage.getItem('skillswap_user') || 'null');
    
    if (!currentUser) {
        // If no user, redirect to login
        showToast('Please login to view your profile', 'warning');
        setTimeout(() => {
            document.getElementById('mainApp').classList.add('hidden');
            document.getElementById('authPage').classList.remove('hidden');
        }, 1000);
        return;
    }

    // Update profile page elements
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileAvatarImg = document.getElementById('profileAvatarImg');
    const profileAvatarFallback = document.getElementById('profileAvatarFallback');

    if (profileName) {
        profileName.textContent = currentUser.name || 'User';
    }

    if (profileEmail) {
        profileEmail.textContent = currentUser.email || 'No email';
    }

    // Update avatar
    if (currentUser.avatar && profileAvatarImg) {
        profileAvatarImg.src = currentUser.avatar;
        profileAvatarImg.style.display = 'block';
        profileAvatarImg.alt = currentUser.name || 'User';
        if (profileAvatarFallback) {
            profileAvatarFallback.style.display = 'none';
        }
    } else if (profileAvatarFallback) {
        const initial = (currentUser.name || 'U').charAt(0).toUpperCase();
        profileAvatarFallback.textContent = initial;
        profileAvatarFallback.style.display = 'flex';
        if (profileAvatarImg) {
            profileAvatarImg.style.display = 'none';
        }
    }

    // Also update sidebar user profile
    updateUserProfile();
}

function loadMockData() {
    // Only set mock data if skills array is empty
    if (AppState.skills.length === 0) {
        AppState.skills = [
            {
                id: 1,
                title: 'Web Development',
                description: 'Learn modern web development with React, Next.js, and TypeScript. Build responsive, performant applications with best practices.',
                category: 'Technology',
                level: 'Intermediate',
                rating: 4.8,
                image: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=250&fit=crop',
                instructor: 'Sarah Chen',
                instructorAvatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40',
                learners: 15,
                featured: true
            },
            {
                id: 2,
                title: 'UI/UX Design',
                description: 'Master the principles of user interface and experience design. Learn Figma, prototyping, and design thinking.',
                category: 'Design',
                level: 'Beginner',
                rating: 4.9,
                image: 'https://images.unsplash.com/photo-1559028012-481c04fa702d?w=400&h=250&fit=crop',
                instructor: 'Alex Rivera',
                instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40',
                learners: 23,
                featured: true
            },
            {
                id: 3,
                title: 'Digital Marketing',
                description: 'Learn SEO, social media marketing, and content strategy. Complete guide to digital marketing including analytics.',
                category: 'Marketing',
                level: 'Advanced',
                rating: 4.7,
                image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=250&fit=crop',
                instructor: 'Mike Johnson',
                instructorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40',
                learners: 8,
                featured: true
            },
            {
                id: 4,
                title: 'Photography',
                description: 'Master composition, lighting, and post-processing techniques. Learn photography fundamentals for stunning images.',
                category: 'Arts',
                level: 'Intermediate',
                rating: 4.6,
                image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=250&fit=crop',
                instructor: 'Emma Wilson',
                instructorAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40',
                learners: 12,
                featured: true
            }
        ];
    }

    if (AppState.conversations.length === 0) {
        AppState.conversations = [
            {
                id: 1,
                name: 'Sarah Chen',
                avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40',
                lastMessage: 'Great! When should we start?',
                time: '5 min ago',
                unread: 2,
                online: true
            }
        ];
    }

    if (AppState.currentPage === 'dashboard') renderSkills();
    if (AppState.currentPage === 'messages') renderConversations();
}

function loadSkills() {
    if (AppState.isLoading) return;
    
    AppState.isLoading = true;
    const skillsGrid = document.getElementById('skillsGrid');
    
    if (skillsGrid && AppState.skills.length === 0) {
        skillsGrid.innerHTML = '<div class="loading-overlay"><div class="loading-spinner-small"></div></div>';
    }
    
    if (window.api && navigator.onLine) {
        window.api.getSkills()
            .then(response => {
                AppState.isLoading = false;
                if (response.success && response.skills) {
                    AppState.skills = response.skills;
                    renderSkills();
                } else {
                    loadMockData();
                }
            })
            .catch(error => {
                AppState.isLoading = false;
                console.error('Error loading skills:', error);
                // Fallback to mock data
                loadMockData();
            });
    } else {
        AppState.isLoading = false;
        loadMockData();
    }
}

function loadBrowseSkills() {
    const categoryFilter = document.getElementById('categoryFilter');
    const levelFilter = document.getElementById('levelFilter');
    const formatFilter = document.getElementById('formatFilter');
    const browseSkillsGrid = document.getElementById('browseSkillsGrid');
    
    if (!browseSkillsGrid) return;
    
    const filters = {};
    if (categoryFilter && categoryFilter.value !== 'all') {
        filters.category = categoryFilter.value;
    }
    if (levelFilter && levelFilter.value !== 'all') {
        filters.level = levelFilter.value;
    }
    if (formatFilter && formatFilter.value !== 'all') {
        filters.format = formatFilter.value;
    }
    
    // Show loading state
    browseSkillsGrid.innerHTML = '<div class="loading-overlay"><div class="loading-spinner-small"></div></div>';
    
    if (window.api && navigator.onLine) {
        window.api.getSkills(filters)
            .then(response => {
                browseSkillsGrid.innerHTML = '';
                if (response.success && response.skills && response.skills.length > 0) {
                    response.skills.forEach(skill => {
                        browseSkillsGrid.appendChild(createSkillCard(skill));
                    });
                } else {
                    browseSkillsGrid.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">
                                <i class="fas fa-search"></i>
                            </div>
                            <h3>No Skills Found</h3>
                            <p>Try adjusting your filters or check back later.</p>
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error('Error loading browse skills:', error);
                browseSkillsGrid.innerHTML = '';
                // Fallback to filtered mock data
                const filtered = AppState.skills.filter(skill => {
                    if (filters.category && skill.category?.toLowerCase() !== filters.category.toLowerCase()) return false;
                    if (filters.level && skill.level?.toLowerCase() !== filters.level.toLowerCase()) return false;
                    if (filters.format && !skill.format?.includes(filters.format)) return false;
                    return true;
                });
                
                if (filtered.length > 0) {
                    filtered.forEach(skill => {
                        browseSkillsGrid.appendChild(createSkillCard(skill));
                    });
                } else {
                    browseSkillsGrid.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">
                                <i class="fas fa-search"></i>
                            </div>
                            <h3>No Skills Found</h3>
                            <p>Try adjusting your filters.</p>
                        </div>
                    `;
                }
            });
    } else {
        browseSkillsGrid.innerHTML = '';
        const filtered = AppState.skills.length > 0 ? AppState.skills.filter(skill => {
            if (filters.category && skill.category?.toLowerCase() !== filters.category.toLowerCase()) return false;
            if (filters.level && skill.level?.toLowerCase() !== filters.level.toLowerCase()) return false;
            if (filters.format && !skill.format?.includes(filters.format)) return false;
            return true;
        }) : [];
        
        if (filtered.length > 0) {
            filtered.forEach(skill => {
                browseSkillsGrid.appendChild(createSkillCard(skill));
            });
        } else {
            browseSkillsGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-search"></i>
                    </div>
                    <h3>No Skills Found</h3>
                    <p>Try adjusting your filters or post a new skill!</p>
                </div>
            `;
        }
    }
}

function renderSkills() {
    const skillsGrid = document.getElementById('skillsGrid');
    if (!skillsGrid) return;

    skillsGrid.innerHTML = '';

    if (AppState.skills.length === 0) {
        skillsGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-book-open"></i>
                </div>
                <h3>No Skills Available</h3>
                <p>Be the first to share a skill with the community!</p>
                <button class="btn btn-primary" onclick="showPage('post')">
                    <i class="fas fa-plus-circle"></i>
                    Post Your First Skill
                </button>
            </div>
        `;
        return;
    }

    AppState.skills.forEach(skill => {
        skillsGrid.appendChild(createSkillCard(skill));
    });
}

function createSkillCard(skill) {
    const card = document.createElement('div');
    card.className = 'skill-card fade-in';
    card.setAttribute('role', 'article');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Skill: ${skill.title} by ${skill.instructor || 'Anonymous'}`);

    const image = skill.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400';
    const instructor = skill.instructor || skill.postedBy || 'Anonymous';
    const instructorInitial = instructor.charAt(0).toUpperCase();
    const rating = skill.rating || 0;
    const category = skill.category || 'General';
    const level = skill.level || 'Beginner';
    const learners = skill.learners || Math.floor(Math.random() * 20) + 1;
    const available = Math.floor(Math.random() * 15) + 1;

    card.innerHTML = `
        <div class="skill-image" style="background-image: url('${image}');" role="img" aria-label="${skill.title}">
            <div class="skill-category-badge">${escapeHtml(category)}</div>
        </div>
        <div class="skill-content">
            <div class="skill-header">
                <h3 class="skill-title">${escapeHtml(skill.title)}</h3>
                <div class="skill-rating" aria-label="Rating: ${rating} out of 5">
                    <i class="fas fa-star" aria-hidden="true"></i>
                    <span>${rating}</span>
                </div>
            </div>
            <p class="skill-description">${escapeHtml(skill.description)}</p>
            <div class="skill-footer">
                <div class="skill-instructor-info">
                    <div class="instructor-avatar" aria-label="${escapeHtml(instructor)}">${instructorInitial}</div>
                    <div class="instructor-details">
                        <span class="instructor-name">${escapeHtml(instructor)}</span>
                        <span class="skill-level">${level}</span>
                    </div>
                </div>
                <div class="skill-availability">
                    <span class="available-count">${available} available</span>
                    <button class="btn btn-primary btn-small connect-btn" aria-label="Connect with ${escapeHtml(instructor)}">
                        Connect
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add click handler for connect button
    const connectBtn = card.querySelector('.connect-btn');
    if (connectBtn) {
        connectBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            connectBtn.disabled = true;
            connectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            setTimeout(() => {
                showToast(`Connecting with ${instructor}...`, 'info');
                connectBtn.disabled = false;
                connectBtn.innerHTML = 'Connect';
            }, 1000);
        });
    }

    // Keyboard navigation
    card.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            connectBtn?.click();
        }
    });

    return card;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function loadConversations() {
    const conversationsList = document.getElementById('conversationsList');
    if (!conversationsList) return;

    // Show loading state
    conversationsList.innerHTML = '<div class="loading-overlay"><div class="loading-spinner-small"></div></div>';

    const userId = AppState.currentUser?.id || '1'; // Fallback to mock user ID

    if (window.api && navigator.onLine) {
        window.api.getConversations(userId)
            .then(response => {
                conversationsList.innerHTML = '';
                if (response.success && response.conversations && response.conversations.length > 0) {
                    AppState.conversations = response.conversations;
                    response.conversations.forEach(conv => {
                        conversationsList.appendChild(createConversationElement(conv));
                    });
                    updateMessageBadge();
                } else {
                    renderEmptyConversations();
                    updateMessageBadge();
                }
            })
            .catch(error => {
                console.error('Error loading conversations:', error);
                conversationsList.innerHTML = '';
                // Fallback to mock data
                if (AppState.conversations.length === 0) {
                    loadMockData();
                }
                renderConversations();
            });
    } else {
        conversationsList.innerHTML = '';
        renderConversations();
    }
}

function renderEmptyConversations() {
    const conversationsList = document.getElementById('conversationsList');
    if (!conversationsList) return;
    
    conversationsList.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">
                <i class="fas fa-comments"></i>
            </div>
            <h3>No Conversations Yet</h3>
            <p>Start connecting with other members to begin messaging!</p>
        </div>
    `;
}

function renderConversations() {
    const conversationsList = document.getElementById('conversationsList');
    if (!conversationsList) return;

    conversationsList.innerHTML = '';

    if (AppState.conversations.length === 0) {
        renderEmptyConversations();
        updateMessageBadge();
        return;
    }

    AppState.conversations.forEach(conv => {
        conversationsList.appendChild(createConversationElement(conv));
    });
    updateMessageBadge();
}

function createConversationElement(conv) {
    const div = document.createElement('div');
    div.className = 'conversation';
    
    // Handle both API format and mock format
    const name = conv.name || conv.title || 'Unknown User';
    const avatar = conv.avatar || 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40';
    const lastMessage = conv.lastMessage || (conv.messages && conv.messages.length > 0 
        ? conv.messages[conv.messages.length - 1].message 
        : 'No messages yet');
    const time = conv.time || (conv.lastActivity 
        ? new Date(conv.lastActivity).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '');
    const unread = conv.unread || 0;
    const online = conv.online !== undefined ? conv.online : false;

    div.innerHTML = `
        <div class="conversation-header">
            <div class="user-avatar">
                <img src="${avatar}" alt="${name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="avatar-fallback" style="display: none;">${name.charAt(0).toUpperCase()}</div>
            </div>
            <div class="conversation-info">
                <h4>${escapeHtml(name)}</h4>
                <p>${online ? 'Online' : 'Offline'}</p>
            </div>
            ${unread > 0 ? `<span class="badge">${unread}</span>` : ''}
        </div>
        <div class="conversation-body">
            <p>${escapeHtml(lastMessage)}</p>
            <small>${time}</small>
        </div>
    `;

    div.addEventListener('click', function() {
        // Mark as active
        document.querySelectorAll('.conversation').forEach(c => c.classList.remove('active'));
        this.classList.add('active');
        openChat(conv);
    });

    return div;
}

function openChat(conversation) {
    AppState.currentConversation = conversation;
    
    // Update active conversation in list
    document.querySelectorAll('.conversation').forEach(conv => {
        conv.classList.remove('active');
    });
    
    // Update chat header
    const chatUserInfo = document.querySelector('.chat-header .chat-user-info');
    if (chatUserInfo) {
        const name = conversation.name || conversation.title || 'Unknown User';
        const avatar = conversation.avatar || 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40';
        const online = conversation.online !== undefined ? conversation.online : false;
        const initial = name.charAt(0).toUpperCase();
        
        chatUserInfo.innerHTML = `
            <div class="user-avatar">
                <img src="${avatar}" alt="${name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="avatar-fallback" style="display: ${avatar ? 'none' : 'flex'};">${initial}</div>
            </div>
            <div class="user-details">
                <h4>${escapeHtml(name)}</h4>
                <p>${online ? 'Online' : 'Offline'}</p>
            </div>
        `;
    }
    
    // Load messages
    loadMessages(conversation.id);
}

function loadMessages(conversationId) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    chatMessages.innerHTML = '<div class="loading-overlay"><div class="loading-spinner-small"></div></div>';
    
    if (window.api && navigator.onLine) {
        window.api.getMessages(conversationId)
            .then(response => {
                chatMessages.innerHTML = '';
                if (response.success && response.messages && response.messages.length > 0) {
                    const currentUserId = AppState.currentUser?.id || '1';
                    response.messages.forEach(msg => {
                        const isSent = msg.senderId === currentUserId;
                        chatMessages.appendChild(createMessageElement(msg.message || msg.text, isSent, msg.timestamp));
                    });
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                } else {
                    renderEmptyChat();
                }
            })
            .catch(error => {
                console.error('Error loading messages:', error);
                chatMessages.innerHTML = '';
                renderEmptyChat();
            });
    } else {
        chatMessages.innerHTML = '';
        renderEmptyChat();
    }
}

function renderEmptyChat() {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    chatMessages.innerHTML = `
        <div class="empty-state" style="height: 100%; display: flex; flex-direction: column; justify-content: center; align-items: center;">
            <div class="empty-state-icon">
                <i class="fas fa-comments"></i>
            </div>
            <h3>No Messages Yet</h3>
            <p>Start the conversation by sending a message!</p>
        </div>
    `;
}

function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const searchInput = e.target;

    // Add debounce for better performance
    clearTimeout(searchInput.searchTimeout);
    searchInput.searchTimeout = setTimeout(() => {
        performSearch(query);
    }, 300);
}

function performSearch(query) {
    if (AppState.currentPage === 'browse') {
        const browseSkillsGrid = document.getElementById('browseSkillsGrid');
        if (!browseSkillsGrid) return;

        browseSkillsGrid.innerHTML = '';

        if (!query) {
            loadBrowseSkills();
            return;
        }

        const filteredSkills = AppState.skills.filter(skill =>
            skill.title.toLowerCase().includes(query) ||
            skill.description.toLowerCase().includes(query) ||
            (skill.category && skill.category.toLowerCase().includes(query)) ||
            (skill.instructor && skill.instructor.toLowerCase().includes(query))
        );

        if (filteredSkills.length === 0) {
            browseSkillsGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-search"></i>
                    </div>
                    <h3>No Results Found</h3>
                    <p>Try adjusting your search terms or browse all skills.</p>
                    <button class="btn btn-outline" onclick="document.getElementById('searchInput').value=''; performSearch('');">
                        Clear Search
                    </button>
                </div>
            `;
            return;
        }

        filteredSkills.forEach(skill => {
            browseSkillsGrid.appendChild(createSkillCard(skill));
        });
    } else {
        // Global search - show results in a modal or navigate to browse
        if (query.length > 2) {
            showPage('browse');
            setTimeout(() => {
                const searchInput = document.getElementById('searchInput');
                if (searchInput) {
                    searchInput.value = query;
                    performSearch(query);
                }
            }, 100);
        }
    }
}

function handleSkillSubmission(e) {
    e.preventDefault();

    const titleInput = document.getElementById('skillTitle');
    const categoryInput = document.getElementById('skillCategory');
    const descriptionInput = document.getElementById('skillDescription');
    const levelInput = document.getElementById('skillLevel');
    const durationInput = document.getElementById('skillDuration');
    const prerequisitesInput = document.getElementById('skillPrerequisites');
    const formatCheckboxes = document.querySelectorAll('input[name="format"]:checked');
    
    const format = Array.from(formatCheckboxes).map(cb => cb.value);
    
    const skillData = {
        title: titleInput.value,
        category: categoryInput.value,
        description: descriptionInput.value,
        level: levelInput.value,
        duration: durationInput.value || '',
        prerequisites: prerequisitesInput.value || '',
        format: format,
        postedBy: AppState.currentUser?.id || AppState.currentUser?.name || 'Anonymous',
        postedAt: new Date().toISOString()
    };

    if (!skillData.title || !skillData.category || !skillData.description || !skillData.level) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    showLoading();

    // Try to use API if available, otherwise use mock
    if (window.api) {
        window.api.createSkill(skillData)
            .then(response => {
                hideLoading();
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                
                if (response.success) {
                    showToast('Skill posted successfully!', 'success');
                    e.target.reset();
                    showPage('dashboard');
                    // Reload skills
                    loadSkills();
                } else {
                    showToast(response.message || 'Failed to post skill', 'error');
                }
            })
            .catch(error => {
                hideLoading();
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                
                console.error('Error posting skill:', error);
                showToast('Error posting skill. Please try again.', 'error');
            });
    } else {
        // Mock fallback
        setTimeout(() => {
            AppState.skills.unshift({...skillData, id: Date.now().toString()});
            hideLoading();
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
            showToast('Skill posted successfully!', 'success');
            e.target.reset();
            showPage('dashboard');
            renderSkills();
        }, 1500);
    }
}

function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    
    field.closest('.form-group')?.classList.add('has-error');
    
    const errorEl = document.createElement('div');
    errorEl.className = 'form-error';
    errorEl.textContent = message;
    field.closest('.form-group')?.appendChild(errorEl);
}

function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendMessageBtn');
    const message = messageInput.value.trim();

    if (!message) {
        showToast('Please enter a message', 'warning');
        return;
    }

    if (message.length > 1000) {
        showToast('Message is too long. Maximum 1000 characters.', 'error');
        return;
    }

    if (!AppState.currentConversation || !AppState.currentConversation.id) {
        showToast('Please select a conversation first', 'warning');
        return;
    }

    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;

    // Disable input while sending
    messageInput.disabled = true;
    sendBtn.disabled = true;
    const originalBtnText = sendBtn.innerHTML;
    sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

    const conversationId = AppState.currentConversation.id;
    const senderId = AppState.currentUser?.id || '1';
    
    // Remove empty state if present
    const emptyState = chatMessages.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    // Optimistically add message to UI
    const messageElement = createMessageElement(message, true);
    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Send to backend
    if (window.api && navigator.onLine) {
        window.api.sendMessage(conversationId, {
            message: message,
            senderId: senderId
        })
        .then(response => {
            if (response.success) {
                messageInput.value = '';
                messageInput.focus();
            } else {
                showToast('Failed to send message', 'error');
                // Remove the optimistic message
                messageElement.remove();
            }
        })
        .catch(error => {
            console.error('Error sending message:', error);
            showToast('Error sending message. Please try again.', 'error');
            // Remove the optimistic message
            messageElement.remove();
        })
        .finally(() => {
            // Re-enable input
            messageInput.disabled = false;
            sendBtn.disabled = false;
            sendBtn.innerHTML = originalBtnText;
        });
    } else {
        // Offline mode - just clear input
        messageInput.value = '';
        messageInput.focus();
        messageInput.disabled = false;
        sendBtn.disabled = false;
        sendBtn.innerHTML = originalBtnText;
    }
}

function createMessageElement(message, isSent, timestamp) {
    const div = document.createElement('div');
    div.className = `message ${isSent ? 'sent' : 'received'} slide-up`;

    const time = timestamp 
        ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    div.innerHTML = `
        <div class="message-bubble">
            ${escapeHtml(message)}
            <div class="message-time">${time}</div>
        </div>
    `;
    return div;
}

function logout() {
    localStorage.removeItem('skillswap_user');
    localStorage.removeItem('skillswap_token');
    AppState.currentUser = null;
    AppState.currentConversation = null;

    showToast('Logged out successfully', 'success');

    setTimeout(() => {
        document.getElementById('mainApp').classList.add('hidden');
        document.getElementById('authPage').classList.remove('hidden');
        // Reset forms
        document.getElementById('loginFormElement')?.reset();
        document.getElementById('registerFormElement')?.reset();
        // Switch to login tab
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('[data-tab="login"]').classList.add('active');
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
        document.getElementById('loginForm').classList.add('active');
    }, 500);
}

function updateMessageBadge() {
    // Calculate unread messages from conversations
    let unreadCount = 0;
    if (AppState.conversations && AppState.conversations.length > 0) {
        unreadCount = AppState.conversations.reduce((total, conv) => {
            return total + (conv.unread || 0);
        }, 0);
    }
    
    const messageBadge = document.getElementById('messageBadge');
    const topMessageBadge = document.getElementById('topMessageBadge');
    
    if (unreadCount > 0) {
        if (messageBadge) {
            messageBadge.textContent = unreadCount;
            messageBadge.style.display = 'inline-block';
        }
        if (topMessageBadge) {
            topMessageBadge.textContent = unreadCount;
            topMessageBadge.setAttribute('aria-label', `${unreadCount} unread messages`);
            topMessageBadge.style.display = 'inline-block';
        }
    } else {
        if (messageBadge) messageBadge.style.display = 'none';
        if (topMessageBadge) topMessageBadge.style.display = 'none';
    }
}

function showLoading() {
    if (elements.loadingScreen) elements.loadingScreen.style.display = 'flex';
}

function hideLoading() {
    if (elements.loadingScreen) elements.loadingScreen.style.display = 'none';
}

function showToast(message, type = 'info') {
    if (!elements.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');

    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };

    toast.innerHTML = `
        <i class="fas fa-${icons[type] || icons.info}" aria-hidden="true"></i>
        <span>${escapeHtml(message)}</span>
        <button class="toast-close" aria-label="Close notification" onclick="this.parentElement.remove()">
            <i class="fas fa-times" aria-hidden="true"></i>
        </button>
    `;

    elements.toastContainer.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);

    // Auto remove
    const duration = type === 'error' ? 5000 : 3000;
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// Settings Functions
function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('skillswap_settings') || '{}');
    
    // Load theme
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        themeSelect.value = settings.theme || 'light';
        if (window.ui) {
            document.documentElement.setAttribute('data-theme', settings.theme || 'light');
        }
    }

    // Load notifications
    const emailNotifications = document.getElementById('emailNotifications');
    const messageNotifications = document.getElementById('messageNotifications');
    const skillNotifications = document.getElementById('skillNotifications');
    
    if (emailNotifications) emailNotifications.checked = settings.emailNotifications !== false;
    if (messageNotifications) messageNotifications.checked = settings.messageNotifications !== false;
    if (skillNotifications) skillNotifications.checked = settings.skillNotifications !== false;

    // Load profile settings
    const profileVisibility = document.getElementById('profileVisibility');
    const showOnlineStatus = document.getElementById('showOnlineStatus');
    
    if (profileVisibility) profileVisibility.value = settings.profileVisibility || 'public';
    if (showOnlineStatus) showOnlineStatus.checked = settings.showOnlineStatus !== false;

    // Load general settings
    const languageSelect = document.getElementById('languageSelect');
    const itemsPerPage = document.getElementById('itemsPerPage');
    
    if (languageSelect) languageSelect.value = settings.language || 'en';
    if (itemsPerPage) itemsPerPage.value = settings.itemsPerPage || '20';
}

function saveSettings() {
    const settings = {
        theme: document.getElementById('themeSelect')?.value || 'light',
        emailNotifications: document.getElementById('emailNotifications')?.checked !== false,
        messageNotifications: document.getElementById('messageNotifications')?.checked !== false,
        skillNotifications: document.getElementById('skillNotifications')?.checked !== false,
        profileVisibility: document.getElementById('profileVisibility')?.value || 'public',
        showOnlineStatus: document.getElementById('showOnlineStatus')?.checked !== false,
        language: document.getElementById('languageSelect')?.value || 'en',
        itemsPerPage: document.getElementById('itemsPerPage')?.value || '20'
    };

    localStorage.setItem('skillswap_settings', JSON.stringify(settings));
    
    // Apply theme immediately
    if (settings.theme && window.ui) {
        document.documentElement.setAttribute('data-theme', settings.theme);
    }

    showToast('Settings saved successfully!', 'success');
}

function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
        localStorage.removeItem('skillswap_settings');
        loadSettings();
        showToast('Settings reset to default', 'info');
    }
}

// Theme change handler
document.addEventListener('DOMContentLoaded', function() {
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        themeSelect.addEventListener('change', function() {
            const theme = this.value;
            document.documentElement.setAttribute('data-theme', theme);
            const settings = JSON.parse(localStorage.getItem('skillswap_settings') || '{}');
            settings.theme = theme;
            localStorage.setItem('skillswap_settings', JSON.stringify(settings));
        });
    }
});

// Expose showToast globally for use in other scripts
window.showToast = showToast;
