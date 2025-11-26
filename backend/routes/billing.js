import express from 'express';
import { body, validationResult } from 'express-validator';
import { ObjectId } from 'mongodb';
import whatsappCloudService from '../services/whatsappCloudService.js';
import twilioWhatsAppService from '../services/twilioWhatsAppService.js';
import unifiedNotificationService from '../services/unifiedNotificationService.js';
import emailService from '../services/emailService.js';
import fileStorageService from '../services/fileStorageService.js';
import patientReminderService from '../services/patientReminderService.js';

const router = express.Router();

// Validation middleware for billing
const validateBilling = [
  body('customerPhone').notEmpty().withMessage('Customer phone number is required'),
  body('customerPhone').matches(/^\+?[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
  body('medicines').isArray({ min: 1 }).withMessage('At least one medicine is required'),
  body('medicines.*.medicineId').isMongoId().withMessage('Valid medicine ID is required'),
  body('medicines.*.quantity').isInt({ min: 1 }).withMessage('Valid quantity is required'),
  body('pharmacyId').isMongoId().withMessage('Valid pharmacy ID is required')
];

// Generate unique bill number
function generateBillNumber() {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `BILL-${timestamp.slice(-6)}-${random}`;
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
}

// Enhanced SMS receipt function using unified notification service
async function sendSMSReceipt(phoneNumber, billData, notificationType = 'receipt') {
  try {
    // SMS DEMO MODE - simulate SMS send
    console.log(`📱 [DEMO MODE] SMS message would be sent to ${phoneNumber}`);
    console.log(`📝 SMS Type: ${notificationType}`);
    
    return {
      success: true,
      status: 'sent',
      service: 'SMS - DEMO MODE',
      demoMode: true,
      note: 'Running in DEMO mode - SMS not actually sent'
    };
  } catch (error) {
    console.error(`Failed to send SMS to ${phoneNumber}:`, error);
    return {
      success: false,
      error: error.message,
      status: 'failed'
    };
  }
}

// Enhanced WhatsApp receipt function - uses Twilio if configured, else Meta Cloud API
async function sendWhatsAppReceipt(phoneNumber, billData, notificationType = 'receipt') {
  try {
    let result;
    
    // Check if Twilio is configured - use it if available
    const twilioStatus = twilioWhatsAppService.getServiceStatus();
    const whatsappService = twilioStatus.configured ? twilioWhatsAppService : whatsappCloudService;
    
    // Use appropriate WhatsApp service
    switch (notificationType) {
      case 'receipt':
        result = await whatsappService.sendReceipt(phoneNumber, billData);
        break;
      case 'pickup':
        result = await whatsappService.sendPickupReminder(phoneNumber, billData);
        break;
      case 'delivery':
        result = await whatsappService.sendDeliveryConfirmation(phoneNumber, billData);
        break;
      case 'payment':
        result = await whatsappService.sendPaymentReminder(phoneNumber, billData);
        break;
      case 'refill':
        if (whatsappService.sendRefillReminder) {
          result = await whatsappService.sendRefillReminder(phoneNumber, billData);
        } else {
          result = await whatsappService.sendCustomMessage(phoneNumber, `💊 Time to refill your medicines from ${billData.pharmacyName}`);
        }
        break;
      case 'custom':
        result = await whatsappService.sendCustomMessage(phoneNumber, billData.message);
        break;
      case 'bulk':
        result = await whatsappService.sendCustomMessage(phoneNumber, billData.message);
        break;
      default:
        result = await whatsappService.sendReceipt(phoneNumber, billData);
    }

    return result;
  } catch (error) {
    console.error(`Failed to send WhatsApp to ${phoneNumber}:`, error);
    return {
      success: false,
      error: error.message,
      status: 'failed'
    };
  }
}

// Webhook endpoint for WhatsApp Cloud API delivery status updates
router.post('/whatsapp-status', async (req, res) => {
  try {
    const { entry } = req.body;
    
    if (!entry || !entry[0] || !entry[0].changes) {
      return res.status(400).send('Invalid webhook data');
    }

    const change = entry[0].changes[0];
    const value = change.value;

    if (value.messages) {
      // Handle incoming messages
      for (const message of value.messages) {
        console.log(`📱 WhatsApp Message Received - ID: ${message.id}, From: ${message.from}`);
      }
    }

    if (value.statuses) {
      // Handle delivery status updates
      for (const status of value.statuses) {
        console.log(`📱 WhatsApp Status Update - ID: ${status.id}, Status: ${status.status}`);
        
        const db = req.app.locals.db;
        
        const updateData = {
          whatsappStatus: status.status,
          whatsappUpdatedAt: new Date()
        };
        
        if (status.status === 'delivered' || status.status === 'read') {
          updateData.whatsappStatus = 'delivered';
        } else if (status.status === 'failed') {
          updateData.whatsappStatus = 'failed';
          updateData.whatsappError = 'Delivery failed';
        }
        
        await db.collection('bills').updateOne(
          { whatsappMessageId: status.id },
          { $set: updateData }
        );
      }
    }
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('WhatsApp Cloud API webhook error:', error);
    res.status(500).send('Error');
  }
});

// Unified customers endpoint
// GET /api/billing/customers?view=recent|all&phone=...&page=1&limit=20
router.get('/customers', async (req, res) => {
  try {
    const { view = 'recent', phone = '', page = '1', limit = '20' } = req.query;
    const db = req.app.locals.db;

    if (!db) {
      return res.json({ success: true, view, data: [], count: 0, total: 0, page: Number(page), hasMore: false, message: 'Database not connected' });
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
    const skip = (pageNum - 1) * limitNum;
    const isSimulator = db && db.getStats; // simulator exposes getStats

    if (view === 'recent') {
      // One row per customer: latest transaction, sorted newest first
      if (isSimulator) {
        // Simulator: compute in-memory without aggregate
        const allBills = await db.collection('bills').find({}).sort({ createdAt: -1 }).toArray();
        const seen = new Set();
        const uniqueLatest = [];
        for (const bill of allBills) {
          const key = bill.customerPhone || 'N/A';
          if (seen.has(key)) continue;
          seen.add(key);
          uniqueLatest.push(bill);
        }
        const total = uniqueLatest.length;
        const data = uniqueLatest.slice(skip, skip + limitNum);
        const customers = data.map((bill, index) => ({
          id: skip + index + 1,
          billId: bill._id,
          name: bill.customerName || 'Walk-in Customer',
          phone: bill.customerPhone || 'N/A',
          amount: bill.totalAmount || 0,
          date: bill.createdAt ? new Date(bill.createdAt).toLocaleDateString('en-IN') : 'N/A',
          time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
          billNumber: bill.billNumber || 'N/A'
        }));
        return res.json({ success: true, view: 'recent', data: customers, count: customers.length, total, page: pageNum, hasMore: skip + customers.length < total });
      } else {
        const pipeline = [
          { $sort: { createdAt: -1 } },
          { $group: { _id: '$customerPhone', bill: { $first: '$$ROOT' } } },
          { $replaceRoot: { newRoot: '$bill' } },
          { $sort: { createdAt: -1 } },
          { $facet: {
              data: [ { $skip: skip }, { $limit: limitNum } ],
              total: [ { $count: 'count' } ]
          } }
        ];

        const result = await db.collection('bills').aggregate(pipeline).toArray();
        const facet = result[0] || { data: [], total: [] };
        const data = facet.data || [];
        const total = facet.total?.[0]?.count || 0;
        const customers = data.map((bill, index) => ({
          id: skip + index + 1,
          billId: bill._id,
          name: bill.customerName || 'Walk-in Customer',
          phone: bill.customerPhone || 'N/A',
          amount: bill.totalAmount || 0,
          date: bill.createdAt ? new Date(bill.createdAt).toLocaleDateString('en-IN') : 'N/A',
          time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
          billNumber: bill.billNumber || 'N/A'
        }));
        return res.json({ success: true, view: 'recent', data: customers, count: customers.length, total, page: pageNum, hasMore: skip + customers.length < total });
      }
    }

    // view === 'all' may optionally filter by phone. If missing, return recent transactions (all customers)
    const rawPhone = (String(phone) || '').trim();
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    if (!rawPhone || cleanPhone.length < 7) {
      // No phone: return paginated bills sorted by createdAt desc
      const cursorAll = db.collection('bills')
        .find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum);
      const rowsAll = await cursorAll.toArray();
      let totalAll;
      if (isSimulator) {
        const allDocs = await db.collection('bills').find({}).toArray();
        totalAll = allDocs.length;
      } else {
        totalAll = await db.collection('bills').countDocuments({});
      }
      const transactionsAll = rowsAll.map((bill, index) => ({
        id: skip + index + 1,
        billId: bill._id,
        billNumber: bill.billNumber,
        customer: bill.customerPhone,
        amount: bill.totalAmount || 0,
        date: bill.createdAt ? new Date(bill.createdAt).toLocaleDateString('en-IN') : 'N/A',
        time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
        status: bill.status || 'completed'
      }));
      return res.json({ success: true, view: 'all', phone: null, data: transactionsAll, count: transactionsAll.length, total: totalAll, page: pageNum, hasMore: skip + transactionsAll.length < totalAll });
    }

    // Build canonical phone candidates
    const candidatesSet = new Set([rawPhone]);
    if (cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      candidatesSet.add(last10);
      candidatesSet.add(`+91${last10}`);
      candidatesSet.add(`91${last10}`);
      candidatesSet.add(`0${last10}`);
    }
    const candidates = Array.from(candidatesSet);

    // First, exact match across candidates
    let cursor = db.collection('bills')
      .find({ customerPhone: { $in: candidates } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    const rows = await cursor.toArray();
    let total;
    if (isSimulator) {
      const allMatching = await db.collection('bills').find({ customerPhone: { $in: candidates } }).toArray();
      total = allMatching.length;
    } else {
      total = await db.collection('bills').countDocuments({ customerPhone: { $in: candidates } });
    }

    // Aggregation fallback by last 10 digits (exact match, no regex)
    if (!isSimulator && rows.length === 0 && cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      const pipeline = [
        { $addFields: { __clean: { $regexReplace: { input: { $ifNull: ['$customerPhone', ''] }, regex: /[^0-9]/g, replacement: '' } } } },
        { $addFields: { __len: { $strLenCP: '$__clean' } } },
        { $addFields: { __last10: { $cond: [ { $gte: ['$__len', 10] }, { $substr: ['$__clean', { $subtract: ['$__len', 10] }, 10] }, '$__clean' ] } } },
        { $match: { __last10: last10 } },
        { $sort: { createdAt: -1 } },
        { $facet: {
            data: [ { $skip: skip }, { $limit: limitNum } ],
            total: [ { $count: 'count' } ]
        } }
      ];
      const result = await db.collection('bills').aggregate(pipeline).toArray();
      const facet = result[0] || { data: [], total: [] };
      const data = facet.data || [];
      total = facet.total?.[0]?.count || 0;
      rows.splice(0, rows.length, ...data);
    }

    const transactions = rows.map((bill, index) => ({
      id: skip + index + 1,
      billId: bill._id,
      billNumber: bill.billNumber,
      customer: bill.customerPhone,
      amount: bill.totalAmount || 0,
      date: bill.createdAt ? new Date(bill.createdAt).toLocaleDateString('en-IN') : 'N/A',
      time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
      status: bill.status || 'completed'
    }));

    return res.json({ success: true, view: 'all', phone: rawPhone, data: transactions, count: transactions.length, total, page: pageNum, hasMore: skip + transactions.length < total });
  } catch (error) {
    console.error('Error fetching customers view:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch customers', message: error.message });
  }
});

// Create new bill with enhanced SMS notification
router.post('/', validateBilling, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { 
      customerPhone, 
      customerName, 
      medicines, 
      pharmacyId, 
      paymentMethod = 'cash',
      notes = '',
      sendSMS = true,
      sendWhatsApp = true
    } = req.body;

    const db = req.app.locals.db;

    const pharmacy = await db.collection('pharmacies').findOne({ 
      _id: new ObjectId(pharmacyId) 
    });

    if (!pharmacy) {
      return res.status(404).json({ 
        error: 'Pharmacy not found',
        message: 'Invalid pharmacy ID' 
      });
    }

    let subtotal = 0;
    const processedMedicines = [];
    const billNumber = generateBillNumber();

    for (const item of medicines) {
      const medicine = await db.collection('medicines').findOne({ 
        _id: new ObjectId(item.medicineId) 
      });

      if (!medicine) {
        return res.status(404).json({ 
          error: 'Medicine not found',
          message: `Medicine with ID ${item.medicineId} not found` 
        });
      }

      if (medicine.stock < item.quantity) {
        return res.status(400).json({ 
          error: 'Insufficient stock',
          message: `Only ${medicine.stock} units available for ${medicine.name}` 
        });
      }

      const itemTotal = medicine.price * item.quantity;
      subtotal += itemTotal;

      processedMedicines.push({
        medicineId: medicine._id,
        name: medicine.name,
        genericName: medicine.genericName,
        quantity: item.quantity,
        unit: medicine.dosage || 'units',
        price: medicine.price,
        total: itemTotal,
        expiryDate: medicine.expiryDate
      });

      await db.collection('medicines').updateOne(
        { _id: medicine._id },
        { $inc: { stock: -item.quantity } }
      );
    }

    const gst = subtotal * 0.18;
    const totalAmount = subtotal + gst;

    const cleanDigits = (customerPhone || '').replace(/[^0-9]/g, '');
    const last10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;

    const billData = {
      billNumber,
      customerPhone,
      customerPhoneClean: last10,
      customerName: customerName || 'Walk-in Customer',
      pharmacyId: new ObjectId(pharmacyId),
      pharmacyName: pharmacy.name,
      medicines: processedMedicines,
      subtotal,
      gst,
      totalAmount,
      paymentMethod,
      notes,
      status: 'completed',
      smsStatus: 'pending',
      smsSent: false,
      smsMessageId: null,
      smsError: null,
      smsSentAt: null,
      smsUpdatedAt: null,
      whatsappStatus: 'pending',
      whatsappSent: false,
      whatsappMessageId: null,
      whatsappError: null,
      whatsappSentAt: null,
      whatsappUpdatedAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('bills').insertOne(billData);
    const savedBill = await db.collection('bills').findOne({ _id: result.insertedId });

    let smsResult = { success: false, error: 'SMS disabled' };
    let whatsappResult = { success: false, error: 'WhatsApp disabled' };
    
    if (sendSMS) {
      smsResult = await sendSMSReceipt(customerPhone, billData, 'receipt');
      
      await db.collection('bills').updateOne(
        { _id: result.insertedId },
        { 
          $set: { 
            smsStatus: smsResult.status,
            smsSent: smsResult.success,
            smsMessageId: smsResult.success ? smsResult.messageId : null,
            smsError: smsResult.success ? null : smsResult.error,
            smsSentAt: smsResult.success ? new Date() : null,
            smsUpdatedAt: new Date()
          } 
        }
      );
    }

    if (sendWhatsApp) {
      whatsappResult = await sendWhatsAppReceipt(customerPhone, billData, 'receipt');
      
      await db.collection('bills').updateOne(
        { _id: result.insertedId },
        { 
          $set: { 
            whatsappStatus: whatsappResult.status,
            whatsappSent: whatsappResult.success,
            whatsappMessageId: whatsappResult.success ? whatsappResult.messageId : null,
            whatsappError: whatsappResult.success ? null : whatsappResult.error,
            whatsappSentAt: whatsappResult.success ? new Date() : null,
            whatsappUpdatedAt: new Date()
          } 
        }
      );
    }

    const transaction = {
      billId: result.insertedId,
      billNumber,
      customerPhone,
      customerName: customerName || 'Walk-in Customer',
      pharmacyId: new ObjectId(pharmacyId),
      amount: totalAmount,
      paymentMethod,
      status: 'completed',
      smsStatus: smsResult.status,
      whatsappStatus: whatsappResult.status,
      createdAt: new Date()
    };

    await db.collection('transactions').insertOne(transaction);

    if (smsResult.success) {
      setTimeout(async () => {
        try {
          const pickupSMS = await sendSMSReceipt(customerPhone, billData, 'pickup');
          if (pickupSMS.success) {
            await db.collection('bills').updateOne(
              { _id: result.insertedId },
              { 
                $set: { 
                  pickupReminderSent: true,
                  pickupReminderSentAt: new Date()
                } 
              }
            );
          }
        } catch (error) {
          console.error('Failed to send pickup reminder:', error);
        }
      }, 30 * 60 * 1000);
    }

    if (whatsappResult.success) {
      setTimeout(async () => {
        try {
          const pickupWhatsApp = await sendWhatsAppReceipt(customerPhone, billData, 'pickup');
          if (pickupWhatsApp.success) {
            await db.collection('bills').updateOne(
              { _id: result.insertedId },
              { 
                $set: { 
                  whatsappPickupReminderSent: true,
                  whatsappPickupReminderSentAt: new Date()
                } 
              }
            );
          }
        } catch (error) {
          console.error('Failed to send WhatsApp pickup reminder:', error);
        }
      }, 30 * 60 * 1000);
    }

    res.status(201).json({
      message: 'Bill created successfully with SMS & WhatsApp notifications! 📱💬',
      bill: {
        ...savedBill,
        smsStatus: smsResult.status,
        smsSent: smsResult.success,
        whatsappStatus: whatsappResult.status,
        whatsappSent: whatsappResult.success
      },
      sms: {
        ...smsResult,
        cost: smsResult.cost || 'Trial credits used',
        service: smsResult.service || 'Twilio (Professional SMS with delivery tracking)'
      },
      whatsapp: {
        ...whatsappResult,
        cost: whatsappResult.cost || 'Free (WhatsApp Cloud API)',
        service: whatsappResult.service || 'WhatsApp Cloud API (Meta) - 1000 free messages/month',
        remainingMessages: whatsappResult.remainingMessages || 'N/A'
      }
    });

  } catch (error) {
    console.error('Create bill error:', error);
    res.status(500).json({ 
      error: 'Failed to create bill',
      message: 'Internal server error' 
    });
  }
});

// Get all bills for a pharmacy
router.get('/pharmacy/:pharmacyId', async (req, res) => {
  try {
    const { pharmacyId } = req.params;
    const { page = 1, limit = 20, status, startDate, endDate } = req.query;

    if (!ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({ 
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    const db = req.app.locals.db;
    
    // Build filter
    const filter = { pharmacyId: new ObjectId(pharmacyId) };
    
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get bills with pagination
    const bills = await db.collection('bills')
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    // Get total count
    const total = await db.collection('bills').countDocuments(filter);

    res.json({
      bills,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get bills error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch bills',
      message: 'Internal server error' 
    });
  }
});

// Get today's sales (or recent sales if no bills today)
router.get('/today-sales', async (req, res) => {
  try {
    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Get ALL bills and filter in memory (works better with simulator)
    let allBills = await db.collection('bills')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    console.log(`📊 Total bills in database: ${allBills.length}`);

    // Filter bills from today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let bills = allBills.filter(bill => {
      const billDate = new Date(bill.createdAt);
      return billDate >= today && billDate < tomorrow;
    });

    console.log(`📊 Bills from today: ${bills.length}`);

    // If no bills today, get recent bills (last 7 days)
    if (bills.length === 0) {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      bills = allBills.filter(bill => {
        const billDate = new Date(bill.createdAt);
        return billDate >= sevenDaysAgo;
      });
      
      console.log(`📊 Bills from last 7 days: ${bills.length}`);
    }

    // Calculate total sales
    const totalSales = bills.reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);

    console.log(`📊 Found ${bills.length} bills, Total Sales: ₹${totalSales}`);

    res.json({
      success: true,
      bills: bills,
      totalSales: totalSales,
      count: bills.length,
      date: today.toISOString().split('T')[0],
      message: `${bills.length} transactions today`
    });
  } catch (error) {
    console.error('Error fetching today sales:', error);
    res.status(500).json({
      error: 'Failed to fetch today sales',
      message: error.message
    });
  }
});

// Get recent customers
router.get('/recent-customers', async (req, res) => {
  try {
    console.log('👥 Fetching recent customers...');
    
    const db = req.app.locals.db;
    if (!db) {
      console.log('⚠️  Database not connected');
      return res.json({
        success: true,
        customers: [],
        count: 0,
        message: 'Database not connected'
      });
    }

    // Get recent bills (last 10)
    const bills = await db.collection('bills')
      .find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray();

    console.log(`✅ Found ${bills.length} recent bills`);

    // Extract customer information
    const customers = bills.map((bill, index) => ({
      id: index + 1,
      name: bill.customerName || 'Walk-in Customer',
      phone: bill.customerPhone || 'N/A',
      amount: bill.totalAmount || 0,
      date: bill.createdAt ? new Date(bill.createdAt).toLocaleDateString('en-IN') : 'N/A',
      time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
      billNumber: bill.billNumber || 'N/A'
    }));

    console.log(`📋 Converted to ${customers.length} customer records`);

    res.json({
      success: true,
      customers: customers,
      count: customers.length,
      message: `${customers.length} recent customers`
    });
  } catch (error) {
    console.error('Error fetching recent customers:', error);
    res.status(500).json({
      error: 'Failed to fetch recent customers',
      message: error.message
    });
  }
});

// Get bill by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = req.app.locals.db;
    const isSimulator = db && db.getStats;

    let bill = null;
    if (ObjectId.isValid(id)) {
      bill = await db.collection('bills').findOne({ _id: new ObjectId(id) });
    }
    // Fallback for simulator/string IDs or if not found by ObjectId
    if (!bill) {
      bill = await db.collection('bills').findOne({ _id: id });
    }
    
    if (!bill) {
      return res.status(404).json({ 
        error: 'Bill not found',
        message: 'Bill with this ID does not exist' 
      });
    }

    res.json({ bill });

  } catch (error) {
    console.error('Get bill error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch bill',
      message: 'Internal server error' 
    });
  }
});

