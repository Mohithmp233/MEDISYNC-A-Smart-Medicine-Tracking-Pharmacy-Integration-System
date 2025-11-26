import express from 'express';

const router = express.Router();

// Medicine Reminders Management

// Create medicine reminder
router.post('/reminders/create', async (req, res) => {
  try {
    const { userId, medicineId, medicineName, dose, startDate, endDate, frequency } = req.body;

    if (!userId || !medicineId || !medicineName || !dose) {
      return res.status(400).json({
        error: 'Missing required fields: userId, medicineId, medicineName, dose'
      });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Calculate remaining doses
    const start = new Date(startDate);
    const end = new Date(endDate);
    const daysCount = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    let remainingDoses = daysCount;

    if (frequency === 'daily') {
      remainingDoses = daysCount;
    } else if (frequency === 'twice-daily') {
      remainingDoses = daysCount * 2;
    } else if (frequency === 'thrice-daily') {
      remainingDoses = daysCount * 3;
    }

    const reminder = {
      userId,
      medicineId,
      medicineName,
      dose,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      frequency: frequency || 'daily',
      enabled: true,
      consumedDates: [],
      remainingDoses,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('reminders').insertOne(reminder);

    res.status(201).json({
      success: true,
      message: 'Medicine reminder created successfully',
      reminderId: result.insertedId,
      reminder: {
        ...reminder,
        remainingDoses
      }
    });
  } catch (error) {
    console.error('Error creating reminder:', error);
    res.status(500).json({
      error: 'Failed to create reminder',
      message: error.message
    });
  }
});

// Get all reminders for patient
router.get('/reminders/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const reminders = await db.collection('reminders')
      .find({ userId, enabled: true })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: reminders,
      totalReminders: reminders.length
    });
  } catch (error) {
    console.error('Error fetching reminders:', error);
    res.status(500).json({
      error: 'Failed to fetch reminders',
      message: error.message
    });
  }
});

// Mark medicine as consumed
router.put('/reminders/:reminderId/mark-consumed', async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { date } = req.body;

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const { ObjectId } = await import('mongodb');
    const consumeDate = new Date(date || new Date());

    const result = await db.collection('reminders').updateOne(
      { _id: new ObjectId(reminderId) },
      {
        $push: { consumedDates: consumeDate },
        $inc: { remainingDoses: -1 },
        $set: { updatedAt: new Date() }
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({
      success: true,
      message: 'Medicine marked as consumed',
      reminderId
    });
  } catch (error) {
    console.error('Error marking medicine as consumed:', error);
    res.status(500).json({
      error: 'Failed to mark medicine as consumed',
      message: error.message
    });
  }
});

// Get remaining medicines for reminder
router.get('/reminders/:reminderId/remaining', async (req, res) => {
  try {
    const { reminderId } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const { ObjectId } = await import('mongodb');
    const reminder = await db.collection('reminders').findOne({
      _id: new ObjectId(reminderId)
    });

    if (!reminder) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({
      success: true,
      data: {
        medicineName: reminder.medicineName,
        dose: reminder.dose,
        remainingDoses: reminder.remainingDoses,
        consumedDates: reminder.consumedDates,
        endDate: reminder.endDate
      }
    });
  } catch (error) {
    console.error('Error fetching remaining medicines:', error);
    res.status(500).json({
      error: 'Failed to fetch remaining medicines',
      message: error.message
    });
  }
});

