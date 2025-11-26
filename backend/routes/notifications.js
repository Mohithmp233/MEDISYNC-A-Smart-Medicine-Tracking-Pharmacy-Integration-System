import express from 'express';
import unifiedNotificationService from '../services/unifiedNotificationService.js';

const router = express.Router();

// Get available notification platforms
router.get('/platforms', async (req, res) => {
  try {
    const platforms = unifiedNotificationService.getAvailablePlatforms();
    res.json({
      success: true,
      platforms,
      total: platforms.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get service status
router.get('/status', async (req, res) => {
  try {
    const status = unifiedNotificationService.getServiceStatus();
    res.json({
      success: true,
      status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send custom notification
router.post('/send', async (req, res) => {
  try {
    const { phoneNumber, message, platform = 'auto', notificationType = 'custom' } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and message are required'
      });
    }

    const result = await unifiedNotificationService.sendNotification(
      phoneNumber, 
      message, 
      platform, 
      notificationType
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send bulk notifications
router.post('/send-bulk', async (req, res) => {
  try {
    const { phoneNumbers, message, platform = 'auto', notificationType = 'bulk' } = req.body;

    if (!phoneNumbers || !Array.isArray(phoneNumbers) || !message) {
      return res.status(400).json({
        success: false,
        error: 'Phone numbers array and message are required'
      });
    }

    if (phoneNumbers.length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Maximum 100 recipients allowed per bulk send'
      });
    }

    const result = await unifiedNotificationService.sendBulkNotifications(
      phoneNumbers, 
      message, 
      platform, 
      notificationType
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Bulk notifications sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send receipt
router.post('/send-receipt', async (req, res) => {
  try {
    const { phoneNumber, billData, platform = 'auto' } = req.body;

    if (!phoneNumber || !billData) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and bill data are required'
      });
    }

    const result = await unifiedNotificationService.sendReceipt(
      phoneNumber, 
      billData, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Receipt sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send pickup reminder
router.post('/send-pickup-reminder', async (req, res) => {
  try {
    const { phoneNumber, billData, platform = 'auto' } = req.body;

    if (!phoneNumber || !billData) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and bill data are required'
      });
    }

    const result = await unifiedNotificationService.sendPickupReminder(
      phoneNumber, 
      billData, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Pickup reminder sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send delivery confirmation
router.post('/send-delivery-confirmation', async (req, res) => {
  try {
    const { phoneNumber, billData, deliveryTime, platform = 'auto' } = req.body;

    if (!phoneNumber || !billData || !deliveryTime) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, bill data, and delivery time are required'
      });
    }

    const result = await unifiedNotificationService.sendDeliveryConfirmation(
      phoneNumber, 
      billData, 
      deliveryTime, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Delivery confirmation sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send welcome message
router.post('/send-welcome', async (req, res) => {
  try {
    const { phoneNumber, customerName, platform = 'auto' } = req.body;

    if (!phoneNumber || !customerName) {
      return res.status(400).json({
        success: false,
        error: 'Phone number and customer name are required'
      });
    }

    const result = await unifiedNotificationService.sendWelcomeMessage(
      phoneNumber, 
      customerName, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Welcome message sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send appointment reminder
router.post('/send-appointment-reminder', async (req, res) => {
  try {
    const { phoneNumber, customerName, appointmentDate, doctorName, platform = 'auto' } = req.body;

    if (!phoneNumber || !customerName || !appointmentDate || !doctorName) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, customer name, appointment date, and doctor name are required'
      });
    }

    const result = await unifiedNotificationService.sendAppointmentReminder(
      phoneNumber, 
      customerName, 
      appointmentDate, 
      doctorName, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Appointment reminder sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send expiry reminder
router.post('/send-expiry-reminder', async (req, res) => {
  try {
    const { phoneNumber, medicineName, expiryDate, platform = 'auto' } = req.body;

    if (!phoneNumber || !medicineName || !expiryDate) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, medicine name, and expiry date are required'
      });
    }

    const result = await unifiedNotificationService.sendExpiryReminder(
      phoneNumber, 
      medicineName, 
      expiryDate, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Expiry reminder sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send low stock alert
router.post('/send-low-stock-alert', async (req, res) => {
  try {
    const { phoneNumber, medicineName, currentStock, platform = 'auto' } = req.body;

    if (!phoneNumber || !medicineName || currentStock === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, medicine name, and current stock are required'
      });
    }

    const result = await unifiedNotificationService.sendLowStockAlert(
      phoneNumber, 
      medicineName, 
      currentStock, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Low stock alert sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Send refill reminder
router.post('/send-refill-reminder', async (req, res) => {
  try {
    const { phoneNumber, medicineName, lastPurchaseDate, platform = 'auto' } = req.body;

    if (!phoneNumber || !medicineName || !lastPurchaseDate) {
      return res.status(400).json({
        success: false,
        error: 'Phone number, medicine name, and last purchase date are required'
      });
    }

    const result = await unifiedNotificationService.sendRefillReminder(
      phoneNumber, 
      medicineName, 
      lastPurchaseDate, 
      platform
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'Refill reminder sent successfully',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        data: result
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Test all services
router.get('/test', async (req, res) => {
  try {
    const results = await unifiedNotificationService.testAllServices();
    res.json({
      success: true,
      message: 'Service test completed',
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