// Resend SMS receipt
router.post('/:id/resend-sms', async (req, res) => {
  try {
    const { id } = req.params;
    const db = req.app.locals.db;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: 'Invalid bill ID',
        message: 'Please provide a valid bill ID' 
      });
    }

    const bill = await db.collection('bills').findOne({ _id: new ObjectId(id) });
    
    if (!bill) {
      return res.status(404).json({ 
        error: 'Bill not found',
        message: 'Bill with this ID does not exist' 
      });
    }

    // Resend SMS
    const smsResult = await sendSMSReceipt(bill.customerPhone, bill, 'receipt');

    // Update SMS status
    await db.collection('bills').updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          smsStatus: smsResult.status,
          smsSent: smsResult.success,
          smsMessageId: smsResult.success ? smsResult.messageId : null,
          smsError: smsResult.success ? null : smsResult.error,
          smsSentAt: smsResult.success ? new Date() : null,
          smsUpdatedAt: new Date()
        } 
      }
    );

    res.json({
      message: 'SMS receipt resent',
      sms: smsResult
    });

  } catch (error) {
    console.error('Resend SMS error:', error);
    res.status(500).json({ 
      error: 'Failed to resend SMS',
      message: 'Internal server error' 
    });
  }
});

// Get billing statistics for a pharmacy
router.get('/pharmacy/:pharmacyId/stats', async (req, res) => {
  try {
    const { pharmacyId } = req.params;
    const { period = '30' } = req.query; // days

    if (!ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({ 
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID' 
      });
    }

    const db = req.app.locals.db;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const filter = { 
      pharmacyId: new ObjectId(pharmacyId),
      createdAt: { $gte: startDate }
    };

    // Get total sales
    const totalSales = await db.collection('bills')
      .aggregate([
        { $match: filter },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]).toArray();

    // Get total bills
    const totalBills = await db.collection('bills').countDocuments(filter);

    // Get average bill value
    const avgBillValue = totalBills > 0 ? (totalSales[0]?.total || 0) / totalBills : 0;

    // Get top selling medicines
    const topMedicines = await db.collection('bills')
      .aggregate([
        { $match: filter },
        { $unwind: '$medicines' },
        { $group: { 
          _id: '$medicines.name', 
          totalQuantity: { $sum: '$medicines.quantity' },
          totalRevenue: { $sum: '$medicines.total' }
        }},
        { $sort: { totalQuantity: -1 } },
        { $limit: 5 }
      ]).toArray();

    res.json({
      period: `${period} days`,
      totalSales: totalSales[0]?.total || 0,
      totalBills,
      averageBillValue: Math.round(avgBillValue * 100) / 100,
      topMedicines
    });

  } catch (error) {
    console.error('Get billing stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch billing statistics',
      message: 'Internal server error' 
    });
  }
});

