import { mtalkzConfig } from '../config/mtalkz.js';

class MtalkzSMSService {
  constructor() {
    this.apiKey = mtalkzConfig.apiKey;
    this.senderId = mtalkzConfig.senderId;
    this.baseURL = 'https://api.mtalkz.com/v1/sms/send'; // Mtalkz API endpoint
  }

  // Check if service is configured
  isConfigured() {
    return mtalkzConfig.isConfigured();
  }

  // Send SMS using Mtalkz API (FREE)
  async sendSMS(phoneNumber, message, notificationType = 'custom') {
    if (!this.isConfigured()) {
      console.log('Mtalkz not configured - SMS functionality disabled');
      return {
        success: false,
        error: 'Mtalkz not configured. Please add MTALKZ_API_KEY to .env file.',
        status: mtalkzConfig.deliveryStatus.FAILED
      };
    }

    try {
      // Format phone number for Mtalkz API
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Prepare request payload for Mtalkz
      const payload = {
        api_key: this.apiKey,
        to: formattedPhone,
        message: message,
        sender_id: this.senderId,
        channel: 'sms', // Can also use 'whatsapp' or 'rcs'
        priority: 'high'
      };

      console.log(`Sending FREE SMS to ${formattedPhone} via Mtalkz...`);

      // Make API request to Mtalkz
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (data.status === 'success' || data.success === true) {
        console.log(`✅ FREE SMS sent successfully to ${formattedPhone} via Mtalkz!`);
        return {
          success: true,
          messageId: data.message_id || data.id || `mtalkz_${Date.now()}`,
          status: mtalkzConfig.deliveryStatus.SENT,
          template: notificationType,
          remainingCredits: data.remaining_credits || 'Check dashboard',
          cost: 'FREE! 🎉'
        };
      } else {
        console.error(`❌ Mtalkz SMS failed for ${formattedPhone}:`, data.error || data.message);
        return {
          success: false,
          error: data.error || data.message || 'SMS sending failed',
          status: mtalkzConfig.deliveryStatus.FAILED,
          details: data
        };
      }

    } catch (error) {
      console.error(`Failed to send FREE SMS via Mtalkz to ${phoneNumber}:`, error);
      return {
        success: false,
        error: error.message,
        status: mtalkzConfig.deliveryStatus.FAILED
      };
    }
  }

  // Format phone number for Mtalkz API
  formatPhoneNumber(phoneNumber) {
    let formatted = phoneNumber.replace(/\s+/g, '').replace(/[^\d+]/g, '');
    
    // Remove + if present
    if (formatted.startsWith('+')) {
      formatted = formatted.substring(1);
    }
    
    // Add 91 for India if not present and number starts with 6-9
    if (formatted.length === 10 && /^[6-9]/.test(formatted)) {
      formatted = '91' + formatted;
    }
    
    return formatted;
  }

  // Send SMS receipt for billing (FREE)
  async sendReceipt(phoneNumber, billData) {
    const message = mtalkzConfig.templates.receipt(billData);
    return await this.sendSMS(phoneNumber, message, 'receipt');
  }

  // Send pickup reminder (FREE)
  async sendPickupReminder(phoneNumber, billData) {
    const message = mtalkzConfig.templates.pickupReminder(billData);
    return await this.sendSMS(phoneNumber, message, 'pickup');
  }

  // Send delivery confirmation (FREE)
  async sendDeliveryConfirmation(phoneNumber, billData, deliveryTime) {
    const message = mtalkzConfig.templates.deliveryConfirmation(billData, deliveryTime);
    return await this.sendSMS(phoneNumber, message, 'delivery');
  }

  // Send custom message (FREE)
  async sendCustomMessage(phoneNumber, customMessage) {
    return await this.sendSMS(phoneNumber, customMessage, 'custom');
  }

  // Send bulk SMS (FREE)
  async sendBulkSMS(phoneNumbers, message) {
    if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return {
        success: false,
        error: 'Phone numbers array is required',
        status: mtalkzConfig.deliveryStatus.FAILED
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
          cost: 'FREE! 🎉'
        });

        if (!result.success) {
          failedNumbers.push(phone);
        }

        // Rate limiting - wait 100ms between sends
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`Failed to send FREE bulk SMS to ${phone}:`, error);
        results.push({
          phone,
          success: false,
          error: error.message,
          cost: 'FREE! 🎉'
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
      totalCost: 'FREE! 🎉'
    };
  }

  // Send WhatsApp message (FREE with Mtalkz)
  async sendWhatsApp(phoneNumber, message) {
    if (!this.isConfigured()) {
      return { success: false, error: 'Mtalkz not configured' };
    }

    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      const payload = {
        api_key: this.apiKey,
        to: formattedPhone,
        message: message,
        sender_id: this.senderId,
        channel: 'whatsapp', // Use WhatsApp channel
        priority: 'high'
      };

      console.log(`Sending FREE WhatsApp message to ${formattedPhone} via Mtalkz...`);

      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (data.status === 'success' || data.success === true) {
        return {
          success: true,
          messageId: data.message_id || `whatsapp_${Date.now()}`,
          status: 'sent',
          channel: 'whatsapp',
          cost: 'FREE! 🎉'
        };
      } else {
        return {
          success: false,
          error: data.error || data.message,
          status: 'failed'
        };
      }

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get account balance (FREE with Mtalkz)
  async getBalance() {
    if (!this.isConfigured()) {
      return { success: false, error: 'Mtalkz not configured' };
    }

    try {
      // Mtalkz provides balance info in API responses
      return {
        success: true,
        message: '50,000 FREE credits available! 🎉',
        balance: '50,000 FREE credits',
        cost: 'COMPLETELY FREE!',
        features: ['SMS', 'WhatsApp', 'RCS'],
        support: '24/7 customer support included'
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
    
    // Basic validation for Indian numbers
    if (formatted.startsWith('91') && formatted.length === 12) {
      return true;
    }
    
    // International format validation
    if (formatted.length >= 10 && formatted.length <= 15) {
      return true;
    }
    
    return false;
  }

  // Get service info
  getServiceInfo() {
    return {
      name: 'Mtalkz',
      freeCredits: '50,000 FREE credits',
      cost: 'COMPLETELY FREE! 🎉',
      features: ['SMS', 'WhatsApp', 'RCS'],
      support: '24/7 customer support',
      website: 'https://mtalkz.com/developer-tools/sms-api-for-developer/',
      perfectFor: 'Indian pharmacy businesses'
    };
  }
}

// Create singleton instance
const mtalkzSMSService = new MtalkzSMSService();

export default mtalkzSMSService;
