import axios from 'axios';

class WhatsAppAPIService {
  constructor() {
    // Whapi.Cloud free API configuration
    this.baseURL = 'https://api.whapi.cloud';
    this.apiKey = process.env.WHATSAPP_API_KEY;
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.isConfigured = false;
    
    // Initialize service if credentials are available
    if (this.apiKey && this.phoneNumberId) {
      this.isConfigured = true;
      console.log('✅ WhatsApp API service initialized successfully!');
    } else {
      console.log('⚠️ WhatsApp not configured - add WHATSAPP_API_KEY and WHATSAPP_PHONE_NUMBER_ID to .env file');
    }
  }

  // Check if service is configured
  isServiceConfigured() {
    return this.isConfigured;
  }

  // Send WhatsApp message using Whapi.Cloud API
  async sendWhatsAppMessage(phoneNumber, message, notificationType = 'custom') {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'WhatsApp not configured. Please add credentials to .env file.',
        status: 'FAILED'
      };
    }

    try {
      // Format phone number for WhatsApp API (remove + and add country code if needed)
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      console.log(`📱 Sending WhatsApp message to ${formattedPhone} via Whapi.Cloud...`);

      // Prepare message payload
      const payload = {
        to: formattedPhone,
        type: 'text',
        text: {
          body: message
        }
      };

      // Send message via Whapi.Cloud API
      const response = await axios.post(`${this.baseURL}/messages`, payload, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data && response.data.messages && response.data.messages[0]) {
        const result = response.data.messages[0];
        
        console.log(`✅ WhatsApp message sent successfully to ${formattedPhone}!`);
        console.log(`   Message ID: ${result.id}`);
        console.log(`   Status: ${result.status}`);
        
        return {
          success: true,
          messageId: result.id,
          status: 'SENT',
          template: notificationType,
          phoneNumber: formattedPhone,
          cost: 'Free trial credits used',
          platform: 'WhatsApp'
        };
      } else {
        throw new Error('Invalid response from WhatsApp API');
      }

    } catch (error) {
      console.error(`❌ Failed to send WhatsApp message to ${phoneNumber}:`, error);
      
      // Handle specific API errors
      let errorMessage = error.message;
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 400) {
          errorMessage = data.error?.message || 'Invalid request parameters';
        } else if (status === 401) {
          errorMessage = 'Invalid API key';
        } else if (status === 429) {
          errorMessage = 'Rate limit exceeded - too many requests';
        } else if (status === 500) {
          errorMessage = 'WhatsApp API server error';
        }
      }

      return {
        success: false,
        error: errorMessage,
        status: 'FAILED',
        platform: 'WhatsApp'
      };
    }
  }

  // Format phone number for WhatsApp API
  formatPhoneNumber(phoneNumber) {
    let formatted = phoneNumber.replace(/\s+/g, '').replace(/[^\d+]/g, '');
    
    // Remove + if present
    if (formatted.startsWith('+')) {
      formatted = formatted.substring(1);
    }
    
    // Add country code for Indian numbers if not present
    if (formatted.length === 10 && /^[6-9]/.test(formatted)) {
      formatted = '91' + formatted;
    }
    
    // Add country code for US numbers if not present
    if (formatted.length === 10 && /^[2-9]/.test(formatted)) {
      formatted = '1' + formatted;
    }
    
    return formatted;
  }

  // Send WhatsApp receipt for billing
  async sendReceipt(phoneNumber, billData) {
    const message = this.createReceiptMessage(billData);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'receipt');
  }

  // Send pickup reminder
  async sendPickupReminder(phoneNumber, billData) {
    const message = this.createPickupReminderMessage(billData);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'pickup');
  }

  // Send delivery confirmation
  async sendDeliveryConfirmation(phoneNumber, billData, deliveryTime) {
    const message = this.createDeliveryConfirmationMessage(billData, deliveryTime);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'delivery');
  }

  // Send custom message
  async sendCustomMessage(phoneNumber, customMessage) {
    return await this.sendWhatsAppMessage(phoneNumber, customMessage, 'custom');
  }

  // Send bulk WhatsApp messages
  async sendBulkWhatsApp(phoneNumbers, message) {
    if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return {
        success: false,
        error: 'Phone numbers array is required',
        status: 'FAILED'
      };
    }

    const results = [];
    const failedNumbers = [];

    for (const phone of phoneNumbers) {
      try {
        const result = await this.sendWhatsAppMessage(phone, message, 'bulk');
        results.push({
          phone,
          success: result.success,
          messageId: result.messageId,
          error: result.error,
          cost: 'Free trial credits used',
          platform: 'WhatsApp'
        });

        if (!result.success) {
          failedNumbers.push(phone);
        }

        // Rate limiting - wait 200ms between sends for WhatsApp
        await new Promise(resolve => setTimeout(resolve, 200));

      } catch (error) {
        console.error(`Failed to send bulk WhatsApp to ${phone}:`, error);
        results.push({
          phone,
          success: false,
          error: error.message,
          cost: 'Free trial credits used',
          platform: 'WhatsApp'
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
      totalCost: 'Free trial credits used',
      platform: 'WhatsApp'
    };
  }

  // Send welcome message
  async sendWelcomeMessage(phoneNumber, customerName) {
    const message = this.createWelcomeMessage(customerName);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'welcome');
  }

  // Send appointment reminder
  async sendAppointmentReminder(phoneNumber, customerName, appointmentDate, doctorName) {
    const message = this.createAppointmentMessage(customerName, appointmentDate, doctorName);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'appointment');
  }

  // Send medicine expiry reminder
  async sendExpiryReminder(phoneNumber, medicineName, expiryDate) {
    const message = this.createExpiryReminderMessage(medicineName, expiryDate);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'reminder');
  }

  // Send low stock alert
  async sendLowStockAlert(phoneNumber, medicineName, currentStock) {
    const message = this.createLowStockMessage(medicineName, currentStock);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'lowStock');
  }

  // Send refill reminder
  async sendRefillReminder(phoneNumber, medicineName, lastPurchaseDate) {
    const message = this.createRefillReminderMessage(medicineName, lastPurchaseDate);
    return await this.sendWhatsAppMessage(phoneNumber, message, 'refill');
  }

  // Message templates
  createReceiptMessage(billData) {
    return `🏥 *${billData.pharmacyName || 'Pharmacy'}* - Bill Receipt

📋 *Bill Number:* ${billData.billNumber}
💰 *Total Amount:* ₹${billData.totalAmount}
📅 *Date:* ${new Date(billData.createdAt).toLocaleDateString()}

Thank you for your purchase! 💊

For any queries, contact us at ${billData.pharmacyPhone || 'your pharmacy'}`;
  }

  createPickupReminderMessage(billData) {
    return `🔔 *Pickup Reminder* - ${billData.pharmacyName || 'Pharmacy'}

📋 *Bill Number:* ${billData.billNumber}
💰 *Amount:* ₹${billData.totalAmount}
📦 *Status:* Ready for pickup

Your medicines are ready! Please collect them from our pharmacy.

📍 *Location:* ${billData.pharmacyAddress || 'Pharmacy address'}
⏰ *Timings:* ${billData.pharmacyTimings || '9 AM - 9 PM'}`;
  }

  createDeliveryConfirmationMessage(billData, deliveryTime) {
    return `✅ *Delivery Confirmed* - ${billData.pharmacyName || 'Pharmacy'}

📋 *Bill Number:* ${billData.billNumber}
🚚 *Delivery Time:* ${deliveryTime}
💰 *Amount:* ₹${billData.totalAmount}

Your medicines have been delivered successfully!

Thank you for choosing us! 💊✨`;
  }

  createWelcomeMessage(customerName) {
    return `🎉 *Welcome to Our Pharmacy!* 

Hello ${customerName}! 👋

We're excited to have you as our customer. Here's what we offer:

💊 *Wide range of medicines*
🏥 *Professional consultation*
🚚 *Fast delivery service*
📱 *24/7 customer support*

Feel free to reach out for any health-related queries!

Best regards,
Your Pharmacy Team 💚`;
  }

  createAppointmentMessage(customerName, appointmentDate, doctorName) {
    return `📅 *Appointment Reminder* - ${doctorName}

Hello ${customerName}! 👋

This is a friendly reminder about your appointment:

👨‍⚕️ *Doctor:* ${doctorName}
📅 *Date:* ${appointmentDate}
⏰ *Time:* Please check your appointment details

Please arrive 10 minutes early for registration.

For any changes, contact us immediately! 📞`;
  }

  createExpiryReminderMessage(medicineName, expiryDate) {
    return `⚠️ *Medicine Expiry Alert*

Dear Customer,

Your medicine *${medicineName}* will expire on *${expiryDate}*.

Please:
1. Check the expiry date on the package
2. Don't use expired medicines
3. Contact us for a replacement if needed

Your health is our priority! 💊❤️`;
  }

  createLowStockMessage(medicineName, currentStock) {
    return `📦 *Low Stock Alert*

Dear Customer,

*${medicineName}* is running low on stock.

Current stock: *${currentStock}* units

We're restocking soon, but you may want to:
1. Purchase your required quantity now
2. Check with us for availability
3. Consider alternative medicines

Thank you for your understanding! 🙏`;
  }

  createRefillReminderMessage(medicineName, lastPurchaseDate) {
    return `🔄 *Refill Reminder*

Dear Customer,

It's time to refill your *${medicineName}* prescription.

Last purchase: *${lastPurchaseDate}*

Please:
1. Visit our pharmacy
2. Bring your prescription
3. Or call us for home delivery

Stay healthy! 💊✨`;
  }

  // Get service information
  getServiceInfo() {
    return {
      name: 'WhatsApp via Whapi.Cloud',
      status: this.isConfigured ? 'Active' : 'Inactive',
      features: ['WhatsApp Messages', 'Rich Media Support', 'Delivery Tracking', 'Analytics'],
      support: '24/7 customer support',
      website: 'https://whapi.cloud/',
      perfectFor: 'Modern pharmacy businesses',
      trialAvailable: true,
      freeTrial: '5-day free trial with full features',
      costAfterTrial: 'Affordable pricing plans available'
    };
  }

  // Validate phone number format
  validatePhoneNumber(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    
    // Basic validation for international numbers
    if (formatted.length >= 10 && formatted.length <= 15) {
      return true;
    }
    
    return false;
  }

  // Get account information
  async getAccountInfo() {
    if (!this.isConfigured) {
      return { success: false, error: 'WhatsApp not configured' };
    }

    try {
      // Get account info from Whapi.Cloud
      const response = await axios.get(`${this.baseURL}/account`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      return {
        success: true,
        accountInfo: response.data,
        message: 'Check Whapi.Cloud dashboard for detailed information'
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
const whatsAppAPIService = new WhatsAppAPIService();

export default whatsAppAPIService;
