import express from 'express';
import { body, validationResult } from 'express-validator';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Validation middleware
const validatePharmacy = [
  body('name').notEmpty().withMessage('Pharmacy name is required'),
  body('location.address').notEmpty().withMessage('Address is required'),
  body('location.coordinates.lat').isFloat().withMessage('Valid latitude is required'),
  body('location.coordinates.lng').isFloat().withMessage('Valid longitude is required'),
  body('contact.phone').notEmpty().withMessage('Phone number is required'),
  body('contact.email').isEmail().withMessage('Valid email is required')
];

// Get all pharmacies
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { 
      search, 
      location,
      page = 1, 
      limit = 20 
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get pharmacies with pagination
    const pharmacies = await db.collection('pharmacies')
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    // Get total count for pagination
    const total = await db.collection('pharmacies').countDocuments(filter);

    res.json({
      pharmacies,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get pharmacies error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pharmacies',
      message: 'Internal server error' 
    });
  }
});

// Get pharmacy by ID
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    const pharmacy = await db.collection('pharmacies').findOne({ _id: new ObjectId(id) });
    
    if (!pharmacy) {
      return res.status(404).json({ 
        error: 'Pharmacy not found',
        message: 'No pharmacy found with the provided ID' 
      });
    }

    res.json(pharmacy);

  } catch (error) {
    console.error('Get pharmacy error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pharmacy',
      message: 'Internal server error' 
    });
  }
});

// Create new pharmacy
router.post('/', validatePharmacy, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const db = req.app.locals.db;
    const pharmacyData = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('pharmacies').insertOne(pharmacyData);
    
    const createdPharmacy = await db.collection('pharmacies').findOne({ _id: result.insertedId });
    
    res.status(201).json({
      message: 'Pharmacy created successfully',
      pharmacy: createdPharmacy
    });

  } catch (error) {
    console.error('Create pharmacy error:', error);
    res.status(500).json({ 
      error: 'Failed to create pharmacy',
      message: 'Internal server error' 
    });
  }
});

// Update pharmacy
router.put('/:id', validatePharmacy, async (req, res) => {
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
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    const result = await db.collection('pharmacies').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ 
        error: 'Pharmacy not found',
        message: 'No pharmacy found with the provided ID' 
      });
    }

    const updatedPharmacy = await db.collection('pharmacies').findOne({ _id: new ObjectId(id) });
    
    res.json({
      message: 'Pharmacy updated successfully',
      pharmacy: updatedPharmacy
    });

  } catch (error) {
    console.error('Update pharmacy error:', error);
    res.status(500).json({ 
      error: 'Failed to update pharmacy',
      message: 'Internal server error' 
    });
  }
});

// Delete pharmacy
router.delete('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    const result = await db.collection('pharmacies').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ 
        error: 'Pharmacy not found',
        message: 'No pharmacy found with the provided ID' 
      });
    }

    res.json({
      message: 'Pharmacy deleted successfully'
    });

  } catch (error) {
    console.error('Delete pharmacy error:', error);
    res.status(500).json({ 
      error: 'Failed to delete pharmacy',
      message: 'Internal server error' 
    });
  }
});

// Get nearby pharmacies
router.get('/nearby', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { lat, lng, radius = 10 } = req.query; // radius in kilometers

    if (!lat || !lng) {
      return res.status(400).json({ 
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required' 
      });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const radiusKm = parseFloat(radius);

    // Get all pharmacies and calculate distances
    const pharmacies = await db.collection('pharmacies').find({}).toArray();
    
    // Calculate distance and filter nearby pharmacies
    const nearbyPharmacies = pharmacies
      .map(pharmacy => {
        const distance = calculateDistance(
          userLat, 
          userLng, 
          pharmacy.location.coordinates.lat, 
          pharmacy.location.coordinates.lng
        );
        return { ...pharmacy, distance };
      })
      .filter(pharmacy => pharmacy.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);

    res.json({
      pharmacies: nearbyPharmacies,
      userLocation: { lat: userLat, lng: userLng },
      radius: radiusKm,
      count: nearbyPharmacies.length
    });

  } catch (error) {
    console.error('Get nearby pharmacies error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch nearby pharmacies',
      message: 'Internal server error' 
    });
  }
});

// Get pharmacy statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid ID',
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    // Get pharmacy details
    const pharmacy = await db.collection('pharmacies').findOne({ _id: new ObjectId(id) });
    
    if (!pharmacy) {
      return res.status(404).json({ 
        error: 'Pharmacy not found',
        message: 'No pharmacy found with the provided ID' 
      });
    }

    // Get medicine statistics
    const totalMedicines = await db.collection('medicines').countDocuments({ 
      pharmacyId: new ObjectId(id) 
    });

    const lowStockMedicines = await db.collection('medicines').countDocuments({ 
      pharmacyId: new ObjectId(id),
      stock: { $lt: 10 }
    });

    const expiringMedicines = await db.collection('medicines').countDocuments({ 
      pharmacyId: new ObjectId(id),
      expiryDate: { 
        $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        $gte: new Date()
      }
    });

    const totalValue = await db.collection('medicines').aggregate([
      { $match: { pharmacyId: new ObjectId(id) } },
      { $group: { _id: null, total: { $sum: { $multiply: ['$price', '$stock'] } } } }
    ]).toArray();

    res.json({
      pharmacy,
      stats: {
        totalMedicines,
        lowStockMedicines,
        expiringMedicines,
        totalInventoryValue: totalValue[0]?.total || 0
      }
    });

  } catch (error) {
    console.error('Get pharmacy stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pharmacy statistics',
      message: 'Internal server error' 
    });
  }
});

// Helper function to calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
}

export default router;
