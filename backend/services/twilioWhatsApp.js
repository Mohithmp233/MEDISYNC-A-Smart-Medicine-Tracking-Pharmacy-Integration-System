import twilio from 'twilio';
import whatsappConfig from '../config/whatsapp.js';

class TwilioWhatsAppService {
  constructor() {
    this.client = null;
    this.isInitialized = false;
    this.init();
  }

  init() {
    try {
      if (!whatsappConfig.accountSid || !whatsappConfig.authToken) {
        console.log('⚠️ WhatsApp not configured - WhatsApp functionality disabled');
        return;
      }

      this.client = twilio(whatsappConfig.accountSid, whatsappConfig.authToken);
      this.isInitialized = true;
      console.log('✅ WhatsApp service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize WhatsApp service:', error);
      this.isInitialized = false;
    }
  }

  // Format phone number for WhatsApp
  formatPhoneNumber(phoneNumber) {
    // Remove any non-digit characters except +
    let cleaned = phoneNumber.replace(/[^\d+]/g, '');
    
    // Ensure it starts with +
    if (!cleaned.startsWith('+')) {
      // Assume Indian number if no country code
      cleaned = '+91' + cleaned.replace(/^0+/, '');
    }
    
    // Add whatsapp: prefix
    return `whatsapp:${cleaned}`;
  }

  // Send WhatsApp message
  async sendWhatsAppMessage(to, message, options = {}) {
    if (!this.isInitialized) {
      throw new Error('WhatsApp service not initialized');
    }

    try {
      const formattedTo = this.formatPhoneNumber(to);
      
      const messageData = {
        from: whatsappConfig.whatsappNumber,
        to: formattedTo,
        body: message,
        ...options
      };

      // Add webhook for delivery status if callback URL is configured
      if (whatsappConfig.webhook.statusCallback) {
        messageData.statusCallback = whatsappConfig.webhook.statusCallback;
        messageData.statusCallbackEvent = whatsappConfig.webhook.statusCallbackEvent;
      }

      console.log(`📱 Sending WhatsApp message to ${formattedTo}`);
      
      const response = await this.client.messages.create(messageData);
      
      console.log(`✅ WhatsApp message sent successfully - SID: ${response.sid}`);
      
      return {
        success: true,
        messageId: response.sid,
        status: response.status,
        to: formattedTo,
        cost: 'WhatsApp message credit used',
        service: 'Twilio WhatsApp (Professional messaging with delivery tracking)'
      };
    } catch (error) {
      console.error(`❌ Failed to send WhatsApp message to ${to}:`, error);
      
      // Handle specific Twilio errors
      let errorMessage = 'Failed to send WhatsApp message';
      if (error.code === 21211) {
        errorMessage = 'Invalid phone number format';
      } else if (error.code === 21608) {
        errorMessage = 'Recipient not opted in to WhatsApp (send "join <sandbox-keyword>" to opt-in)';
      } else if (error.code === 30003) {
        errorMessage = 'WhatsApp message blocked by carrier';
      } else if (error.code === 30005) {
        errorMessage = 'WhatsApp message too long';
      } else if (error.code === 30008) {
        errorMessage = 'WhatsApp message contains prohibited content';
      }
      
      return {
        success: false,
        error: errorMessage,
        status: 'failed',
        to: to
      };
    }
  }

  // Send bill receipt via WhatsApp
  async sendReceipt(to, billData) {
    const message = whatsappConfig.templates.receipt(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send pickup reminder via WhatsApp
  async sendPickupReminder(to, billData) {
    const message = whatsappConfig.templates.pickupReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send delivery confirmation via WhatsApp
  async sendDeliveryConfirmation(to, billData, deliveryTime) {
    const message = whatsappConfig.templates.deliveryConfirmation(billData, deliveryTime);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send payment reminder via WhatsApp
  async sendPaymentReminder(to, billData) {
    const message = whatsappConfig.templates.paymentReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send refill reminder via WhatsApp
  async sendRefillReminder(to, billData) {
    const message = whatsappConfig.templates.refillReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send welcome message via WhatsApp
  async sendWelcomeMessage(to, customerData) {
    const message = whatsappConfig.templates.welcome(customerData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send appointment reminder via WhatsApp
  async sendAppointmentReminder(to, appointmentData) {
    const message = whatsappConfig.templates.appointment(appointmentData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send low stock alert via WhatsApp
  async sendLowStockAlert(to, medicineData) {
    const message = whatsappConfig.templates.lowStock(medicineData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send expiry reminder via WhatsApp
  async sendExpiryReminder(to, medicineData) {
    const message = whatsappConfig.templates.expiryReminder(medicineData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send custom message via WhatsApp
  async sendCustomMessage(to, message) {
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send bulk WhatsApp messages
  async sendBulkMessages(recipients, message) {
    if (!this.isInitialized) {
      throw new Error('WhatsApp service not initialized');
    }

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    for (const recipient of recipients) {
      try {
        const result = await this.sendWhatsAppMessage(recipient.phone, message);
        results.push({
          phone: recipient.phone,
          success: result.success,
          messageId: result.messageId,
          error: result.error
        });

        if (result.success) {
          successCount++;
        } else {
          failureCount++;
        }

        // Rate limiting - wait between messages
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`❌ Failed to send bulk WhatsApp to ${recipient.phone}:`, error);
        results.push({
          phone: recipient.phone,
          success: false,
          error: error.message
        });
        failureCount++;
      }
    }

    return {
      success: true,
      totalSent: recipients.length,
      successCount,
      failureCount,
      results,
      totalCost: 'WhatsApp bulk message credits used',
      service: 'Twilio WhatsApp (Professional bulk messaging)'
    };
  }

  // Get WhatsApp message status
  async getMessageStatus(messageSid) {
    if (!this.isInitialized) {
      throw new Error('WhatsApp service not initialized');
    }

    try {
      const message = await this.client.messages(messageSid).fetch();
      return {
        success: true,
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
      console.error(`❌ Failed to get WhatsApp message status for ${messageSid}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Check if WhatsApp is available for a number
  async checkWhatsAppAvailability(phoneNumber) {
    if (!this.isInitialized) {
      throw new Error('WhatsApp service not initialized');
    }

    try {
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      // Try to send a test message to check availability
      const testMessage = "Test message to check WhatsApp availability";
      const result = await this.sendWhatsAppMessage(phoneNumber, testMessage);
      
      return {
        available: result.success,
        phoneNumber: formattedNumber,
        error: result.error
      };
    } catch (error) {
      return {
        available: false,
        phoneNumber: phoneNumber,
        error: error.message
      };
    }
  }
}

export default new TwilioWhatsAppService();