// Send custom notification to customer
router.post('/send-notification', async (req, res) => {
  try {
    const { customerPhone, message, notificationType, pharmacyId } = req.body;
    
    if (!customerPhone || !message) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Customer phone and message are required'
      });
    }

    const db = req.app.locals.db;
    
    if (pharmacyId && !ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID'
      });
    }

    const smsResult = await twilioSMSService.sendCustomMessage(customerPhone, message);

    const notificationLog = {
      customerPhone,
      message,
      notificationType: notificationType || 'custom',
      pharmacyId: pharmacyId ? new ObjectId(pharmacyId) : null,
      smsStatus: smsResult.status,
      smsMessageId: smsResult.success ? smsResult.messageId : null,
      smsError: smsResult.success ? null : smsResult.error,
      createdAt: new Date()
    };

    await db.collection('notifications').insertOne(notificationLog);

    res.json({
      message: 'Custom notification sent successfully! 📱',
      sms: {
        ...smsResult,
        cost: 'Trial credits used',
        service: 'Twilio (Professional SMS with delivery tracking)'
      },
      notificationId: notificationLog._id
    });

  } catch (error) {
    console.error('Send custom notification error:', error);
    res.status(500).json({
      error: 'Failed to send notification',
      message: 'Internal server error'
    });
  }
});

