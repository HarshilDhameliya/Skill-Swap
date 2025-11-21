const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// In-memory data store (in production, use a proper database)
const dataStore = {
    users: [],
    skills: [],
    conversations: [],
    messages: []
};

// Load initial data
async function loadInitialData() {
    try {
        const usersData = await fs.readFile(path.join(__dirname, '..', 'data', 'users.json'), 'utf8');
        dataStore.users = JSON.parse(usersData);

        const skillsData = await fs.readFile(path.join(__dirname, '..', 'data', 'skills.json'), 'utf8');
        dataStore.skills = JSON.parse(skillsData);

        console.log('Initial data loaded successfully');
    } catch (error) {
        console.error('Error loading initial data:', error);
        dataStore.users = [];
        dataStore.skills = [];
    }
}

// Save data to files
async function saveUsersToFile() {
    try {
        const usersPath = path.join(__dirname, '..', 'data', 'users.json');
        await fs.writeFile(usersPath, JSON.stringify(dataStore.users, null, 2), 'utf8');
    } catch (error) {
        console.error('Error saving users to file:', error);
        throw error;
    }
}

async function saveSkillsToFile() {
    try {
        const skillsPath = path.join(__dirname, '..', 'data', 'skills.json');
        await fs.writeFile(skillsPath, JSON.stringify(dataStore.skills, null, 2), 'utf8');
    } catch (error) {
        console.error('Error saving skills to file:', error);
        throw error;
    }
}

// Helper functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function findUserByEmail(email) {
    return dataStore.users.find(user => user.email === email);
}

function findUserById(id) {
    return dataStore.users.find(user => user.id === id);
}

// =========================
// Authentication
// =========================

