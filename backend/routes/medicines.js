import express from 'express';
import { body, validationResult } from 'express-validator';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Validation middleware
const validateMedicine = [
  body('name').notEmpty().withMessage('Medicine name is required'),
  body('genericName').notEmpty().withMessage('Generic name is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('expiryDate').isISO8601().withMessage('Valid expiry date is required'),
  body('pharmacyId').isMongoId().withMessage('Valid pharmacy ID is required'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number')
];

// Get all medicines (with optional filters)
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { 
      category, 
      search, 
      pharmacyId, 
      expiringSoon,
      page = 1, 
      limit = 20 
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (category) filter.category = category;
    if (pharmacyId) filter.pharmacyId = new ObjectId(pharmacyId);
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (expiringSoon === 'true') {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      filter.expiryDate = { $lte: thirtyDaysFromNow };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get medicines with pagination
    const medicines = await db.collection('medicines')
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    // Get total count for pagination
    const total = await db.collection('medicines').countDocuments(filter);

    res.json({
      medicines,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get medicines error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch medicines',
      message: 'Internal server error' 
    });
  }
});

// Get medicine by ID
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid medicine ID' 
      });
    }

    const medicine = await db.collection('medicines').findOne({ _id: new ObjectId(id) });
    
    if (!medicine) {
      return res.status(404).json({ 
        error: 'Medicine not found',
        message: 'No medicine found with the provided ID' 
      });
    }

    res.json(medicine);

  } catch (error) {
    console.error('Get medicine error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch medicine',
      message: 'Internal server error' 
    });
  }
});

// Create new medicine
router.post('/', validateMedicine, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const db = req.app.locals.db;
    const medicineData = {
      ...req.body,
      pharmacyId: new ObjectId(req.body.pharmacyId),
      expiryDate: new Date(req.body.expiryDate),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('medicines').insertOne(medicineData);
    
    const createdMedicine = await db.collection('medicines').findOne({ _id: result.insertedId });
    
    res.status(201).json({
      message: 'Medicine created successfully',
      medicine: createdMedicine
    });

  } catch (error) {
    console.error('Create medicine error:', error);
    res.status(500).json({ 
      error: 'Failed to create medicine',
      message: 'Internal server error' 
    });
  }
});

// Update medicine
router.put('/:id', validateMedicine, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid medicine ID' 
      });
    }

    const updateData = {
      ...req.body,
      pharmacyId: new ObjectId(req.body.pharmacyId),
      expiryDate: new Date(req.body.expiryDate),
      updatedAt: new Date()
    };

    const result = await db.collection('medicines').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ 
        error: 'Medicine not found',
        message: 'No medicine found with the provided ID' 
      });
    }

    const updatedMedicine = await db.collection('medicines').findOne({ _id: new ObjectId(id) });
    
    res.json({
      message: 'Medicine updated successfully',
      medicine: updatedMedicine
    });

  } catch (error) {
    console.error('Update medicine error:', error);
    res.status(500).json({ 
      error: 'Failed to update medicine',
      message: 'Internal server error' 
    });
  }
});

// Delete medicine
router.delete('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid medicine ID' 
      });
    }

    const result = await db.collection('medicines').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ 
        error: 'Medicine not found',
        message: 'No medicine found with the provided ID' 
      });
    }

    res.json({
      message: 'Medicine deleted successfully'
    });

  } catch (error) {
    console.error('Delete medicine error:', error);
    res.status(500).json({ 
      error: 'Failed to delete medicine',
      message: 'Internal server error' 
    });
  }
});

// Get medicines by category
router.get('/category/:category', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { category } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const medicines = await db.collection('medicines')
      .find({ category: { $regex: category, $options: 'i' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    const total = await db.collection('medicines').countDocuments({ 
      category: { $regex: category, $options: 'i' } 
    });

    res.json({
      medicines,
      category,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get medicines by category error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch medicines by category',
      message: 'Internal server error' 
    });
  }
});

// Get expiring medicines
router.get('/expiring/soon', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { days = 30 } = req.query;

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + parseInt(days));

    const medicines = await db.collection('medicines')
      .find({ 
        expiryDate: { $lte: expiryDate },
        expiryDate: { $gte: new Date() }
      })
      .sort({ expiryDate: 1 })
      .toArray();

    res.json({
      medicines,
      expiringWithinDays: parseInt(days),
      count: medicines.length
    });

  } catch (error) {
    console.error('Get expiring medicines error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch expiring medicines',
      message: 'Internal server error' 
    });
  }
});

export default router;
