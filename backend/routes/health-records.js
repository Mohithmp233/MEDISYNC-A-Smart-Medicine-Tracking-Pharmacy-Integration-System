import express from 'express';
import dynamicHealthRecordsService from '../services/dynamicHealthRecordsService.js';

const router = express.Router();

/**
 * POST /api/health-records/add
 * Add a new health record for a patient
 */
router.post('/add', async (req, res) => {
  try {
    const { customerPhone, type, date, doctor, medicines, details, labName, testResults } = req.body;

    if (!customerPhone || !type || !date) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'customerPhone, type, and date are required'
      });
    }

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'Database not connected'
      });
    }

    const healthRecordsCollection = db.collection('healthRecords');

    const newRecord = {
      _id: `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      customerPhone,
      type, // 'Prescription', 'Lab Report', 'Medical History', 'Allergy', 'Vaccination'
      date,
      doctor: doctor || labName || 'Unknown',
      medicines: medicines || '',
      details: details || '',
      testResults: testResults || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await healthRecordsCollection.insertOne(newRecord);

    console.log(`✅ Health record added for ${customerPhone}:`, newRecord);

    res.json({
      success: true,
      message: 'Health record added successfully',
      record: newRecord
    });
  } catch (error) {
    console.error('❌ Error adding health record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add health record',
      message: error.message
    });
  }
});

/**
 * GET /api/health-records/:customerPhone
 * Get all REAL health records for a patient (Generated from actual billing history)
 */
router.get('/:customerPhone', async (req, res) => {
  try {
    const { customerPhone } = req.params;
    const db = req.app.locals.db;

    console.log(`📋 Fetching REAL health records for: ${customerPhone}`);

    // Get REAL health records generated from patient's actual bills
    const records = await dynamicHealthRecordsService.getHealthRecords(customerPhone, db);

    res.json({
      success: true,
      customerPhone,
      records: records,
      count: records.length,
      source: 'Real Health Records Generated from Patient Bills',
      readOnly: true,
      note: 'These are REAL medical records generated from your actual pharmacy purchases. View only - not editable.'
    });
  } catch (error) {
    console.error('❌ Error fetching health records:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch health records',
      message: error.message
    });
  }
});

/**
 * GET /api/health-records/summary/:customerPhone
 * Get health records summary for a patient
 */
router.get('/summary/:customerPhone', async (req, res) => {
  try {
    const { customerPhone } = req.params;

    console.log(`📊 Fetching health records summary for: ${customerPhone}`);

    const summary = healthRecordsService.getHealthRecordsSummary(customerPhone);

    res.json({
      success: true,
      customerPhone,
      summary: summary,
      source: 'Real Health Records Database',
      readOnly: true
    });
  } catch (error) {
    console.error('❌ Error fetching health records summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch health records summary',
      message: error.message
    });
  }
});

/**
 * GET /api/health-records/by-type/:customerPhone/:type
 * Get health records by type for a patient (READ-ONLY)
 */
router.get('/by-type/:customerPhone/:type', async (req, res) => {
  try {
    const { customerPhone, type } = req.params;

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'Database not connected'
      });
    }

    const healthRecordsCollection = db.collection('healthRecords');

    // Try multiple phone formats
    const phoneFormats = [
      customerPhone,
      `+91${customerPhone}`,
      customerPhone.replace(/^\+91/, '')
    ];

    let records = [];
    for (const phone of phoneFormats) {
      const found = await healthRecordsCollection.find({ 
        customerPhone: phone,
        type: type
      });
      if (found.length > 0) {
        records = found;
        break;
      }
    }

    console.log(`📋 Found ${records.length} ${type} records for ${customerPhone}`);

    res.json({
      success: true,
      customerPhone,
      type,
      records: records.sort((a, b) => new Date(b.date) - new Date(a.date)),
      count: records.length
    });
  } catch (error) {
    console.error('❌ Error fetching health records by type:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch health records',
      message: error.message
    });
  }
});

/**
 * DELETE /api/health-records/:recordId
 * Delete a health record
 */
router.delete('/:recordId', async (req, res) => {
  try {
    const { recordId } = req.params;

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'Database not connected'
      });
    }

    const healthRecordsCollection = db.collection('healthRecords');

    const result = await healthRecordsCollection.deleteOne({ _id: recordId });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Record not found'
      });
    }

    console.log(`✅ Health record deleted: ${recordId}`);

    res.json({
      success: true,
      message: 'Health record deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting health record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete health record',
      message: error.message
    });
  }
});

/**
 * PUT /api/health-records/:recordId
 * Update a health record
 */
router.put('/:recordId', async (req, res) => {
  try {
    const { recordId } = req.params;
    const { type, date, doctor, medicines, details, testResults } = req.body;

    const db = req.app.locals.db;
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'Database not connected'
      });
    }

    const healthRecordsCollection = db.collection('healthRecords');

    const updateData = {
      ...(type && { type }),
      ...(date && { date }),
      ...(doctor && { doctor }),
      ...(medicines && { medicines }),
      ...(details && { details }),
      ...(testResults && { testResults }),
      updatedAt: new Date().toISOString()
    };

    const result = await healthRecordsCollection.updateOne(
      { _id: recordId },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Record not found'
      });
    }

    console.log(`✅ Health record updated: ${recordId}`);

    res.json({
      success: true,
      message: 'Health record updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating health record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update health record',
      message: error.message
    });
  }
});

export default router;