// Send WhatsApp notification to customer (Free WhatsApi.dev)
router.post('/send-whatsapp-notification', async (req, res) => {
  try {
    const { customerPhone, message, notificationType, pharmacyId } = req.body;
    
    if (!customerPhone || !message) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Customer phone and message are required'
      });
    }

    const db = req.app.locals.db;
    
    if (pharmacyId && !ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID'
      });
    }

    const whatsappResult = await whatsappCloudService.sendCustomMessage(customerPhone, message);

    const notificationLog = {
      customerPhone,
      message,
      notificationType: notificationType || 'whatsapp_custom',
      pharmacyId: pharmacyId ? new ObjectId(pharmacyId) : null,
      whatsappStatus: whatsappResult.status,
      whatsappMessageId: whatsappResult.success ? whatsappResult.messageId : null,
      whatsappError: whatsappResult.success ? null : whatsappResult.error,
      createdAt: new Date()
    };

    await db.collection('notifications').insertOne(notificationLog);

    res.json({
      message: 'WhatsApp notification sent successfully! 💬',
      whatsapp: {
        ...whatsappResult,
        cost: 'Free (WhatsApp Cloud API)',
        service: 'WhatsApp Cloud API (Meta) - 1000 free messages/month',
        remainingMessages: whatsappResult.remainingMessages || 'N/A'
      },
      notificationId: notificationLog._id
    });

  } catch (error) {
    console.error('Send WhatsApp notification error:', error);
    res.status(500).json({
      error: 'Failed to send WhatsApp notification',
      message: 'Internal server error'
    });
  }
});

