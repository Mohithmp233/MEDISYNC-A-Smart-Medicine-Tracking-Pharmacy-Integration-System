import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { config } from '../config.js';

const router = express.Router();

// In-memory storage for mock mode
let mockUsers = [];

// Validation middleware
const validateLogin = [
  body('identifier').notEmpty().withMessage('Email/Phone/Staff ID is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const validateRegister = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('userType').isIn(['pharmacy', 'user']).withMessage('User type must be pharmacy or user'),
  body('name').notEmpty().withMessage('Name is required'),
  body('phone').notEmpty().withMessage('Phone number is required')
];

const validateResetPassword = [
  body('identifier').notEmpty().withMessage('Email/Phone/Staff ID is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  body('userType').isIn(['pharmacy', 'user']).withMessage('User type must be pharmacy or user')
];

// Login route
router.post('/login', validateLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { identifier, password, userType } = req.body;
    const db = req.app.locals.db;

    let user;

    if (db) {
      // Database mode
      if (userType === 'pharmacy') {
        // For pharmacy staff, check email or staff ID
        user = await db.collection('users').findOne({
          $or: [
            { email: identifier },
            { staffId: identifier }
          ],
          userType: 'pharmacy'
        });
      } else {
        // For regular users, check email or phone
        user = await db.collection('users').findOne({
          $or: [
            { email: identifier },
            { phone: identifier }
          ],
          userType: 'user'
        });
      }
    } else {
      // Mock mode
      console.log('📦 Using mock mode for login...');
      user = mockUsers.find(u => {
        if (userType === 'pharmacy') {
          return (u.email === identifier || u.staffId === identifier) && u.userType === 'pharmacy';
        } else {
          return (u.email === identifier || u.phone === identifier) && u.userType === 'user';
        }
      });
    }

    if (!user) {
      console.log('❌ User not found for identifier:', identifier, 'userType:', userType);
      
      // For patients: Allow login with phone number even if account doesn't exist
      // This enables patients to login using the phone number from their bill
      if (userType === 'user' && identifier.match(/^\d{10}$|^\+91\d{10}$/)) {
        console.log('✅ Patient login with phone number - creating temporary account:', identifier);
        
        // Create a temporary patient account
        const tempUser = {
          _id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          email: `patient_${identifier}@medisync.local`,
          password: await bcrypt.hash(password, 12),
          userType: 'user',
          name: `Patient ${identifier}`,
          phone: identifier,
          createdAt: new Date(),
          isTemporary: true // Mark as temporary account
        };
        
        // Try to store in database
        if (db) {
          try {
            const result = await db.collection('users').insertOne(tempUser);
            tempUser._id = result.insertedId;
            console.log('✅ Temporary patient account created in database');
            user = tempUser;
          } catch (dbError) {
            console.warn('⚠️  Could not store temporary account:', dbError.message);
            // Still allow login with temporary account
            user = tempUser;
          }
        } else {
          mockUsers.push(tempUser);
          user = tempUser;
        }
      }
      
      // If still no user, return error
      if (!user) {
        // Debug: Try to find ANY user with this identifier
        if (db) {
          const anyUser = await db.collection('users').findOne({
            $or: [
              { email: identifier },
              { phone: identifier },
              { staffId: identifier }
            ]
          });
          if (anyUser) {
            console.log('⚠️  Found user but userType mismatch. User data:', {
              email: anyUser.email,
              userType: anyUser.userType,
              expectedUserType: userType
            });
          }
        }
        
        return res.status(401).json({ 
          error: 'Invalid credentials',
          message: 'User not found' 
        });
      }
    }

    // Check password
    if (!user.password) {
      console.error('❌ User found but password field is missing:', user);
      return res.status(500).json({ 
        error: 'Server error',
        message: 'User password data is corrupted' 
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('❌ Invalid password for user:', identifier);
      return res.status(401).json({ 
        error: 'Invalid credentials',
        message: 'Invalid password' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id, 
        userType: user.userType,
        email: user.email 
      },
      config.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Login successful',
      token,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Login failed',
      message: 'Internal server error' 
    });
  }
});

// Register route
router.post('/register', validateRegister, async (req, res) => {
  try {
    console.log('📝 Registration request received:', req.body);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, userType, name, phone, staffId } = req.body;
    console.log('✅ Validation passed, processing registration for:', email);
    
    const db = req.app.locals.db;

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user object
    const userData = {
      _id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      email,
      password: hashedPassword,
      userType,
      name,
      phone,
      createdAt: new Date()
    };

    // Add staff ID for pharmacy users
    if (userType === 'pharmacy' && staffId) {
      userData.staffId = staffId;
    }

    if (db) {
      // Database mode
      console.log('🔍 Checking if user already exists in database...');
      const existingUser = await db.collection('users').findOne({
        $or: [{ email }, { phone }]
      });

      if (existingUser) {
        console.log('❌ User already exists:', existingUser.email);
        return res.status(400).json({ 
          error: 'User already exists',
          message: 'Email or phone number already registered' 
        });
      }

      // Insert user into database
      try {
        const result = await db.collection('users').insertOne(userData);
        userData._id = result.insertedId;
        console.log('✅ User stored in database:', email);
      } catch (dbError) {
        console.warn('⚠️  Database insert failed:', dbError.message);
        console.log('💾 Storing in simulator as fallback...');
        // Still store in simulator if DB fails
        mockUsers.push(userData);
      }
    } else {
      // Mock mode - check in-memory storage
      console.log('📦 Using mock mode - checking in-memory storage...');
      const existingUser = mockUsers.find(u => u.email === email || u.phone === phone);
      
      if (existingUser) {
        console.log('❌ User already exists in mock storage:', existingUser.email);
        return res.status(400).json({ 
          error: 'User already exists',
          message: 'Email or phone number already registered' 
        });
      }

      // Store in mock storage
      mockUsers.push(userData);
      console.log('✅ User stored in mock storage');
    }

    // Create response without password
    const { password: _, ...userWithoutPassword } = userData;

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: userData._id, 
        userType: userData.userType,
        email: userData.email 
      },
      config.JWT_SECRET,
      { expiresIn: '24h' }
    );

    const responseData = {
      message: 'User registered successfully',
      token,
      user: userWithoutPassword
    };
    
    console.log('✅ Registration successful, sending response:', {
      message: responseData.message,
      userId: responseData.user._id,
      userEmail: responseData.user.email
    });
    
    res.status(201).json(responseData);

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Registration failed',
      message: error.message || 'Internal server error' 
    });
  }
});

