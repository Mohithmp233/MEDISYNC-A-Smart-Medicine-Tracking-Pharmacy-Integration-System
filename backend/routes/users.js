import express from 'express';
import { body, validationResult } from 'express-validator';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Validation middleware
const validateUserUpdate = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional().notEmpty().withMessage('Phone cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required')
];

// Get user profile
router.get('/profile', async (req, res) => {
  try {
    // This would typically use middleware to extract user from JWT token
    // For now, we'll require userId in query params
    const { userId } = req.query;
    const db = req.app.locals.db;

    if (!userId || !ObjectId.isValid(userId)) {
      return res.status(400).json({ 
        error: 'Invalid user ID',
        message: 'Please provide a valid user ID' 
      });
    }

    const user = await db.collection('users').findOne(
      { _id: new ObjectId(userId) },
      { projection: { password: 0 } }
    );
    
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'No user found with the provided ID' 
      });
    }

    res.json(user);

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user profile',
      message: 'Internal server error' 
    });
  }
});

// Update user profile
router.put('/profile', validateUserUpdate, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.query;
    const db = req.app.locals.db;

    if (!userId || !ObjectId.isValid(userId)) {
      return res.status(400).json({ 
        error: 'Invalid user ID',
        message: 'Please provide a valid user ID' 
      });
    }

    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'No user found with the provided ID' 
      });
    }

    const updatedUser = await db.collection('users').findOne(
      { _id: new ObjectId(userId) },
      { projection: { password: 0 } }
    );
    
    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    });

  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({ 
      error: 'Failed to update profile',
      message: 'Internal server error' 
    });
  }
});

// Get user by ID (admin function)
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid user ID' 
      });
    }

    const user = await db.collection('users').findOne(
      { _id: new ObjectId(id) },
      { projection: { password: 0 } }
    );
    
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'No user found with the provided ID' 
      });
    }

    res.json(user);

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user',
      message: 'Internal server error' 
    });
  }
});

// Get all users (admin function)
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { 
      userType, 
      search, 
      page = 1, 
      limit = 20 
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (userType) filter.userType = userType;
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get users with pagination
    const users = await db.collection('users')
      .find(filter, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    // Get total count for pagination
    const total = await db.collection('users').countDocuments(filter);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch users',
      message: 'Internal server error' 
    });
  }
});

// Delete user (admin function)
router.delete('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid user ID' 
      });
    }

    const result = await db.collection('users').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'No user found with the provided ID' 
      });
    }

    res.json({
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ 
      error: 'Failed to delete user',
      message: 'Internal server error' 
    });
  }
});

// Get user statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const db = req.app.locals.db;

    const totalUsers = await db.collection('users').countDocuments({});
    const pharmacyUsers = await db.collection('users').countDocuments({ userType: 'pharmacy' });
    const regularUsers = await db.collection('users').countDocuments({ userType: 'user' });

    // Get users created in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const newUsersThisMonth = await db.collection('users').countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    res.json({
      totalUsers,
      pharmacyUsers,
      regularUsers,
      newUsersThisMonth,
      userTypeDistribution: {
        pharmacy: pharmacyUsers,
        user: regularUsers
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user statistics',
      message: 'Internal server error' 
    });
  }
});

export default router;