// Send bulk notifications to multiple customers
router.post('/send-bulk-notifications', async (req, res) => {
  try {
    const { customerPhones, message, notificationType, pharmacyId } = req.body;
    
    if (!customerPhones || !Array.isArray(customerPhones) || customerPhones.length === 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Customer phone numbers array is required'
      });
    }

    if (customerPhones.length > 100) {
      return res.status(400).json({
        error: 'Too many recipients',
        message: 'Maximum 100 recipients allowed per bulk send'
      });
    }

    const db = req.app.locals.db;
    
    const smsResult = await twilioSMSService.sendBulkSMS(customerPhones, message);

    for (const phone of customerPhones) {
      const notificationLog = {
        customerPhone: phone,
        message,
        notificationType: notificationType || 'bulk',
        pharmacyId: pharmacyId ? new ObjectId(pharmacyId) : null,
        smsStatus: 'sent',
        smsMessageId: null,
        smsError: null,
        createdAt: new Date()
      };

      await db.collection('notifications').insertOne(notificationLog);
    }

    res.json({
      message: `Bulk notification completed: ${smsResult.successful} successful, ${smsResult.failed} failed 📱`,
      total: smsResult.total,
      successful: smsResult.successful,
      failed: smsResult.failed,
      results: smsResult.results,
      failedNumbers: smsResult.failedNumbers,
      totalCost: 'Trial credits used',
      service: 'Twilio (Professional SMS with delivery tracking)'
    });

  } catch (error) {
    console.error('Send bulk notifications error:', error);
    res.status(500).json({
      error: 'Failed to send bulk notifications',
      message: 'Internal server error'
    });
  }
});

