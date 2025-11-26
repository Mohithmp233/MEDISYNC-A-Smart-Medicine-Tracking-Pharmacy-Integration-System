// User Authentication Routes - Persistent Login System
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const usersFilePath = path.join(__dirname, '../data/users.json');

// Load users from file
function loadUsers() {
  try {
    const data = fs.readFileSync(usersFilePath, 'utf8');
    return JSON.parse(data).users || [];
  } catch (error) {
    console.error('Error loading users:', error.message);
    return [];
  }
}

// Save users to file
function saveUsers(users) {
  try {
    fs.writeFileSync(usersFilePath, JSON.stringify({ users }, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving users:', error.message);
    return false;
  }
}

// Register new user
router.post('/register', (req, res) => {
  try {
    const { email, password, name, userType } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const users = loadUsers();

    // Check if user already exists
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Create new user
    const newUser = {
      id: `user_${Date.now()}`,
      email: email,
      password: password, // In production, hash this!
      name: name,
      userType: userType || 'patient',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      favorites: [],
      appointments: [],
      prescriptions: []
    };

    users.push(newUser);
    saveUsers(users);

    res.json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        userType: newUser.userType
      },
      token: newUser.id // Simple token (in production, use JWT)
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed', message: error.message });
  }
});

// Login user
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = loadUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Update last login
    user.lastLogin = new Date().toISOString();
    saveUsers(users);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.userType
      },
      token: user.id // Simple token (in production, use JWT)
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed', message: error.message });
  }
});

// Get user profile
router.get('/profile/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.userType,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        favorites: user.favorites || [],
        appointments: user.appointments || [],
        prescriptions: user.prescriptions || []
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to get profile', message: error.message });
  }
});

// Update user profile
router.put('/profile/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const { name, userType } = req.body;

    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (name) user.name = name;
    if (userType) user.userType = userType;

    saveUsers(users);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.userType
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile', message: error.message });
  }
});

// Add favorite doctor
router.post('/favorites/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const { doctorId } = req.body;

    if (!doctorId) {
      return res.status(400).json({ error: 'Doctor ID is required' });
    }

    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.favorites) user.favorites = [];
    if (!user.favorites.includes(doctorId)) {
      user.favorites.push(doctorId);
    }

    saveUsers(users);

    res.json({
      success: true,
      message: 'Doctor added to favorites',
      favorites: user.favorites
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ error: 'Failed to add favorite', message: error.message });
  }
});

// Get favorite doctors
router.get('/favorites/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      favorites: user.favorites || []
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Failed to get favorites', message: error.message });
  }
});

// Remove favorite doctor
router.delete('/favorites/:userId/:doctorId', (req, res) => {
  try {
    const { userId, doctorId } = req.params;
    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.favorites) {
      user.favorites = user.favorites.filter(id => id !== doctorId);
    }

    saveUsers(users);

    res.json({
      success: true,
      message: 'Doctor removed from favorites',
      favorites: user.favorites
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ error: 'Failed to remove favorite', message: error.message });
  }
});

// Verify token (check if user exists)
router.get('/verify/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const users = loadUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    res.json({
      success: true,
      valid: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.userType
      }
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: 'Verification failed', message: error.message });
  }
});

export default router;