app.post('/api/auth/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const user = findUserByEmail(email);

        if (!user) {
            return res.status(401).json({
                success: false,
                status: 401,
                message: 'Account not found. Please register first.'
            });
        }

        if (user.password === password) {
            const token = generateId();
            res.json({
                success: true,
                message: 'Login successful',
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar
                }
            });
        } else {
            res.status(401).json({
                success: false,
                message: 'Invalid password. Please try again.'
            });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.post('/api/auth/register', (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (findUserByEmail(email)) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        const newUser = {
            id: generateId(),
            name,
            email,
            password,
            avatar: null,
            createdAt: new Date().toISOString()
        };

        dataStore.users.push(newUser);
        
        // Save to file (async, don't wait)
        saveUsersToFile().catch(err => console.error('Error saving users:', err));

        res.json({
            success: true,
            message: 'Registration successful',
            user: newUser
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// =========================
// Skills API
// =========================

app.get('/api/skills', (req, res) => {
    try {
        const { category, level, search, format } = req.query;
        let filteredSkills = [...dataStore.skills];

        if (category && category !== 'all') {
            filteredSkills = filteredSkills.filter(skill => skill.category === category);
        }

        if (level && level !== 'all') {
            filteredSkills = filteredSkills.filter(skill => skill.level === level);
        }

        if (search) {
            const searchLower = search.toLowerCase();
            filteredSkills = filteredSkills.filter(skill =>
                skill.title.toLowerCase().includes(searchLower) ||
                skill.description.toLowerCase().includes(searchLower)
            );
        }

        if (format && format !== 'all') {
            filteredSkills = filteredSkills.filter(skill => 
                Array.isArray(skill.format) && skill.format.includes(format)
            );
        }

        res.json({
            success: true,
            skills: filteredSkills,
            total: filteredSkills.length
        });
    } catch (error) {
        console.error('Get skills error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.post('/api/skills', (req, res) => {
    try {
        const { title, description, category, level, duration, prerequisites, format, postedBy } = req.body;

        if (!title || !description || !category || !level) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        const newSkill = {
            id: generateId(),
            title,
            description,
            category,
            level,
            duration,
            prerequisites,
            format: format || [],
            postedBy,
            createdAt: new Date().toISOString(),
            rating: 0,
            learners: 0
        };

        dataStore.skills.push(newSkill);
        
        // Save to file (async, don't wait)
        saveSkillsToFile().catch(err => console.error('Error saving skills:', err));

        res.json({
            success: true,
            message: 'Skill posted successfully',
            skill: newSkill
        });
    } catch (error) {
        console.error('Post skill error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.put('/api/skills/:id', (req, res) => {
    try {
        const { id } = req.params;
        const skillIndex = dataStore.skills.findIndex(skill => skill.id === id);

        if (skillIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Skill not found'
            });
        }

        const updatedSkill = { ...dataStore.skills[skillIndex], ...req.body };
        dataStore.skills[skillIndex] = updatedSkill;
        
        // Save to file (async, don't wait)
        saveSkillsToFile().catch(err => console.error('Error saving skills:', err));

        res.json({
            success: true,
            message: 'Skill updated successfully',
            skill: updatedSkill
        });
    } catch (error) {
        console.error('Update skill error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.delete('/api/skills/:id', (req, res) => {
    try {
        const { id } = req.params;
        const skillIndex = dataStore.skills.findIndex(skill => skill.id === id);

        if (skillIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Skill not found'
            });
        }

        dataStore.skills.splice(skillIndex, 1);
        
        // Save to file (async, don't wait)
        saveSkillsToFile().catch(err => console.error('Error saving skills:', err));

        res.json({
            success: true,
            message: 'Skill deleted successfully'
        });
    } catch (error) {
        console.error('Delete skill error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// =========================
// Users
// =========================

app.get('/api/users/:id', (req, res) => {
    try {
        const { id } = req.params;
        const user = findUserById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// =========================
// Conversations & Messages
// =========================

app.get('/api/conversations', (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'User ID required'
            });
        }

        const userConversations = dataStore.conversations.filter(conv =>
            conv.participants.includes(userId)
        );

        res.json({
            success: true,
            conversations: userConversations
        });
    } catch (error) {
        console.error('Get conversations error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.post('/api/conversations', (req, res) => {
    try {
        const { participants, title } = req.body;

        if (!participants || !Array.isArray(participants)) {
            return res.status(400).json({
                success: false,
                message: 'Participants array required'
            });
        }

        const newConversation = {
            id: generateId(),
            participants,
            title: title || 'New Conversation',
            messages: [],
            createdAt: new Date().toISOString(),
            lastActivity: new Date().toISOString()
        };

        dataStore.conversations.push(newConversation);

        res.json({
            success: true,
            message: 'Conversation created successfully',
            conversation: newConversation
        });
    } catch (error) {
        console.error('Create conversation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.get('/api/messages/:conversationId', (req, res) => {
    try {
        const { conversationId } = req.params;
        const conversation = dataStore.conversations.find(conv => conv.id === conversationId);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: 'Conversation not found'
            });
        }

        res.json({
            success: true,
            messages: conversation.messages || []
        });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

app.post('/api/messages/:conversationId', (req, res) => {
    try {
        const { conversationId } = req.params;
        const { message, senderId } = req.body;

        if (!message || !senderId) {
            return res.status(400).json({
                success: false,
                message: 'Message and sender ID required'
            });
        }

        const conversation = dataStore.conversations.find(conv => conv.id === conversationId);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: 'Conversation not found'
            });
        }

        const newMessage = {
            id: generateId(),
            conversationId,
            senderId,
            message,
            timestamp: new Date().toISOString()
        };

        conversation.messages.push(newMessage);
        conversation.lastActivity = newMessage.timestamp;

        res.json({
            success: true,
            message: 'Message sent successfully',
            data: newMessage
        });
    } catch (error) {
        console.error('Post message error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// =========================
// Health Check
// =========================
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// =========================
// Serve index.html for all non-API routes (SPA routing)
// =========================
// Serve the SPA index for all non-API routes using a regex to avoid
// path-to-regexp parsing issues with a bare '*'.
app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// =========================
// Error Handler
// =========================
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: err.message
    });
});

// =========================
// Start server
// =========================
async function startServer() {
    // Load initial data before starting server
    await loadInitialData();
    
    app.listen(PORT, () => {
        console.log(`SkillSwap server running on port ${PORT}`);
        console.log(`Open http://localhost:${PORT} in your browser`);
    });
}

// Start the server
startServer().catch(error => {
    console.error('Failed to start server:', error);
    process.exit(1);
});
