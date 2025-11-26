import express from 'express';

const router = express.Router();

// Pharmacy Inventory Management

// Add new medicine to inventory
router.post('/inventory/add-medicine', async (req, res) => {
  try {
    const { name, price, dose, stockQuantity, expiryDate, category, manufacturer } = req.body;

    // Only require: name, price, stockQuantity
    if (!name || !price || stockQuantity === undefined || stockQuantity === null) {
      return res.status(400).json({
        error: 'Missing required fields: name, price, stockQuantity'
      });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Parse expiry date properly
    let parsedExpiryDate = null;
    if (expiryDate) {
      parsedExpiryDate = new Date(expiryDate);
      if (isNaN(parsedExpiryDate.getTime())) {
        return res.status(400).json({
          error: 'Invalid expiry date format',
          message: 'Please provide a valid date in YYYY-MM-DD format'
        });
      }
    }

    const medicine = {
      name,
      price: parseFloat(price),
      dose: dose || 'Not specified',
      stockQuantity: parseInt(stockQuantity),
      expiryDate: parsedExpiryDate,
      category: category || 'General',
      manufacturer: manufacturer || 'Unknown',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    console.log(`📝 Adding medicine: ${name}`);
    console.log(`📅 Expiry Date: ${expiryDate}`);
    console.log(`📅 Parsed Expiry: ${parsedExpiryDate}`);
    console.log(`📅 Days until expiry: ${Math.ceil((parsedExpiryDate - new Date()) / (1000 * 60 * 60 * 24))}`);

    const result = await db.collection('medicines').insertOne(medicine);

    res.status(201).json({
      success: true,
      message: 'Medicine added to inventory successfully',
      medicineId: result.insertedId,
      medicine
    });
  } catch (error) {
    console.error('Error adding medicine:', error);
    res.status(500).json({
      error: 'Failed to add medicine',
      message: error.message
    });
  }
});

// Update medicine (full update - name, price, expiry, stock, etc.)
router.put('/inventory/update-medicine/:medicineId', async (req, res) => {
  try {
    const { medicineId } = req.params;
    const { name, price, stockQuantity, expiryDate, manufacturer, dose, category, batchNo } = req.body;

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Parse expiry date if provided
    let parsedExpiryDate = null;
    if (expiryDate) {
      parsedExpiryDate = new Date(expiryDate);
      if (isNaN(parsedExpiryDate.getTime())) {
        return res.status(400).json({
          error: 'Invalid expiry date format',
          message: 'Please provide a valid date'
        });
      }
    }

    // Build update object with only provided fields
    const updateData = {};
    if (name) updateData.name = name;
    if (price) updateData.price = parseFloat(price);
    if (stockQuantity !== undefined) updateData.stockQuantity = parseInt(stockQuantity);
    if (parsedExpiryDate) updateData.expiryDate = parsedExpiryDate;
    if (manufacturer) updateData.manufacturer = manufacturer;
    if (dose) updateData.dose = dose;
    if (category) updateData.category = category;
    if (batchNo) updateData.batchNo = batchNo;
    
    updateData.updatedAt = new Date();

    console.log(`📝 Updating medicine: ${medicineId}`);
    console.log(`📊 Update data:`, updateData);

    // Try with string ID first (for MongoDB Simulator), then with ObjectId (for real MongoDB)
    let result;
    try {
      const { ObjectId } = await import('mongodb');
      if (ObjectId.isValid(medicineId)) {
        result = await db.collection('medicines').updateOne(
          { _id: new ObjectId(medicineId) },
          { $set: updateData }
        );
      } else {
        // Use string ID for simulator
        result = await db.collection('medicines').updateOne(
          { _id: medicineId },
          { $set: updateData }
        );
      }
    } catch (err) {
      // Fallback to string ID
      result = await db.collection('medicines').updateOne(
        { _id: medicineId },
        { $set: updateData }
      );
    }

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }

    // Fetch updated medicine
    let updatedMedicine;
    try {
      const { ObjectId } = await import('mongodb');
      if (ObjectId.isValid(medicineId)) {
        updatedMedicine = await db.collection('medicines').findOne({ _id: new ObjectId(medicineId) });
      } else {
        updatedMedicine = await db.collection('medicines').findOne({ _id: medicineId });
      }
    } catch (err) {
      updatedMedicine = await db.collection('medicines').findOne({ _id: medicineId });
    }

    console.log(`✅ Medicine updated successfully`);
    console.log(`📅 New expiry date: ${updatedMedicine.expiryDate}`);

    res.json({
      success: true,
      message: 'Medicine updated successfully',
      medicine: updatedMedicine
    });
  } catch (error) {
    console.error('Error updating medicine:', error);
    res.status(500).json({
      error: 'Failed to update medicine',
      message: error.message
    });
  }
});

// Delete medicine from inventory
router.delete('/inventory/delete-medicine/:medicineId', async (req, res) => {
  try {
    const { medicineId } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    console.log(`🗑️ Deleting medicine: ${medicineId}`);

    let result;
    try {
      const { ObjectId } = await import('mongodb');
      if (ObjectId.isValid(medicineId)) {
        result = await db.collection('medicines').deleteOne({ _id: new ObjectId(medicineId) });
      } else {
        result = await db.collection('medicines').deleteOne({ _id: medicineId });
      }
    } catch (err) {
      result = await db.collection('medicines').deleteOne({ _id: medicineId });
    }

    if (!result || result.deletedCount === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }

    res.json({
      success: true,
      message: 'Medicine deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting medicine:', error);
    res.status(500).json({
      error: 'Failed to delete medicine',
      message: error.message
    });
  }
});

// Update medicine stock after billing
router.put('/inventory/update-stock/:medicineId', async (req, res) => {
  try {
    const { medicineId } = req.params;
    const { quantity } = req.body;

    if (!quantity) {
      return res.status(400).json({ error: 'Quantity is required' });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Try with string ID first (for MongoDB Simulator), then with ObjectId (for real MongoDB)
    let result;
    try {
      const { ObjectId } = await import('mongodb');
      if (ObjectId.isValid(medicineId)) {
        result = await db.collection('medicines').updateOne(
          { _id: new ObjectId(medicineId) },
          {
            $inc: { stockQuantity: -parseInt(quantity) },
            $set: { updatedAt: new Date() }
          }
        );
      } else {
        // Use string ID for simulator
        result = await db.collection('medicines').updateOne(
          { _id: medicineId },
          {
            $inc: { stockQuantity: -parseInt(quantity) },
            $set: { updatedAt: new Date() }
          }
        );
      }
    } catch (err) {
      // Fallback to string ID
      result = await db.collection('medicines').updateOne(
        { _id: medicineId },
        {
          $inc: { stockQuantity: -parseInt(quantity) },
          $set: { updatedAt: new Date() }
        }
      );
    }

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }

    res.json({
      success: true,
      message: 'Stock updated successfully',
      medicineId
    });
  } catch (error) {
    console.error('Error updating stock:', error);
    res.status(500).json({
      error: 'Failed to update stock',
      message: error.message
    });
  }
});

// Get all medicines in inventory
router.get('/inventory/medicines', async (req, res) => {
  try {
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const medicines = await db.collection('medicines').find({}).toArray();

    res.json({
      success: true,
      data: medicines,
      totalMedicines: medicines.length
    });
  } catch (error) {
    console.error('Error fetching medicines:', error);
    res.status(500).json({
      error: 'Failed to fetch medicines',
      message: error.message
    });
  }
});

// Get low stock medicines
router.get('/low-stock', async (req, res) => {
  try {
    const threshold = req.query.threshold || 10;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const lowStockMedicines = await db.collection('medicines')
      .find({ stockQuantity: { $lt: parseInt(threshold) } })
      .toArray();

    res.json({
      success: true,
      data: lowStockMedicines,
      threshold: parseInt(threshold),
      count: lowStockMedicines.length
    });
  } catch (error) {
    console.error('Error fetching low stock medicines:', error);
    res.status(500).json({
      error: 'Failed to fetch low stock medicines',
      message: error.message
    });
  }
});

// Get medicines expiring soon
router.get('/expiring-soon', async (req, res) => {
  try {
    const days = req.query.days || 30;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const expiringMedicines = await db.collection('medicines')
      .find({
        expiryDate: {
          $gte: new Date(),
          $lte: futureDate
        }
      })
      .toArray();

    res.json({
      success: true,
      data: expiringMedicines,
      daysWindow: parseInt(days),
      count: expiringMedicines.length
    });
  } catch (error) {
    console.error('Error fetching expiring medicines:', error);
    res.status(500).json({
      error: 'Failed to fetch expiring medicines',
      message: error.message
    });
  }
});

// Get total medicines count
router.get('/total-medicines', async (req, res) => {
  try {
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const totalCount = await db.collection('medicines').countDocuments();
    const totalStock = await db.collection('medicines').aggregate([
      { $group: { _id: null, totalStock: { $sum: '$stockQuantity' } } }
    ]).toArray();

    res.json({
      success: true,
      data: {
        totalMedicines: totalCount,
        totalStock: totalStock[0]?.totalStock || 0
      }
    });
  } catch (error) {
    console.error('Error fetching total medicines:', error);
    res.status(500).json({
      error: 'Failed to fetch total medicines',
      message: error.message
    });
  }
});

// Get today's sales
router.get('/sales/today', async (req, res) => {
  try {
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysSales = await db.collection('bills')
      .find({
        createdAt: {
          $gte: today,
          $lt: tomorrow
        }
      })
      .toArray();

    const totalRevenue = todaysSales.reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);
    const totalBills = todaysSales.length;

    res.json({
      success: true,
      data: {
        totalBills,
        totalRevenue,
        bills: todaysSales
      }
    });
  } catch (error) {
    console.error('Error fetching today sales:', error);
    res.status(500).json({
      error: 'Failed to fetch today sales',
      message: error.message
    });
  }
});

// Get recently billed customers
router.get('/customers/recent', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const recentCustomers = await db.collection('bills')
      .find({})
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .toArray();

    const uniqueCustomers = [];
    const seenPhones = new Set();

    for (const bill of recentCustomers) {
      if (!seenPhones.has(bill.customerPhone)) {
        uniqueCustomers.push({
          name: bill.customerName,
          phone: bill.customerPhone,
          email: bill.customerEmail,
          lastBillDate: bill.createdAt,
          lastBillAmount: bill.totalAmount,
          billNumber: bill.billNumber
        });
        seenPhones.add(bill.customerPhone);
      }
    }

    res.json({
      success: true,
      data: uniqueCustomers.slice(0, parseInt(limit))
    });
  } catch (error) {
    console.error('Error fetching recent customers:', error);
    res.status(500).json({
      error: 'Failed to fetch recent customers',
      message: error.message
    });
  }
});