// Get SMS analytics and delivery statistics
router.get('/sms-analytics/:pharmacyId', async (req, res) => {
  try {
    const { pharmacyId } = req.params;
    const { period = '30' } = req.query; // days

    if (!ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID'
      });
    }

    const db = req.app.locals.db;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const filter = {
      pharmacyId: new ObjectId(pharmacyId),
      createdAt: { $gte: startDate }
    };

    // Get SMS delivery statistics
    const smsStats = await db.collection('bills').aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$smsStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]).toArray();

    // Get daily SMS volume
    const dailyVolume = await db.collection('bills').aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          smsCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { _id: 1 } }
    ]).toArray();

    // Get failed SMS details
    const failedSMS = await db.collection('bills')
      .find({
        ...filter,
        smsStatus: { $in: ['failed', 'undelivered'] }
      })
      .project({
        billNumber: 1,
        customerPhone: 1,
        smsError: 1,
        createdAt: 1
      })
      .limit(10)
      .toArray();

    // Calculate success rate
    const totalSMS = smsStats.reduce((sum, stat) => sum + stat.count, 0);
    const successfulSMS = smsStats.find(stat => stat._id === 'delivered')?.count || 0;
    const successRate = totalSMS > 0 ? (successfulSMS / totalSMS) * 100 : 0;

    res.json({
      period: `${period} days`,
      totalSMS,
      successRate: Math.round(successRate * 100) / 100,
      deliveryStats: smsStats,
      dailyVolume,
      failedSMS,
      summary: {
        delivered: smsStats.find(stat => stat._id === 'delivered')?.count || 0,
        failed: smsStats.find(stat => stat._id === 'failed')?.count || 0,
        pending: smsStats.find(stat => stat._id === 'pending')?.count || 0,
        undelivered: smsStats.find(stat => stat._id === 'undelivered')?.count || 0
      }
    });

  } catch (error) {
    console.error('Get SMS analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch SMS analytics',
      message: 'Internal server error'
    });
  }
});

