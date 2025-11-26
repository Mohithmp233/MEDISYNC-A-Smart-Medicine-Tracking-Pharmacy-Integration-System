import twilio from 'twilio';
import { twilioConfig } from '../config/twilio.js';

class TwilioSMSService {
  constructor() {
    this.client = null;
    this.phoneNumber = twilioConfig.phoneNumber;
    this.isInitialized = false;
    
    // Initialize Twilio client if credentials are available
    if (twilioConfig.isConfigured()) {
      try {
        this.client = twilio(
          twilioConfig.accountSid,
          twilioConfig.authToken
        );
        this.isInitialized = true;
        console.log('✅ Twilio SMS service initialized successfully!');
      } catch (error) {
        console.error('❌ Failed to initialize Twilio client:', error);
        this.isInitialized = false;
      }
    } else {
      console.log('⚠️ Twilio not configured - SMS functionality disabled');
    }
  }

  // Check if service is configured and initialized
  isConfigured() {
    return twilioConfig.isConfigured() && this.isInitialized;
  }

  // Send SMS using Twilio API
  async sendSMS(phoneNumber, message, notificationType = 'custom') {
    if (!this.isConfigured()) {
      console.log('Twilio not configured - SMS functionality disabled');
      return {
        success: false,
        error: 'Twilio not configured. Please add credentials to .env file.',
        status: twilioConfig.deliveryStatus.FAILED
      };
    }

    try {
      // Format phone number for Twilio API
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      console.log(`📱 Sending SMS to ${formattedPhone} via Twilio...`);

      // Send SMS using Twilio
      const result = await this.client.messages.create({
        body: message,
        from: this.phoneNumber,
        to: formattedPhone,
        statusCallback: twilioConfig.webhook.statusCallback,
        statusCallbackEvent: twilioConfig.webhook.statusCallbackEvent
      });

      console.log(`✅ SMS sent successfully to ${formattedPhone} via Twilio!`);
      console.log(`   Message SID: ${result.sid}`);
      console.log(`   Status: ${result.status}`);
      
      return {
        success: true,
        messageId: result.sid,
        status: twilioConfig.deliveryStatus.SENT,
        template: notificationType,
        phoneNumber: formattedPhone,
        cost: 'Trial credits used'
      };

    } catch (error) {
      console.error(`❌ Failed to send SMS via Twilio to ${phoneNumber}:`, error);
      
      // Handle specific Twilio errors
      let errorMessage = error.message;
      if (error.code === 21211) {
        errorMessage = 'Invalid phone number format';
      } else if (error.code === 21608) {
        errorMessage = 'Phone number not verified (trial account restriction)';
      } else if (error.code === 21614) {
        errorMessage = 'Invalid phone number';
      } else if (error.code === 30000) {
        errorMessage = 'Queue overflow - too many requests';
      }

      return {
        success: false,
        error: errorMessage,
        status: twilioConfig.deliveryStatus.FAILED,
        twilioCode: error.code
      };
    }
  }

  // Format phone number for Twilio API
  formatPhoneNumber(phoneNumber) {
    let formatted = phoneNumber.replace(/\s+/g, '').replace(/[^\d+]/g, '');
    
    // Remove + if present
    if (formatted.startsWith('+')) {
      formatted = formatted.substring(1);
    }
    
    // Add 1 for US numbers if not present
    if (formatted.length === 10 && /^[2-9]/.test(formatted)) {
      formatted = '1' + formatted;
    }
    
    // Add + prefix for international format
    return '+' + formatted;
  }

  // Send SMS receipt for billing
  async sendReceipt(phoneNumber, billData) {
    const message = twilioConfig.templates.receipt(billData);
    return await this.sendSMS(phoneNumber, message, 'receipt');
  }

  // Send pickup reminder
  async sendPickupReminder(phoneNumber, billData) {
    const message = twilioConfig.templates.pickupReminder(billData);
    return await this.sendSMS(phoneNumber, message, 'pickup');
  }

  // Send delivery confirmation
  async sendDeliveryConfirmation(phoneNumber, billData, deliveryTime) {
    const message = twilioConfig.templates.deliveryConfirmation(billData, deliveryTime);
    return await this.sendSMS(phoneNumber, message, 'delivery');
  }

