import whatsappCloudService from './whatsappCloudService.js';

class UnifiedNotificationService {
  constructor() {
    this.whatsappService = whatsappCloudService;
    
    console.log('🚀 Unified Notification Service initialized!');
    console.log(`   WhatsApp: ${this.whatsappService.isConfigured ? '✅ Active' : '❌ Inactive'}`);
  }

  // Get available notification platforms
  getAvailablePlatforms() {
    const platforms = [];
    
    if (this.whatsappService.isConfigured) {
      platforms.push({
        name: 'WhatsApp',
        service: 'WhatsApp Cloud API (Meta)',
        status: 'Active',
        features: ['Rich Messages', 'Media Support', 'Delivery Tracking', 'Analytics'],
        cost: '1000 free messages/month',
        icon: '💬'
      });
    }
    
    return platforms;
  }

  // Send notification via preferred platform
  async sendNotification(phoneNumber, message, platform = 'auto', notificationType = 'custom') {
    // Auto-select platform based on availability
    if (platform === 'auto') {
      if (this.whatsappService.isConfigured) {
        platform = 'whatsapp'; // Prefer WhatsApp if available
      } else if (this.smsService.isConfigured()) {
        platform = 'sms';
      } else {
        return {
          success: false,
          error: 'No notification services configured',
          status: 'FAILED'
        };
      }
    }

    try {
      let result;
      
      switch (platform.toLowerCase()) {
        case 'whatsapp':
          if (!this.whatsappService.isConfigured) {
            return {
              success: false,
              error: 'WhatsApp service not configured',
              status: 'FAILED'
            };
          }
          result = await this.whatsappService.sendCustomMessage(phoneNumber, message);
          break;
          
        case 'sms':
          if (!this.smsService.isConfigured()) {
            return {
              success: false,
              error: 'SMS service not configured',
              status: 'FAILED'
            };
          }
          result = await this.smsService.sendSMS(phoneNumber, message, notificationType);
          break;
          
        default:
          return {
            success: false,
            error: `Invalid platform: ${platform}. Use 'sms', 'whatsapp', or 'auto'`,
            status: 'FAILED'
          };
      }
      
      // Add platform info to result
      if (result.success) {
        result.platform = platform;
        result.serviceUsed = platform === 'whatsapp' ? 'WhatsApp Cloud API (Meta)' : 'Twilio';
      }
      
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to send ${platform} notification:`, error);
      return {
        success: false,
        error: error.message,
        status: 'FAILED',
        platform: platform
      };
    }
  }

  // Send notification to multiple platforms (fallback)
  async sendMultiPlatform(phoneNumber, message, notificationType = 'custom') {
    // Try WhatsApp first
    if (this.whatsappService.isConfigured) {
      try {
        const whatsappResult = await this.whatsappService.sendCustomMessage(phoneNumber, message);
        if (whatsappResult.success) {
          return {
            ...whatsappResult,
            platform: 'whatsapp',
            serviceUsed: 'WhatsApp Cloud API (Meta)',
            fallbackUsed: false
          };
        }
      } catch (error) {
        return {
          success: false,
          error: error.message,
          status: 'FAILED',
          platform: 'whatsapp'
        };
      }
    }
    
    // If WhatsApp failed, return error
    return {
      success: false,
      error: 'WhatsApp notification service failed',
      status: 'FAILED'
    };
  }

  // Send bulk notifications
  async sendBulkNotifications(phoneNumbers, message, platform = 'auto', notificationType = 'bulk') {
    if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return {
        success: false,
        error: 'Phone numbers array is required',
        status: 'FAILED'
      };
    }

    // Auto-select platform
    if (platform === 'auto') {
      if (this.whatsappService.isConfigured) {
        platform = 'whatsapp';
      } else if (this.smsService.isConfigured()) {
        platform = 'sms';
      } else {
        return {
          success: false,
          error: 'No notification services configured',
          status: 'FAILED'
        };
      }
    }

    try {
      let result;
      
      switch (platform.toLowerCase()) {
        case 'whatsapp':
          result = await this.whatsappService.sendBulkMessages(phoneNumbers, message);
          break;
          
        case 'sms':
          result = await this.smsService.sendBulkSMS(phoneNumbers, message);
          break;
          
        default:
          return {
            success: false,
            error: `Invalid platform: ${platform}`,
            status: 'FAILED'
          };
      }
      
      // Add platform info
      if (result.success) {
        result.platform = platform;
        result.serviceUsed = platform === 'whatsapp' ? 'WhatsApp Cloud API (Meta)' : 'Twilio';
      }
      
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to send bulk ${platform} notifications:`, error);
      return {
        success: false,
        error: error.message,
        status: 'FAILED',
        platform: platform
      };
    }
  }

  // Send specific notification types
  async sendReceipt(phoneNumber, billData, platform = 'auto') {
    const message = this.createReceiptMessage(billData);
    return await this.sendNotification(phoneNumber, message, platform, 'receipt');
  }

  async sendPickupReminder(phoneNumber, billData, platform = 'auto') {
    const message = this.createPickupReminderMessage(billData);
    return await this.sendNotification(phoneNumber, message, platform, 'pickup');
  }

  async sendDeliveryConfirmation(phoneNumber, billData, deliveryTime, platform = 'auto') {
    const message = this.createDeliveryConfirmationMessage(billData, deliveryTime);
    return await this.sendNotification(phoneNumber, message, platform, 'delivery');
  }

  async sendWelcomeMessage(phoneNumber, customerName, platform = 'auto') {
    const message = this.createWelcomeMessage(customerName);
    return await this.sendNotification(phoneNumber, message, platform, 'welcome');
  }

  async sendAppointmentReminder(phoneNumber, customerName, appointmentDate, doctorName, platform = 'auto') {
    const message = this.createAppointmentMessage(customerName, appointmentDate, doctorName);
    return await this.sendNotification(phoneNumber, message, platform, 'appointment');
  }

  async sendExpiryReminder(phoneNumber, medicineName, expiryDate, platform = 'auto') {
    const message = this.createExpiryReminderMessage(medicineName, expiryDate);
    return await this.sendNotification(phoneNumber, message, platform, 'reminder');
  }

  async sendLowStockAlert(phoneNumber, medicineName, currentStock, platform = 'auto') {
    const message = this.createLowStockMessage(medicineName, currentStock);
    return await this.sendNotification(phoneNumber, message, platform, 'lowStock');
  }

  async sendRefillReminder(phoneNumber, medicineName, lastPurchaseDate, platform = 'auto') {
    const message = this.createRefillReminderMessage(medicineName, lastPurchaseDate);
    return await this.sendNotification(phoneNumber, message, platform, 'refill');
  }

  // Message templates (platform-agnostic)
  createReceiptMessage(billData) {
    return `🏥 ${billData.pharmacyName || 'Pharmacy'} - Bill Receipt

📋 Bill Number: ${billData.billNumber}
💰 Total Amount: ₹${billData.totalAmount}
📅 Date: ${new Date(billData.createdAt).toLocaleDateString()}

Thank you for your purchase! 💊

For any queries, contact us at ${billData.pharmacyPhone || 'your pharmacy'}`;
  }

  createPickupReminderMessage(billData) {
    return `🔔 Pickup Reminder - ${billData.pharmacyName || 'Pharmacy'}

📋 Bill Number: ${billData.billNumber}
💰 Amount: ₹${billData.totalAmount}
📦 Status: Ready for pickup

Your medicines are ready! Please collect them from our pharmacy.

📍 Location: ${billData.pharmacyAddress || 'Pharmacy address'}
⏰ Timings: ${billData.pharmacyTimings || '9 AM - 9 PM'}`;
  }

  createDeliveryConfirmationMessage(billData, deliveryTime) {
    return `✅ Delivery Confirmed - ${billData.pharmacyName || 'Pharmacy'}

📋 Bill Number: ${billData.billNumber}
🚚 Delivery Time: ${deliveryTime}
💰 Amount: ₹${billData.totalAmount}

Your medicines have been delivered successfully!

Thank you for choosing us! 💊✨`;
  }

  createWelcomeMessage(customerName) {
    return `🎉 Welcome to Our Pharmacy! 

Hello ${customerName}! 👋

We're excited to have you as our customer. Here's what we offer:

💊 Wide range of medicines
🏥 Professional consultation
🚚 Fast delivery service
📱 24/7 customer support

Feel free to reach out for any health-related queries!

Best regards,
Your Pharmacy Team 💚`;
  }

  createAppointmentMessage(customerName, appointmentDate, doctorName) {
    return `📅 Appointment Reminder - ${doctorName}

Hello ${customerName}! 👋

This is a friendly reminder about your appointment:

👨‍⚕️ Doctor: ${doctorName}
📅 Date: ${appointmentDate}
⏰ Time: Please check your appointment details

Please arrive 10 minutes early for registration.

For any changes, contact us immediately! 📞`;
  }

  createExpiryReminderMessage(medicineName, expiryDate) {
    return `⚠️ Medicine Expiry Alert

Dear Customer,

Your medicine ${medicineName} will expire on ${expiryDate}.

Please:
1. Check the expiry date on the package
2. Don't use expired medicines
3. Contact us for a replacement if needed

Your health is our priority! 💊❤️`;
  }

  createLowStockMessage(medicineName, currentStock) {
    return `📦 Low Stock Alert

Dear Customer,

${medicineName} is running low on stock.

Current stock: ${currentStock} units

We're restocking soon, but you may want to:
1. Purchase your required quantity now
2. Check with us for availability
3. Consider alternative medicines

Thank you for your understanding! 🙏`;
  }

  createRefillReminderMessage(medicineName, lastPurchaseDate) {
    return `🔄 Refill Reminder

Dear Customer,

It's time to refill your ${medicineName} prescription.

Last purchase: ${lastPurchaseDate}

Please:
1. Visit our pharmacy
2. Bring your prescription
3. Or call us for home delivery

Stay healthy! 💊✨`;
  }

  // Get service status and information
  getServiceStatus() {
    return {
      whatsapp: {
        configured: this.whatsappService.isConfigured,
        service: 'WhatsApp Cloud API (Meta)',
        status: this.whatsappService.isConfigured ? 'Active' : 'Inactive',
        features: ['WhatsApp', 'Rich Media', 'Delivery Tracking', 'Analytics']
      },
      unified: {
        status: 'Active',
        platforms: this.getAvailablePlatforms().length,
        autoFallback: false
      }
    };
  }

  // Test all services
  async testAllServices() {
    const results = {
      whatsapp: null,
      unified: null
    };

    // Test WhatsApp service
    if (this.whatsappService.isConfigured) {
      try {
        results.whatsapp = await this.whatsappService.checkServiceStatus();
      } catch (error) {
        results.whatsapp = { success: false, error: error.message };
      }
    }

    // Test unified service
    try {
      results.unified = {
        success: true,
        message: 'Unified service is working',
        availablePlatforms: this.getAvailablePlatforms().length
      };
    } catch (error) {
      results.unified = { success: false, error: error.message };
    }

    return results;
  }
}

// Create singleton instance
const unifiedNotificationService = new UnifiedNotificationService();

export default unifiedNotificationService;