// Get customer purchase history
router.get('/customers/:phone/history', async (req, res) => {
  try {
    const { phone } = req.params;
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const customerHistory = await db.collection('bills')
      .find({ customerPhone: phone })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: {
        customerPhone: phone,
        totalBills: customerHistory.length,
        bills: customerHistory
      }
    });
  } catch (error) {
    console.error('Error fetching customer history:', error);
    res.status(500).json({
      error: 'Failed to fetch customer history',
      message: error.message
    });
  }
});

// Send expiry notification
router.post('/notifications/expiry', async (req, res) => {
  try {
    const { customerPhone, medicineName, expiryDate } = req.body;

    if (!customerPhone || !medicineName || !expiryDate) {
      return res.status(400).json({
        error: 'Missing required fields: customerPhone, medicineName, expiryDate'
      });
    }

    // Simulate notification (in production, integrate with SMS/WhatsApp)
    console.log(`📢 Expiry Notification:`);
    console.log(`   To: ${customerPhone}`);
    console.log(`   Medicine: ${medicineName}`);
    console.log(`   Expiry Date: ${expiryDate}`);

    res.json({
      success: true,
      message: 'Expiry notification sent successfully',
      notification: {
        customerPhone,
        medicineName,
        expiryDate,
        sentAt: new Date()
      }
    });
  } catch (error) {
    console.error('Error sending expiry notification:', error);
    res.status(500).json({
      error: 'Failed to send expiry notification',
      message: error.message
    });
  }
});

export default router;