  // Send custom message
  async sendCustomMessage(phoneNumber, customMessage) {
    return await this.sendSMS(phoneNumber, customMessage, 'custom');
  }

  // Send bulk SMS
  async sendBulkSMS(phoneNumbers, message) {
    if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return {
        success: false,
        error: 'Phone numbers array is required',
        status: twilioConfig.deliveryStatus.FAILED
      };
    }

    const results = [];
    const failedNumbers = [];

    for (const phone of phoneNumbers) {
      try {
        const result = await this.sendSMS(phone, message, 'bulk');
        results.push({
          phone,
          success: result.success,
          messageId: result.messageId,
          error: result.error,
          cost: 'Trial credits used'
        });

        if (!result.success) {
          failedNumbers.push(phone);
        }

        // Rate limiting - wait 100ms between sends
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`Failed to send bulk SMS to ${phone}:`, error);
        results.push({
          phone,
          success: false,
          error: error.message,
          cost: 'Trial credits used'
        });
        failedNumbers.push(phone);
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    return {
      success: successCount > 0,
      total: results.length,
      successful: successCount,
      failed: failureCount,
      results,
      failedNumbers,
      totalCost: 'Trial credits used'
    };
  }

  // Send welcome message
  async sendWelcomeMessage(phoneNumber, customerName) {
    const message = twilioConfig.templates.welcome(customerName);
    return await this.sendSMS(phoneNumber, message, 'welcome');
  }

  // Send appointment reminder
  async sendAppointmentReminder(phoneNumber, customerName, appointmentDate, doctorName) {
    const message = twilioConfig.templates.appointment(customerName, appointmentDate, doctorName);
    return await this.sendSMS(phoneNumber, message, 'appointment');
  }

  // Send medicine expiry reminder
  async sendExpiryReminder(phoneNumber, medicineName, expiryDate) {
    const message = twilioConfig.templates.reminder(medicineName, expiryDate);
    return await this.sendSMS(phoneNumber, message, 'reminder');
  }

  // Send low stock alert
  async sendLowStockAlert(phoneNumber, medicineName, currentStock) {
    const message = twilioConfig.templates.lowStock(medicineName, currentStock);
    return await this.sendSMS(phoneNumber, message, 'lowStock');
  }

  // Send refill reminder
  async sendRefillReminder(phoneNumber, medicineName, lastPurchaseDate) {
    const message = twilioConfig.templates.refillReminder(medicineName, lastPurchaseDate);
    return await this.sendSMS(phoneNumber, message, 'refill');
  }

  // Get account information
  async getAccountInfo() {
    if (!this.isConfigured()) {
      return { success: false, error: 'Twilio not configured' };
    }

    try {
      const account = await this.client.api.accounts(twilioConfig.accountSid).fetch();
      
      return {
        success: true,
        accountName: account.friendlyName,
        status: account.status,
        type: account.type,
        dateCreated: account.dateCreated,
        message: 'Check Twilio Console for detailed balance information'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Validate phone number format
  validatePhoneNumber(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    
    // Basic validation for international numbers
    if (formatted.startsWith('+') && formatted.length >= 10 && formatted.length <= 15) {
      return true;
    }
    
    return false;
  }

  // Get service info
  getServiceInfo() {
    return {
      name: 'Twilio',
      status: this.isConfigured() ? 'Active' : 'Inactive',
      features: ['SMS', 'Delivery Tracking', 'Webhooks', 'Analytics'],
      support: '24/7 customer support',
      website: 'https://console.twilio.com/',
      perfectFor: 'Professional pharmacy businesses',
      trialAvailable: true
    };
  }

  // Check SMS delivery status
  async getMessageStatus(messageSid) {
    if (!this.isConfigured()) {
      return { success: false, error: 'Twilio not configured' };
    }

    try {
      const message = await this.client.messages(messageSid).fetch();
      
      return {
        success: true,
        messageId: message.sid,
        status: message.status,
        direction: message.direction,
        from: message.from,
        to: message.to,
        body: message.body,
        dateCreated: message.dateCreated,
        dateUpdated: message.dateUpdated,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Create singleton instance
const twilioSMSService = new TwilioSMSService();

export default twilioSMSService;