// Get notification history for a customer
router.get('/customer-notifications/:phone', async (req, res) => {
  try {
    const { phone } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const db = req.app.locals.db;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get bills with SMS notifications
    const bills = await db.collection('bills')
      .find({ customerPhone: phone })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .project({
        billNumber: 1,
        totalAmount: 1,
        smsStatus: 1,
        smsSentAt: 1,
        createdAt: 1
      })
      .toArray();

    // Get custom notifications
    const customNotifications = await db.collection('notifications')
      .find({ customerPhone: phone })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    const total = await db.collection('bills').countDocuments({ customerPhone: phone });

    res.json({
      customerPhone: phone,
      bills,
      customNotifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get customer notifications error:', error);
    res.status(500).json({
      error: 'Failed to fetch customer notifications',
      message: 'Internal server error'
    });
  }
});

// Get WhatsApp Cloud API usage statistics
router.get('/whatsapp-usage', async (req, res) => {
  try {
    const usageStats = whatsappCloudService.getUsageStats();
    
    res.json({
      success: true,
      ...usageStats
    });
  } catch (error) {
    console.error('Get WhatsApp Cloud API usage error:', error);
    res.status(500).json({
      error: 'Failed to get usage statistics',
      message: 'Internal server error'
    });
  }
});

// Check WhatsApp Cloud API service status
router.get('/whatsapp-status', async (req, res) => {
  try {
    const serviceStatus = await whatsappCloudService.checkServiceStatus();
    
    res.json({
      success: true,
      ...serviceStatus
    });
  } catch (error) {
    console.error('Check WhatsApp Cloud API status error:', error);
    res.status(500).json({
      error: 'Failed to check service status',
      message: 'Internal server error'
    });
  }
});

// Simple medicine purchase with phone number notification
router.post('/simple-purchase', async (req, res) => {
  try {
    const { 
      customerPhone, 
      customerName,
      medicines,
      pharmacyName = 'MediSync Pharmacy',
      notes = ''
    } = req.body;

    // Validate required fields
    if (!customerPhone) {
      return res.status(400).json({ 
        error: 'Customer phone number is required' 
      });
    }

    if (!medicines || !Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({ 
        error: 'At least one medicine is required' 
      });
    }

    // Validate phone format - accept 10 digits or E.164 format
    const phoneRegex = /^\+?[1-9]\d{1,14}$|^\d{10}$/;
    if (!phoneRegex.test(customerPhone.replace(/\s/g, ''))) {
      return res.status(400).json({ 
        error: 'Invalid phone number format' 
      });
    }
    
    // Format phone number to E.164 if needed
    let formattedPhone = customerPhone.replace(/\s/g, '');
    if (formattedPhone.length === 10) {
      formattedPhone = '+91' + formattedPhone;
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = '+' + formattedPhone;
    }

    // Get database connection
    const db = req.app.locals.db;

    // Calculate bill
    let subtotal = 0;
    const processedMedicines = [];

    for (const item of medicines) {
      if (!item.name || !item.price || !item.quantity) {
        return res.status(400).json({
          error: 'Each medicine must have name, price, and quantity'
        });
      }

      const itemTotal = parseFloat(item.price) * parseInt(item.quantity);
      subtotal += itemTotal;

      // Fetch medicine details from inventory to get expiry date
      let medicineDetails = {
        name: item.name,
        quantity: parseInt(item.quantity),
        price: parseFloat(item.price),
        total: itemTotal,
        expiryDate: item.expiryDate || null // Use provided expiry or fetch from inventory
      };

      // If no expiry date provided, try to fetch from inventory
      if (!medicineDetails.expiryDate && db) {
        try {
          const inventoryMedicine = await db.collection('medicines').findOne({ name: item.name });
          if (inventoryMedicine && inventoryMedicine.expiryDate) {
            medicineDetails.expiryDate = inventoryMedicine.expiryDate;
          }
        } catch (err) {
          console.warn(`⚠️  Could not fetch expiry date for ${item.name}:`, err.message);
        }
      }

      processedMedicines.push(medicineDetails);
    }

    const gst = subtotal * 0.18;
    const totalAmount = subtotal + gst;
    const billNumber = generateBillNumber();

    // Create bill data
    const billData = {
      billNumber,
      customerPhone: formattedPhone,
      customerName: customerName || 'Customer',
      pharmacyName,
      medicines: processedMedicines,
      subtotal,
      gst,
      totalAmount,
      paymentMethod: req.body.paymentType || 'cash',
      notes,
      status: 'completed',
      createdAt: new Date()
    };

    // Calculate dosage for each medicine based on quantity
    const medicineDetails = processedMedicines.map(med => {
      const dosagePattern = patientReminderService.calculateDosageSchedule(med.quantity);
      return {
        name: med.name,
        dose: dosagePattern,
        quantity: med.quantity,
        price: med.price,
        total: med.total
      };
    });

    // Create enhanced bill data with doses
    const enhancedBillData = {
      ...billData,
      medicines: medicineDetails,
      medicineCart: processedMedicines,
      paymentType: req.body.paymentType || 'cash'
    };

    // Send SMS notification with doses
    const smsResult = await sendSMSReceipt(formattedPhone, enhancedBillData, 'receipt');

    // Send WhatsApp notification with doses
    const whatsappResult = await sendWhatsAppReceipt(formattedPhone, enhancedBillData, 'receipt');

    // Store in database if available, otherwise use file storage
    let billId = null;
    let emailResult = { success: false, error: 'Email storage skipped' };
    let inventoryUpdateResult = { success: false, error: 'Inventory update skipped' };

    if (db) {
      // MongoDB is available - use database storage
      try {
        // 1. Store bill in database
        const billResult = await db.collection('bills').insertOne(billData);
        billId = billResult.insertedId;
        billData._id = billId; // Add ID to bill data for reminders
        console.log(`✅ Bill stored in MongoDB - ID: ${billId}`);

        // 1a. Create patient reminders for medicine dosage and expiry alerts
        try {
          const reminders = patientReminderService.createReminder(billData, db);
          const reminderResult = await patientReminderService.storeReminders(reminders, db);
          
          if (reminderResult.success) {
            console.log(`✅ Created ${reminderResult.count} medicine reminders`);
            
            // Start reminder scheduler for this patient
            const twilioStatus = twilioWhatsAppService.getServiceStatus();
            const whatsappService = twilioStatus.configured ? twilioWhatsAppService : whatsappCloudService;
            
            patientReminderService.startReminderScheduler(
              formattedPhone,
              db,
              whatsappService,
              null
            );
          }
        } catch (reminderError) {
          console.warn('⚠️  Warning: Could not create reminders:', reminderError.message);
        }

        // 2. Update inventory for each medicine sold
        try {
          for (const medicine of processedMedicines) {
            // Find medicine by name and update stock
            const updateResult = await db.collection('medicines').updateOne(
              { name: medicine.name },
              {
                $inc: { stockQuantity: -parseInt(medicine.quantity) },
                $set: { updatedAt: new Date() }
              }
            );

            if (updateResult.matchedCount > 0) {
              console.log(`✅ Inventory updated in MongoDB: ${medicine.name} - Quantity reduced by ${medicine.quantity}`);
            } else {
              console.warn(`⚠️  Medicine not found in MongoDB inventory: ${medicine.name}`);
            }
          }
          
          inventoryUpdateResult = {
            success: true,
            message: `Inventory updated for ${processedMedicines.length} medicines`
          };
        } catch (inventoryError) {
          console.warn('⚠️  Warning: Could not update inventory in MongoDB:', inventoryError.message);
          inventoryUpdateResult = {
            success: false,
            error: inventoryError.message
          };
        }

        // 3. Store email in database WITH inventory details
        try {
          const customerEmail = req.body.customerEmail || `customer.${formattedPhone}@medisync.local`;

          // Create email data with inventory details included
          const emailData = emailService.createEmailData(
            { ...billData, _id: billId },
            customerEmail,
            db
          );

          // Add inventory updates to email record
          emailData.inventoryUpdates = processedMedicines.map(m => ({
            name: m.name,
            quantitySold: m.quantity,
            price: m.price,
            total: m.total
          }));

          emailResult = await emailService.storeEmailInDB(db, emailData);

          if (emailResult.success) {
            console.log(`✅ Email stored in MongoDB with inventory - Email ID: ${emailResult.emailId}`);
            console.log(`✅ Inventory details included: ${processedMedicines.length} items`);
          } else {
            console.warn('⚠️  Email storage in MongoDB failed:', emailResult.error);
          }
        } catch (emailError) {
          console.warn('⚠️  Warning: Could not store email in MongoDB:', emailError.message);
          emailResult = {
            success: false,
            error: emailError.message
          };
        }

      } catch (dbError) {
        console.warn('⚠️  Warning: Could not store in MongoDB:', dbError.message);
        console.log('📁 Falling back to file storage...');
        
        // Fallback to file storage
        try {
          // Store bill in file system
          const fileResult = fileStorageService.storeBill(billData);
          if (fileResult.success) {
            billId = fileResult.billId;
            console.log(`✅ Bill stored in file system - ID: ${billId}`);
          }

          // Store email in file system WITH inventory details
          const customerEmail = req.body.customerEmail || `customer.${formattedPhone}@medisync.local`;
          const emailData = {
            billNumber: billData.billNumber,
            billId: billId,
            recipientEmail: customerEmail,
            recipientPhone: formattedPhone,
            recipientName: billData.customerName,
            subject: `🏥 Bill Receipt #${billData.billNumber} from ${billData.pharmacyName}`,
            pharmacyName: billData.pharmacyName,
            totalAmount: billData.totalAmount,
            medicines: processedMedicines
          };
          
          // Create inventory updates array
          const inventoryUpdates = processedMedicines.map(m => ({
            name: m.name,
            quantitySold: m.quantity,
            price: m.price,
            total: m.total
          }));
          
          emailResult = fileStorageService.storeEmail(emailData, inventoryUpdates);
          if (emailResult.success) {
            console.log(`✅ Email stored in file system with inventory - Email ID: ${emailResult.emailId}`);
          }

          // Update inventory in file system
          inventoryUpdateResult = fileStorageService.updateInventory(processedMedicines);
          if (inventoryUpdateResult.success) {
            console.log(`✅ Inventory updated in file system`);
          }
        } catch (fileError) {
          console.error('❌ File storage fallback also failed:', fileError.message);
        }
      }
    } else {
      // MongoDB not connected - use file storage directly
      console.warn('⚠️  MongoDB not connected - using file storage');
      
      try {
        // Store bill in file system
        const fileResult = fileStorageService.storeBill(billData);
        if (fileResult.success) {
          billId = fileResult.billId;
          console.log(`✅ Bill stored in file system - ID: ${billId}`);
        }

        // Store email in file system WITH inventory details
        const customerEmail = req.body.customerEmail || `customer.${formattedPhone}@medisync.local`;
        const emailData = {
          billNumber: billData.billNumber,
          billId: billId,
          recipientEmail: customerEmail,
          recipientPhone: formattedPhone,
          recipientName: billData.customerName,
          subject: `🏥 Bill Receipt #${billData.billNumber} from ${billData.pharmacyName}`,
          pharmacyName: billData.pharmacyName,
          totalAmount: billData.totalAmount,
          medicines: processedMedicines
        };
        
        // Create inventory updates array
        const inventoryUpdates = processedMedicines.map(m => ({
          name: m.name,
          quantitySold: m.quantity,
          price: m.price,
          total: m.total
        }));
        
        emailResult = fileStorageService.storeEmail(emailData, inventoryUpdates);
        if (emailResult.success) {
          console.log(`✅ Email stored in file system with inventory - Email ID: ${emailResult.emailId}`);
        }

        // Update inventory in file system
        inventoryUpdateResult = fileStorageService.updateInventory(processedMedicines);
        if (inventoryUpdateResult.success) {
          console.log(`✅ Inventory updated in file system`);
        }
      } catch (fileError) {
        console.error('❌ File storage failed:', fileError.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Medicine purchase bill sent successfully! 📱',
      billId,
      billNumber: billData.billNumber,
      billDetails: {
        customerName: customerName,
        customerPhone: formattedPhone,
        customerEmail: req.body.customerEmail || 'customer@medisync.local',
        pharmacyName: pharmacyName,
        medicines: medicineDetails,
        medicineCart: processedMedicines,
        billing: {
          subtotal: subtotal,
          gst: gst,
          totalAmount: totalAmount
        },
        paymentType: req.body.paymentType || 'cash',
        createdAt: new Date()
      },
      notifications: {
        sms: {
          sent: smsResult.success,
          status: smsResult.status,
          error: smsResult.error || null
        },
        whatsapp: {
          sent: whatsappResult.success,
          status: whatsappResult.status,
          error: whatsappResult.error || null
        },
        email: {
          stored: emailResult.success,
          emailId: emailResult.emailId || null,
          error: emailResult.error || null,
          message: emailResult.message || 'Email storage service'
        }
      },
      inventory: {
        updated: inventoryUpdateResult.success,
        message: inventoryUpdateResult.message || inventoryUpdateResult.error,
        error: inventoryUpdateResult.error || null
      }
    });

  } catch (error) {
    console.error('Simple purchase error:', error);
    res.status(500).json({
      error: 'Failed to process medicine purchase',
      message: error.message
    });
  }
});

// Get today's sales (or recent sales if no bills today)

// Get recent customers
export default router;
