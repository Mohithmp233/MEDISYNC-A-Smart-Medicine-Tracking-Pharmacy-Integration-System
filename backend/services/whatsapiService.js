import fetch from 'node-fetch';
import whatsapiConfig from '../config/whatsapi.js';

class WhatsApiService {
  constructor() {
    this.isInitialized = false;
    this.dailyMessageCount = 0;
    this.lastResetDate = new Date().toDateString();
    this.init();
  }

  init() {
    try {
      if (!whatsapiConfig.apiKey || !whatsapiConfig.instanceId) {
        console.log('⚠️ WhatsApi.dev not configured - WhatsApp functionality disabled');
        return;
      }

      this.isInitialized = true;
      console.log('✅ WhatsApi.dev service initialized successfully');
      console.log(`📊 Free plan limits: ${whatsapiConfig.rateLimits.messagesPerDay} messages/day`);
    } catch (error) {
      console.error('❌ Failed to initialize WhatsApi.dev service:', error);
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
    
    return cleaned;
  }

  // Check rate limits
  checkRateLimit() {
    const today = new Date().toDateString();
    
    // Reset counter if it's a new day
    if (today !== this.lastResetDate) {
      this.dailyMessageCount = 0;
      this.lastResetDate = today;
    }

    if (this.dailyMessageCount >= whatsapiConfig.rateLimits.messagesPerDay) {
      throw new Error(whatsapiConfig.errorCodes.RATE_LIMIT);
    }

    return true;
  }

  // Make API request to WhatsApi.dev
  async makeRequest(endpoint, data = {}) {
    if (!this.isInitialized) {
      throw new Error('WhatsApi.dev service not initialized');
    }

    try {
      const url = `${whatsapiConfig.baseUrl}${endpoint}`;
      
      const requestData = {
        api_key: whatsapiConfig.apiKey,
        instance_id: whatsapiConfig.instanceId,
        ...data
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'API request failed');
      }

      return result;
    } catch (error) {
      console.error('WhatsApi.dev API error:', error);
      throw error;
    }
  }

  // Send WhatsApp message
  async sendWhatsAppMessage(to, message, options = {}) {
    try {
      this.checkRateLimit();
      
      const formattedTo = this.formatPhoneNumber(to);
      
      const messageData = {
        phone: formattedTo,
        message: message,
        ...options
      };

      console.log(`📱 Sending WhatsApp message to ${formattedTo}`);
      
      const response = await this.makeRequest(whatsapiConfig.endpoints.sendMessage, messageData);
      
      // Increment message counter
      this.dailyMessageCount++;
      
      console.log(`✅ WhatsApp message sent successfully - ID: ${response.id}`);
      
      return {
        success: true,
        messageId: response.id,
        status: 'sent',
        to: formattedTo,
        cost: 'Free (WhatsApi.dev)',
        service: 'WhatsApi.dev (Free WhatsApp API - 250 messages/day)',
        remainingMessages: whatsapiConfig.rateLimits.messagesPerDay - this.dailyMessageCount
      };
    } catch (error) {
      console.error(`❌ Failed to send WhatsApp message to ${to}:`, error);
      
      return {
        success: false,
        error: error.message,
        status: 'failed',
        to: to,
        remainingMessages: whatsapiConfig.rateLimits.messagesPerDay - this.dailyMessageCount
      };
    }
  }

  // Send bill receipt via WhatsApp
  async sendReceipt(to, billData) {
    const message = whatsapiConfig.templates.receipt(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send pickup reminder via WhatsApp
  async sendPickupReminder(to, billData) {
    const message = whatsapiConfig.templates.pickupReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send payment reminder via WhatsApp
  async sendPaymentReminder(to, billData) {
    const message = whatsapiConfig.templates.paymentReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send refill reminder via WhatsApp
  async sendRefillReminder(to, billData) {
    const message = whatsapiConfig.templates.refillReminder(billData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send welcome message via WhatsApp
  async sendWelcomeMessage(to, customerData) {
    const message = whatsapiConfig.templates.welcome(customerData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send low stock alert via WhatsApp
  async sendLowStockAlert(to, medicineData) {
    const message = whatsapiConfig.templates.lowStock(medicineData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send expiry reminder via WhatsApp
  async sendExpiryReminder(to, medicineData) {
    const message = whatsapiConfig.templates.expiryReminder(medicineData);
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send custom message via WhatsApp
  async sendCustomMessage(to, message) {
    return await this.sendWhatsAppMessage(to, message);
  }

  // Send bulk WhatsApp messages
  async sendBulkMessages(recipients, message) {
    if (!this.isInitialized) {
      throw new Error('WhatsApi.dev service not initialized');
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
        await new Promise(resolve => setTimeout(resolve, 200));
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
      totalCost: 'Free (WhatsApi.dev)',
      service: 'WhatsApi.dev (Free bulk messaging)',
      remainingMessages: whatsapiConfig.rateLimits.messagesPerDay - this.dailyMessageCount
    };
  }

  // Get message status
  async getMessageStatus(messageId) {
    if (!this.isInitialized) {
      throw new Error('WhatsApi.dev service not initialized');
    }

    try {
      const response = await this.makeRequest(whatsapiConfig.endpoints.getStatus, {
        message_id: messageId
      });

      return {
        success: true,
        status: response.status,
        messageId: messageId,
        timestamp: response.timestamp
      };
    } catch (error) {
      console.error(`❌ Failed to get message status for ${messageId}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get usage statistics
  getUsageStats() {
    return {
      dailyMessageCount: this.dailyMessageCount,
      dailyLimit: whatsapiConfig.rateLimits.messagesPerDay,
      remainingMessages: whatsapiConfig.rateLimits.messagesPerDay - this.dailyMessageCount,
      lastResetDate: this.lastResetDate,
      isInitialized: this.isInitialized
    };
  }

  // Check if service is available
  async checkServiceStatus() {
    try {
      const response = await this.makeRequest('/status', {});
      return {
        success: true,
        status: 'available',
        plan: 'Free',
        limits: whatsapiConfig.rateLimits
      };
    } catch (error) {
      return {
        success: false,
        status: 'unavailable',
        error: error.message
      };
    }
  }
}

export default new WhatsApiService();
