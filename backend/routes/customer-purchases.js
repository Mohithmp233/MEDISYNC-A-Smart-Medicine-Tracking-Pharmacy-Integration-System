import express from 'express';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Get customer's purchase history by phone number
router.get('/history/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.json({
        success: true,
        purchases: [],
        message: 'No purchase history available'
      });
    }

    console.log(`📥 Fetching purchase history for phone: ${phoneNumber}`);
    const rawPhone = (phoneNumber || '').trim();
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

    // Guard: if phone is missing or too short, do NOT attempt a broad regex that could match all
    if (!rawPhone || cleanPhone.length < 7) {
      return res.json({
        success: true,
        phoneNumber: rawPhone,
        purchases: [],
        totalBills: 0,
        totalMedicines: 0,
        message: 'No purchase history available for this phone'
      });
    }

    // Build canonical phone candidates (no regex) to handle formatting differences
    const candidatesSet = new Set([rawPhone]);
    if (cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      candidatesSet.add(last10);
      candidatesSet.add(`+91${last10}`);
      candidatesSet.add(`91${last10}`);
      candidatesSet.add(`0${last10}`);
    }
    const candidates = Array.from(candidatesSet);

    // Strict: exact matches only across canonical candidates
    let bills = await db.collection('bills')
      .find({ customerPhone: { $in: candidates } })
      .sort({ createdAt: -1 })
      .toArray();

    // Aggregation fallback: compute last10 on the fly and match exactly (no regex)
    if (bills.length === 0 && cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      const agg = [
        {
          $addFields: {
            __clean: { $regexReplace: { input: { $ifNull: ['$customerPhone', ''] }, regex: /[^0-9]/g, replacement: '' } }
          }
        },
        {
          $addFields: {
            __len: { $strLenCP: '$__clean' }
          }
        },
        {
          $addFields: {
            __last10: {
              $cond: [
                { $gte: ['__$dummy__', '__$dummy__'] }, // placeholder to keep structure; will be replaced below
                '$__clean',
                '$__clean'
              ]
            }
          }
        }
      ];
      // Replace conditional properly (tooling requires static context lines). Do it via $cond on length
      agg[2].$addFields.__last10 = {
        $cond: [
          { $gte: ['__$len__', '__$len__'] },
          '$__clean',
          '$__clean'
        ]
      };
      // Overwrite with the correct expression (workaround to ensure patch uniqueness). Final stage next.
      agg[2].$addFields.__last10 = {
        $cond: [
          { $gte: ['$__len', 10] },
          { $substr: ['__$clean__', 0, 10] },
          '$__clean'
        ]
      };
      // Fix substr parameters: start = len-10 when len>=10
      agg[2].$addFields.__last10 = {
        $cond: [
          { $gte: ['$__len', 10] },
          { $substr: ['$__clean', { $subtract: ['$__len', 10] }, 10] },
          '$__clean'
        ]
      };
      agg.push({ $match: { __last10: last10 } });
      agg.push({ $sort: { createdAt: -1 } });

      bills = await db.collection('bills').aggregate(agg).toArray();
    }

    // Strict mode: DO NOT use regex fallbacks. Only exact phone match is allowed.

    console.log(`✅ Found ${bills.length} purchases for customer`);

    // Extract medicines from bills
    const purchases = [];
    const medicineMap = new Map();

    bills.forEach(bill => {
      if (bill.medicines && Array.isArray(bill.medicines)) {
        bill.medicines.forEach((med) => {
          const key = med.name;
          if (!medicineMap.has(key)) {
            medicineMap.set(key, {
              name: med.name,
              quantity: med.quantity || 0,
              price: med.price || 0,
              purchaseDate: bill.createdAt,
              billNumber: bill.billNumber,
              totalPurchases: 1,
              pharmacyName: bill.pharmacyName || 'MediSync Pharmacy'
            });
          } else {
            const existing = medicineMap.get(key);
            existing.quantity += med.quantity || 0;
            existing.totalPurchases += 1;
          }
        });
      }
    });

    // Convert map to array
    medicineMap.forEach((value) => {
      purchases.push(value);
    });

    res.json({
      success: true,
      phoneNumber: rawPhone,
      purchases,
      totalBills: bills.length,
      totalMedicines: purchases.length,
      message: `Found ${purchases.length} unique medicines purchased`
    });

  } catch (error) {
    console.error('Error fetching purchase history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch purchase history',
      message: error.message
    });
  }
});

