import express from 'express';
import patientReminderService from '../services/patientReminderService.js';
import whatsappCloudService from '../services/whatsappCloudService.js';
import twilioWhatsAppService from '../services/twilioWhatsAppService.js';

const router = express.Router();

/**
 * Create reminders for a bill
 * POST /api/patient-reminders/create
 */
router.post('/create', async (req, res) => {
  try {
    const { billData } = req.body;

    if (!billData) {
      return res.status(400).json({ error: 'Bill data is required' });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Create reminders
    const reminders = patientReminderService.createReminder(billData, db);

    // Store in database
    const storeResult = await patientReminderService.storeReminders(reminders, db);

    if (!storeResult.success) {
      return res.status(500).json({ error: storeResult.error });
    }

    // Start reminder scheduler for this patient
    const twilioStatus = twilioWhatsAppService.getServiceStatus();
    const whatsappService = twilioStatus.configured ? twilioWhatsAppService : whatsappCloudService;

    patientReminderService.startReminderScheduler(
      billData.customerPhone,
      db,
      whatsappService,
      null // SMS service
    );

    res.status(201).json({
      success: true,
      message: 'Reminders created successfully',
      reminders: reminders,
      count: reminders.length
    });
  } catch (error) {
    console.error('Error creating reminders:', error);
    res.status(500).json({
      error: 'Failed to create reminders',
      message: error.message
    });
  }
});

/**
 * Add expiry alert to Patient Portal for all customers who purchased a medicine
 * POST /api/patient-reminders/add-expiry-alert
 * body: { medicineName: string }
 */
router.post('/add-expiry-alert', async (req, res) => {
  try {
    const { medicineName } = req.body;
    if (!medicineName) {
      return res.status(400).json({ success: false, error: 'medicineName is required' });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ success: false, error: 'Database not connected' });
    }

    // Normalize helper
    const norm = (s) => (s || '').toString().trim().toLowerCase();
    const target = norm(medicineName);

    // Load inventory med to extract genericName/expiry if available
    const med = await db.collection('medicines').findOne({ name: medicineName })
      || await db.collection('medicines').findOne({ genericName: medicineName });
    const invName = norm(med?.name);
    const invGeneric = norm(med?.genericName);
    const expiryDate = med?.expiryDate ? new Date(med.expiryDate) : null;

    // Pull recent bills and filter in memory for simulator compatibility
    const allBills = await db.collection('bills').find({}).toArray();
    const matchedBills = allBills.filter((b) => {
      const meds = Array.isArray(b.medicines) ? b.medicines : [];
      return meds.some((m) => {
        const n1 = norm(m.name);
        const g1 = norm(m.genericName);
        // Match by:
        // - exact case-insensitive
        // - contains match (to be forgiving)
        // - matches inventory generic/name variants
        return (
          n1 === target || g1 === target ||
          (target && (n1.includes(target) || g1.includes(target))) ||
          (invName && n1 === invName) ||
          (invGeneric && (n1 === invGeneric || g1 === invGeneric))
        );
      });
    });

    // Distinct customers from matched bills
    const unique = new Map();
    for (const b of matchedBills) {
      if (!b.customerPhone) continue;
      if (!unique.has(b.customerPhone)) {
        unique.set(b.customerPhone, { name: b.customerName || 'Patient', billNumber: b.billNumber });
      }
    }

    const now = new Date();
    const reminders = Array.from(unique.entries()).map(([phone, meta]) => ({
      _id: `reminder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      billId: meta.billNumber || null,
      customerPhone: phone,
      customerName: meta.name,
      medicineName,
      medicineId: medicineName,
      quantity: 1,
      dosagePattern: '1-0-0',
      reminderTimes: [{ hour: 9, minute: 0, label: 'Morning' }],
      expiryDate,
      daysUntilExpiry: expiryDate ? Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24)) : -1,
      status: 'active',
      consumedDoses: 0,
      totalDoses: 1,
      createdAt: now,
      updatedAt: now,
      lastReminderSent: null,
      nextReminderTime: now
    }));

    if (reminders.length === 0) {
      return res.json({ success: true, created: 0, message: 'No customers found who purchased this medicine' });
    }

    const store = await patientReminderService.storeReminders(reminders, db);
    if (!store.success) {
      return res.status(500).json({ success: false, error: store.error || 'Failed to store reminders' });
    }

    return res.status(201).json({ success: true, created: reminders.length, message: 'Added to Patient Portal' });
  } catch (error) {
    console.error('Error adding expiry alert to patient portal:', error);
    return res.status(500).json({ success: false, error: 'Failed to add to patient portal', message: error.message });
  }
});

/**
 * Get pending reminders with expiry alerts for patient
 * GET /api/patient-reminders/pending/:customerPhone
 * MUST BE BEFORE generic /:customerPhone route!
 */
router.get('/pending/:customerPhone', async (req, res) => {
  try {
    const { customerPhone } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    console.log(`🔍 Fetching pending reminders for phone: ${customerPhone}`);

    // Try multiple phone formats
    let reminders = [];
    
    // Try exact match first
    reminders = await db.collection('reminders')
      .find({
        customerPhone: customerPhone,
        $or: [
          { status: 'active' },
          { status: { $exists: false } }
        ]
      })
      .toArray();

    console.log(`✅ Found ${reminders.length} reminders for exact match: ${customerPhone}`);

    // If no reminders found, try with +91 prefix
    if (reminders.length === 0 && !customerPhone.startsWith('+')) {
      const phoneWithPrefix = '+91' + customerPhone;
      reminders = await db.collection('reminders')
        .find({
          customerPhone: phoneWithPrefix,
          $or: [
            { status: 'active' },
            { status: { $exists: false } }
          ]
        })
        .toArray();
      console.log(`✅ Found ${reminders.length} reminders with +91 prefix: ${phoneWithPrefix}`);
    }

    // If still no reminders, try without +91 prefix
    if (reminders.length === 0 && customerPhone.startsWith('+91')) {
      const phoneWithoutPrefix = customerPhone.replace('+91', '');
      reminders = await db.collection('reminders')
        .find({
          customerPhone: phoneWithoutPrefix,
          $or: [
            { status: 'active' },
            { status: { $exists: false } }
          ]
        })
        .toArray();
      console.log(`✅ Found ${reminders.length} reminders without +91 prefix: ${phoneWithoutPrefix}`);
    }

    // Process reminders with expiry alerts
    const processedReminders = reminders.map(reminder => {
      const expiryDate = new Date(reminder.expiryDate);
      const now = new Date();
      const daysUntilExpiry = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
      
      // Determine expiry status
      let expiryStatus = 'safe';
      if (daysUntilExpiry <= 0) {
        expiryStatus = 'expired';
      } else if (daysUntilExpiry <= 7) {
        expiryStatus = 'expiring-soon';
      } else if (daysUntilExpiry <= 14) {
        expiryStatus = 'expiring-soon-2weeks';
      }

      return {
        _id: reminder._id,
        medicineName: reminder.medicineName,
        dosagePattern: reminder.dosagePattern,
        quantity: reminder.quantity,
        expiryDate: reminder.expiryDate,
        daysUntilExpiry: daysUntilExpiry,
        expiryStatus: expiryStatus,
        reminderTimes: reminder.reminderTimes,
        consumedDoses: reminder.consumedDoses || 0,
        totalDoses: reminder.totalDoses || 0,
        createdAt: reminder.createdAt
      };
    });

    // Separate into active and expiring
    const activeReminders = processedReminders.filter(r => r.expiryStatus === 'safe');
    const expiringReminders = processedReminders.filter(r => r.expiryStatus !== 'safe');

    res.json({
      success: true,
      totalReminders: processedReminders.length,
      activeCount: activeReminders.length,
      expiringCount: expiringReminders.length,
      reminders: processedReminders,
      activeReminders: activeReminders,
      expiringReminders: expiringReminders,
      hasNotifications: expiringReminders.length > 0
    });
  } catch (error) {
    console.error('Error fetching pending reminders:', error);
    res.status(500).json({
      error: 'Failed to fetch pending reminders',
      message: error.message
    });
  }
});

/**
 * Get patient reminders
 * GET /api/patient-reminders/:customerPhone
 */
router.get('/:customerPhone', async (req, res) => {
  try {
    const { customerPhone } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const result = await patientReminderService.getPatientReminders(customerPhone, db);

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    res.json({
      success: true,
      reminders: result.reminders,
      count: result.count
    });
  } catch (error) {
    console.error('Error fetching reminders:', error);
    res.status(500).json({
      error: 'Failed to fetch reminders',
      message: error.message
    });
  }
});

/**
 * Mark dose as consumed
 * PUT /api/patient-reminders/:reminderId/consume
 */
router.put('/:reminderId/consume', async (req, res) => {
  try {
    const { reminderId } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const result = await patientReminderService.markDoseConsumed(reminderId, db);

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    res.json({
      success: true,
      message: 'Dose marked as consumed',
      updated: result.updated
    });
  } catch (error) {
    console.error('Error marking dose consumed:', error);
    res.status(500).json({
      error: 'Failed to mark dose consumed',
      message: error.message
    });
  }
});

/**
 * Get active reminders for today
 * GET /api/patient-reminders/today/:customerPhone
 */
router.get('/today/:customerPhone', async (req, res) => {
  try {
    const { customerPhone } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const reminders = await db.collection('reminders')
      .find({
        customerPhone: customerPhone,
        status: 'active'
      })
      .toArray();

    // Filter reminders with today's reminder times
    const now = new Date();
    const todayReminders = reminders.map(reminder => {
      const upcomingTimes = reminder.reminderTimes.filter(time => {
        const reminderTime = new Date();
        reminderTime.setHours(time.hour, time.minute, 0, 0);
        return reminderTime > now;
      });

      return {
        ...reminder,
        upcomingTimes: upcomingTimes
      };
    }).filter(r => r.upcomingTimes.length > 0);

    res.json({
      success: true,
      reminders: todayReminders,
      count: todayReminders.length
    });
  } catch (error) {
    console.error('Error fetching today reminders:', error);
    res.status(500).json({
      error: 'Failed to fetch today reminders',
      message: error.message
    });
  }
});

/**
 * Send test reminder
 * POST /api/patient-reminders/test-send
 */
router.post('/test-send', async (req, res) => {
  try {
    const { customerPhone, medicineName } = req.body;

    if (!customerPhone || !medicineName) {
      return res.status(400).json({ error: 'Customer phone and medicine name are required' });
    }

    const twilioStatus = twilioWhatsAppService.getServiceStatus();
    const whatsappService = twilioStatus.configured ? twilioWhatsAppService : whatsappCloudService;

    const message = `💊 **Test Reminder**\n\n` +
      `Medicine: ${medicineName}\n` +
      `Dosage: 1-1-1\n` +
      `Time: ${new Date().toLocaleTimeString('en-IN')}\n\n` +
      `This is a test reminder. Take your medicine on time! ⏰`;

    const result = await whatsappService.sendCustomMessage(customerPhone, message);

    res.json({
      success: result.success,
      message: 'Test reminder sent',
      result: result
    });
  } catch (error) {
    console.error('Error sending test reminder:', error);
    res.status(500).json({
      error: 'Failed to send test reminder',
      message: error.message
    });
  }
});

export default router;