// Disable/Delete reminder
router.delete('/reminders/:reminderId', async (req, res) => {
  try {
    const { reminderId } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const { ObjectId } = await import('mongodb');
    const result = await db.collection('reminders').updateOne(
      { _id: new ObjectId(reminderId) },
      { $set: { enabled: false, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({
      success: true,
      message: 'Reminder disabled successfully',
      reminderId
    });
  } catch (error) {
    console.error('Error disabling reminder:', error);
    res.status(500).json({
      error: 'Failed to disable reminder',
      message: error.message
    });
  }
});

// Doctor Search Enhancement

// Search doctors by symptoms
router.get('/doctors/search-by-symptoms', async (req, res) => {
  try {
    const { symptoms, state, city } = req.query;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Build query
    const query = {};
    if (state) query.state = state;
    if (city) query.city = city;

    // Search doctors (using existing doctor data)
    const doctors = await db.collection('doctors')
      .find(query)
      .limit(20)
      .toArray();

    res.json({
      success: true,
      data: doctors,
      count: doctors.length,
      filters: { symptoms, state, city }
    });
  } catch (error) {
    console.error('Error searching doctors by symptoms:', error);
    res.status(500).json({
      error: 'Failed to search doctors',
      message: error.message
    });
  }
});

// Search doctors by location
router.get('/doctors/search-by-location', async (req, res) => {
  try {
    const { state, city, specialization } = req.query;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const query = {};
    if (state) query.state = state;
    if (city) query.city = city;
    if (specialization) query.specialization = specialization;

    const doctors = await db.collection('doctors')
      .find(query)
      .limit(20)
      .toArray();

    res.json({
      success: true,
      data: doctors,
      count: doctors.length,
      filters: { state, city, specialization }
    });
  } catch (error) {
    console.error('Error searching doctors by location:', error);
    res.status(500).json({
      error: 'Failed to search doctors',
      message: error.message
    });
  }
});

// Get doctor details
router.get('/doctors/:doctorId/details', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Get doctor from existing data
    const doctors = await db.collection('doctors').find({}).toArray();
    const doctor = doctors.find(d => d.name === doctorId || d._id?.toString() === doctorId);

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json({
      success: true,
      data: {
        name: doctor.name,
        specialization: doctor.specialization,
        clinicName: doctor.clinicName || 'Not specified',
        address: doctor.address || 'Not specified',
        phone: doctor.phone || 'Not specified',
        availability: doctor.availability || 'Not specified',
        reviews: doctor.reviews || [],
        rating: doctor.rating || 0
      }
    });
  } catch (error) {
    console.error('Error fetching doctor details:', error);
    res.status(500).json({
      error: 'Failed to fetch doctor details',
      message: error.message
    });
  }
});

// Get doctor location for map
router.get('/doctors/:doctorId/location', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const doctors = await db.collection('doctors').find({}).toArray();
    const doctor = doctors.find(d => d.name === doctorId || d._id?.toString() === doctorId);

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json({
      success: true,
      data: {
        name: doctor.name,
        address: doctor.address || 'Not specified',
        latitude: doctor.latitude || 0,
        longitude: doctor.longitude || 0,
        clinicName: doctor.clinicName || 'Not specified'
      }
    });
  } catch (error) {
    console.error('Error fetching doctor location:', error);
    res.status(500).json({
      error: 'Failed to fetch doctor location',
      message: error.message
    });
  }
});

// Pharmacy Search

// Get nearby pharmacies
router.get('/pharmacies/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius } = req.query;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Get pharmacies (simulated)
    const pharmacies = [
      {
        name: 'MediSync Pharmacy',
        address: 'Mumbai, India',
        phone: '+919480533031',
        latitude: 19.0760,
        longitude: 72.8777,
        distance: 0.5
      },
      {
        name: 'Health Plus Pharmacy',
        address: 'Bandra, Mumbai',
        phone: '+919876543210',
        latitude: 19.0596,
        longitude: 72.8295,
        distance: 2.3
      }
    ];

    res.json({
      success: true,
      data: pharmacies,
      count: pharmacies.length,
      filters: { latitude, longitude, radius }
    });
  } catch (error) {
    console.error('Error fetching nearby pharmacies:', error);
    res.status(500).json({
      error: 'Failed to fetch nearby pharmacies',
      message: error.message
    });
  }
});

// Get pharmacy location for map
router.get('/pharmacies/:pharmacyId/location', async (req, res) => {
  try {
    const { pharmacyId } = req.params;

    // Simulated pharmacy data
    const pharmacies = {
      'medisync': {
        name: 'MediSync Pharmacy',
        address: 'Mumbai, India',
        latitude: 19.0760,
        longitude: 72.8777
      },
      'health-plus': {
        name: 'Health Plus Pharmacy',
        address: 'Bandra, Mumbai',
        latitude: 19.0596,
        longitude: 72.8295
      }
    };

    const pharmacy = pharmacies[pharmacyId];
    if (!pharmacy) {
      return res.status(404).json({ error: 'Pharmacy not found' });
    }

    res.json({
      success: true,
      data: pharmacy
    });
  } catch (error) {
    console.error('Error fetching pharmacy location:', error);
    res.status(500).json({
      error: 'Failed to fetch pharmacy location',
      message: error.message
    });
  }
});

export default router;