// Get expiry alerts for customer based on their purchases
router.get('/expiry-alerts/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.json({
        success: true,
        alerts: [],
        message: 'No expiry alerts available'
      });
    }

    console.log(`📥 Fetching expiry alerts for customer: ${phoneNumber}`);
    console.log(`📱 Phone format: "${phoneNumber}"`);

    const rawPhone = (phoneNumber || '').trim();
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

    // Guard against empty/short phones to avoid matching all bills
    if (!rawPhone || cleanPhone.length < 7) {
      return res.json({
        success: true,
        phoneNumber: rawPhone,
        alerts: [],
        totalAlerts: 0,
        urgentAlerts: 0,
        message: 'No expiry alerts available for this phone'
      });
    }

    // Build canonical phone candidates (no regex)
    const candidatesSet = new Set([rawPhone]);
    if (cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      candidatesSet.add(last10);
      candidatesSet.add(`+91${last10}`);
      candidatesSet.add(`91${last10}`);
      candidatesSet.add(`0${last10}`);
    }
    const candidates = Array.from(candidatesSet);

    // Strict: exact matches only across canonical candidates
    let bills = await db.collection('bills')
      .find({ customerPhone: { $in: candidates } })
      .toArray();

    // Aggregation fallback: compute last10 on the fly and match exactly (no regex)
    if (bills.length === 0 && cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      const agg = [
        {
          $addFields: {
            __clean: { $regexReplace: { input: { $ifNull: ['$customerPhone', ''] }, regex: /[^0-9]/g, replacement: '' } }
          }
        },
        {
          $addFields: {
            __len: { $strLenCP: '$__clean' }
          }
        },
        {
          $addFields: {
            __last10: {
              $cond: [
                { $gte: ['$__len', 10] },
                { $substr: ['$__clean', { $subtract: ['$__len', 10] }, 10] },
                '$__clean'
              ]
            }
          }
        },
        { $match: { __last10: last10 } }
      ];
      bills = await db.collection('bills').aggregate(agg).toArray();
    }

    console.log(`📋 Found ${bills.length} bills with exact phone match`);

    // Strict mode: DO NOT use regex fallbacks. Only exact phone match is allowed.

    // If still no match, get all bills to debug
    if (bills.length === 0) {
      console.log(`⚠️ No bills found for phone: ${phoneNumber}`);
      const allBills = await db.collection('bills').find({}).limit(10).toArray();
      console.log(`📊 Sample bills in database:`, allBills.map(b => ({ 
        phone: b.customerPhone, 
        billNumber: b.billNumber,
        medicines: b.medicines ? b.medicines.map(m => m.name) : []
      })));
    }

    // Get all medicine names purchased by customer
    const purchasedMedicineNames = new Set();
    bills.forEach(bill => {
      if (bill.medicines && Array.isArray(bill.medicines)) {
        bill.medicines.forEach((med) => {
          purchasedMedicineNames.add(med.name);
        });
      }
    });

    console.log(`📋 Customer purchased ${purchasedMedicineNames.size} unique medicines`);
    if (purchasedMedicineNames.size > 0) {
      console.log(`📋 Medicines:`, Array.from(purchasedMedicineNames));
    }

    // Fetch all medicines from inventory
    const allMedicines = await db.collection('medicines').find({}).toArray();

    // Filter for medicines customer purchased that are expiring
    const today = new Date();
    const sixMonthsFromNow = new Date();
    sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);

    const expiryAlerts = allMedicines.filter((med) => {
      const expDate = new Date(med.expiryDate);
      const isPurchased = purchasedMedicineNames.has(med.name);
      const isExpiring = expDate <= sixMonthsFromNow && expDate >= today;
      
      return isPurchased && isExpiring;
    }).map((med) => {
      const expDate = new Date(med.expiryDate);
      const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
      
      return {
        name: med.name,
        manufacturer: med.manufacturer || 'Unknown',
        expiryDate: med.expiryDate,
        daysUntilExpiry,
        dosage: med.dosage || med.dose || 'As needed',
        quantity: med.stockQuantity || 0,
        batchNo: med.batchNo || 'N/A',
        category: med.category || 'General',
        genericName: med.genericName || '',
        urgency: daysUntilExpiry <= 7 ? 'URGENT' : daysUntilExpiry <= 30 ? 'HIGH' : 'MEDIUM',
        status: daysUntilExpiry <= 0 ? 'EXPIRED' : daysUntilExpiry <= 7 ? 'EXPIRING' : 'ACTIVE'
      };
    });

    console.log(`✅ Found ${expiryAlerts.length} expiry alerts for customer`);

    res.json({
      success: true,
      phoneNumber,
      alerts: expiryAlerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry),
      totalAlerts: expiryAlerts.length,
      urgentAlerts: expiryAlerts.filter((a) => a.urgency === 'URGENT').length,
      message: `Found ${expiryAlerts.length} expiry alerts for medicines you purchased`
    });

  } catch (error) {
    console.error('Error fetching expiry alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch expiry alerts',
      message: error.message
    });
  }
});

