import express from 'express';
import { ObjectId } from 'mongodb';
import emailService from '../services/emailService.js';

const router = express.Router();

/**
 * GET /api/emails/stats
 * Get email statistics for a pharmacy
 */
router.get('/stats', async (req, res) => {
  try {
    const { pharmacyId } = req.query;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    let filter = {};
    if (pharmacyId && ObjectId.isValid(pharmacyId)) {
      filter.pharmacyId = new ObjectId(pharmacyId);
    }

    const stats = await emailService.getEmailStats(db, filter.pharmacyId);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error getting email stats:', error);
    res.status(500).json({
      error: 'Failed to fetch email statistics',
      message: error.message
    });
  }
});

/**
 * GET /api/emails/history/:phone
 * Get email history for a customer
 */
router.get('/history/:phone', async (req, res) => {
  try {
    const { phone } = req.params;
    const { limit = 10 } = req.query;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    const history = await emailService.getCustomerEmailHistory(db, phone, parseInt(limit));

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Error getting email history:', error);
    res.status(500).json({
      error: 'Failed to fetch email history',
      message: error.message
    });
  }
});

/**
 * GET /api/emails/:emailIdOrBillId
 * Get email record by email ID or bill ID
 */
router.get('/:emailIdOrBillId', async (req, res) => {
  try {
    const { emailIdOrBillId } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    if (!ObjectId.isValid(emailIdOrBillId)) {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Please provide a valid email ID or bill ID'
      });
    }

    const objId = new ObjectId(emailIdOrBillId);

    // Try to find by email ID first
    let email = await db.collection('emails').findOne({
      _id: objId
    });

    // If not found, try to find by bill ID
    if (!email) {
      email = await db.collection('emails').findOne({
        billId: objId
      });
    }

    if (!email) {
      return res.status(404).json({
        error: 'Email not found',
        message: 'No email record found for this ID'
      });
    }

    res.json({
      success: true,
      data: email
    });
  } catch (error) {
    console.error('Error getting email:', error);
    res.status(500).json({
      error: 'Failed to fetch email',
      message: error.message
    });
  }
});

/**
 * GET /api/emails/pharmacy/:pharmacyId
 * Get all emails for a pharmacy
 */
router.get('/pharmacy/:pharmacyId', async (req, res) => {
  try {
    const { pharmacyId } = req.params;
    const { page = 1, limit = 20, status, deliveryStatus } = req.query;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    if (!ObjectId.isValid(pharmacyId)) {
      return res.status(400).json({
        error: 'Invalid pharmacy ID',
        message: 'Please provide a valid pharmacy ID'
      });
    }

    // Build filter
    const filter = { pharmacyId: new ObjectId(pharmacyId) };
    if (status) filter.status = status;
    if (deliveryStatus) filter.deliveryStatus = deliveryStatus;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get emails with pagination
    const emails = await db
      .collection('emails')
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .toArray();

    // Get total count
    const total = await db.collection('emails').countDocuments(filter);

    res.json({
      success: true,
      data: {
        emails,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error getting pharmacy emails:', error);
    res.status(500).json({
      error: 'Failed to fetch pharmacy emails',
      message: error.message
    });
  }
});

/**
 * POST /api/emails/store
 * Manually store an email record
 */
router.post('/store', async (req, res) => {
  try {
    const {
      billId,
      billNumber,
      recipientEmail,
      recipientPhone,
      recipientName,
      subject,
      htmlContent,
      textContent,
      pharmacyId,
      pharmacyName,
      status = 'stored',
      deliveryStatus = 'pending',
      metadata = {}
    } = req.body;

    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    // Validate required fields
    if (!billNumber || !recipientEmail || !subject) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'billNumber, recipientEmail, and subject are required'
      });
    }

    const emailData = {
      billId: billId ? new ObjectId(billId) : null,
      billNumber,
      recipientEmail,
      recipientPhone,
      recipientName,
      subject,
      htmlContent,
      textContent,
      pharmacyId: pharmacyId ? new ObjectId(pharmacyId) : null,
      pharmacyName,
      status,
      deliveryStatus,
      metadata,
      sentAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('emails').insertOne(emailData);

    res.status(201).json({
      success: true,
      message: 'Email stored successfully',
      emailId: result.insertedId,
      data: emailData
    });
  } catch (error) {
    console.error('Error storing email:', error);
    res.status(500).json({
      error: 'Failed to store email',
      message: error.message
    });
  }
});

/**
 * PUT /api/emails/:emailId/status
 * Update email delivery status
 */
router.put('/:emailId/status', async (req, res) => {
  try {
    const { emailId } = req.params;
    const { deliveryStatus, error } = req.body;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    if (!ObjectId.isValid(emailId)) {
      return res.status(400).json({
        error: 'Invalid email ID',
        message: 'Please provide a valid email ID'
      });
    }

    if (!deliveryStatus) {
      return res.status(400).json({
        error: 'Missing required field',
        message: 'deliveryStatus is required'
      });
    }

    const updateData = {
      deliveryStatus,
      updatedAt: new Date()
    };

    if (error) {
      updateData.error = error;
    }

    const result = await db.collection('emails').updateOne(
      { _id: new ObjectId(emailId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        error: 'Email not found',
        message: 'No email record found with this ID'
      });
    }

    res.json({
      success: true,
      message: 'Email status updated successfully',
      emailId,
      deliveryStatus
    });
  } catch (error) {
    console.error('Error updating email status:', error);
    res.status(500).json({
      error: 'Failed to update email status',
      message: error.message
    });
  }
});

/**
 * DELETE /api/emails/:emailId
 * Delete an email record
 */
router.delete('/:emailId', async (req, res) => {
  try {
    const { emailId } = req.params;
    const db = req.app.locals.db;

    if (!db) {
      return res.status(503).json({
        error: 'Database not connected',
        message: 'Email service is temporarily unavailable'
      });
    }

    if (!ObjectId.isValid(emailId)) {
      return res.status(400).json({
        error: 'Invalid email ID',
        message: 'Please provide a valid email ID'
      });
    }

    const result = await db.collection('emails').deleteOne({
      _id: new ObjectId(emailId)
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        error: 'Email not found',
        message: 'No email record found with this ID'
      });
    }

    res.json({
      success: true,
      message: 'Email deleted successfully',
      emailId
    });
  } catch (error) {
    console.error('Error deleting email:', error);
    res.status(500).json({
      error: 'Failed to delete email',
      message: error.message
    });
  }
});

/**
 * GET /api/emails/service/status
 * Get email service status
 */
router.get('/service/status', (req, res) => {
  const status = emailService.getServiceStatus();
  res.json({
    success: true,
    data: status
  });
});

export default router;