// Reset password route
router.post('/reset-password', validateResetPassword, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { identifier, newPassword, userType } = req.body;
    const db = req.app.locals.db;

    let user;

    if (db) {
      // Database mode - find user by identifier and type
      if (userType === 'pharmacy') {
        user = await db.collection('users').findOne({
          $or: [
            { email: identifier },
            { staffId: identifier }
          ],
          userType: 'pharmacy'
        });
      } else {
        user = await db.collection('users').findOne({
          $or: [
            { email: identifier },
            { phone: identifier }
          ],
          userType: 'user'
        });
      }
    } else {
      // Mock mode - look in in-memory users
      user = mockUsers.find(u => {
        if (userType === 'pharmacy') {
          return (u.email === identifier || u.staffId === identifier) && u.userType === 'pharmacy';
        }
        return (u.email === identifier || u.phone === identifier) && u.userType === 'user';
      });
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with the provided details'
      });
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    if (db) {
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { password: hashedPassword, updatedAt: new Date() } }
      );
    } else {
      user.password = hashedPassword;
      user.updatedAt = new Date();
    }

    return res.json({
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      error: 'Password reset failed',
      message: 'Internal server error'
    });
  }
});

// Verify token route
router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        error: 'No token provided',
        message: 'Access token is required' 
      });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    const db = req.app.locals.db;
    
    const user = await db.collection('users').findOne(
      { _id: decoded.userId },
      { projection: { password: 0 } }
    );

    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'User not found' 
      });
    }

    res.json({
      message: 'Token is valid',
      user
    });

  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ 
      error: 'Invalid token',
      message: 'Token verification failed' 
    });
  }
});

export default router;