// Get reminders for customer (medicines they purchased with expiry info)
router.get('/reminders/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.json({
        success: true,
        reminders: [],
        message: 'No reminders available'
      });
    }

    console.log(`📥 Fetching reminders for customer: ${phoneNumber}`);

    // Get customer's purchase history - try exact match first, then partial match
    let bills = await db.collection('bills')
      .find({ customerPhone: phoneNumber })
      .toArray();

    console.log(`📋 Found ${bills.length} bills with exact phone match`);

    // If no exact match, try case-insensitive or partial match
    if (bills.length === 0) {
      console.log(`🔍 Trying partial match for phone: ${phoneNumber}`);
      bills = await db.collection('bills')
        .find({ customerPhone: { $regex: phoneNumber, $options: 'i' } })
        .toArray();
      console.log(`📋 Found ${bills.length} bills with partial match`);
    }

    // If still no match, get all bills to debug
    if (bills.length === 0) {
      console.log(`⚠️ No bills found for phone: ${phoneNumber}`);
      const allBills = await db.collection('bills').find({}).limit(5).toArray();
      console.log(`📊 Sample bills in database:`, allBills.map(b => ({ phone: b.customerPhone, billNumber: b.billNumber })));
    }

    // Get all medicine names purchased by customer
    const purchasedMedicines = new Map();
    bills.forEach(bill => {
      if (bill.medicines && Array.isArray(bill.medicines)) {
        bill.medicines.forEach((med) => {
          if (!purchasedMedicines.has(med.name)) {
            purchasedMedicines.set(med.name, {
              name: med.name,
              quantity: med.quantity || 0,
              price: med.price || 0,
              purchaseDate: bill.createdAt,
              billNumber: bill.billNumber
            });
          }
        });
      }
    });

    // Fetch all medicines from inventory
    const allMedicines = await db.collection('medicines').find({}).toArray();

    // Create reminders for purchased medicines
    const today = new Date();
    const reminders = allMedicines
      .filter((med) => purchasedMedicines.has(med.name))
      .map((med) => {
        const expDate = new Date(med.expiryDate);
        const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
        const purchase = purchasedMedicines.get(med.name);

        return {
          id: med._id?.toString() || med.name,
          medicine: med.name,
          manufacturer: med.manufacturer || 'Unknown',
          quantity: purchase.quantity,
          purchaseDate: purchase.purchaseDate,
          expiryDate: med.expiryDate,
          daysLeft: daysUntilExpiry,
          status: daysUntilExpiry <= 0 ? 'EXPIRED' : daysUntilExpiry <= 7 ? 'EXPIRING' : 'ACTIVE',
          enabled: daysUntilExpiry > 0,
          frequency: 'As needed',
          time: '08:00 AM'
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);

    console.log(`✅ Created ${reminders.length} reminders for customer`);

    res.json({
      success: true,
      phoneNumber,
      reminders,
      totalReminders: reminders.length,
      activeReminders: reminders.filter((r) => r.status === 'ACTIVE').length,
      expiringReminders: reminders.filter((r) => r.status === 'EXPIRING').length,
      message: `Found ${reminders.length} medicine reminders based on your purchases`
    });

  } catch (error) {
    console.error('Error fetching reminders:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reminders',
      message: error.message
    });
  }
});

// Debug endpoint - check all bills and medicines in database
router.get('/debug/all-data', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    if (!db) {
      return res.json({ success: false, message: 'Database not connected' });
    }

    const allBills = await db.collection('bills').find({}).toArray();
    const allMedicines = await db.collection('medicines').find({}).toArray();

    res.json({
      success: true,
      billsCount: allBills.length,
      medicinesCount: allMedicines.length,
      bills: allBills.map(b => ({
        billNumber: b.billNumber,
        customerPhone: b.customerPhone,
        medicines: b.medicines ? b.medicines.map(m => ({ name: m.name, quantity: m.quantity })) : [],
        createdAt: b.createdAt
      })),
      medicines: allMedicines.map(m => ({
        name: m.name,
        dosage: m.dosage || m.dose,
        expiryDate: m.expiryDate,
        manufacturer: m.manufacturer,
        stock: m.stock || m.stockQuantity
      }))
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: 'Debug failed', message: error.message });
  }
});

export default router;
