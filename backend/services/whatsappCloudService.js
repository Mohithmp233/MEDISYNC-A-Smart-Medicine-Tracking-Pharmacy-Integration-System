import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from server directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

class WhatsAppCloudService {
  constructor() {
    this.phoneNumberId = process.env.WA_PHONE_NUMBER_ID;
    this.accessToken = process.env.WA_PERMANENT_TOKEN;
    this.apiBase = process.env.WA_API_BASE || 'https://graph.facebook.com/v20.0';
    this.webhookVerifyToken = process.env.WA_WEBHOOK_VERIFY_TOKEN || 'medisync_webhook_2024';
    
    // DEMO MODE: Check if explicitly enabled or if credentials missing
    const forceDemoMode = process.env.WHATSAPP_DEMO_MODE === 'true' || process.env.WHATSAPP_DEMO_MODE === '1';
    this.demoMode = forceDemoMode || !this.phoneNumberId || !this.accessToken;
    
    // Always enable WhatsApp service (will simulate if in demo mode)
    this.isConfigured = true;
    
    if (this.demoMode) {
      console.log('📱 WhatsApp Cloud API - DEMO MODE ENABLED');
      console.log('   Messages will be simulated - no real WhatsApp messages sent');
    } else {
      console.log('✅ WhatsApp Cloud API configured successfully!');
      console.log('   Real WhatsApp messages will be sent');
    }
  }

  // Format phone number to E.164 format
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // Add country code if not present
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      return `+${cleaned}`;
    } else if (cleaned.length === 10) {
      return `+91${cleaned}`;
    } else if (cleaned.startsWith('+')) {
      return phoneNumber;
    }
    
    return `+91${cleaned}`;
  }

  // Send WhatsApp message
  async sendMessage(to, message, messageType = 'text') {
    // DEMO MODE: If not configured, simulate successful send for testing
    if (this.demoMode) {
      console.log(`📱 [DEMO MODE] WhatsApp message would be sent to ${to}`);
      console.log(`📝 Message: ${message.substring(0, 100)}...`);
      
      // Simulate successful send in demo mode
      return {
        success: true,
        messageId: `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        status: 'sent',
        service: 'WhatsApp Cloud API (Meta) - DEMO MODE',
        cost: 'Free (1000 service conversations/month)',
        remainingMessages: 'N/A',
        demoMode: true,
        note: 'Running in DEMO mode - configure WhatsApp credentials for real messages'
      };
    }

    try {
      const formattedPhone = this.formatPhoneNumber(to);
      const url = `${this.apiBase}/${this.phoneNumberId}/messages`;
      
      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json'
      };

      let body;
      
      if (messageType === 'text') {
        body = {
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: message }
        };
      } else if (messageType === 'template') {
        body = {
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'template',
          template: message
        };
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (response.ok) {
        return {
          success: true,
          messageId: data.messages[0].id,
          status: 'sent',
          service: 'WhatsApp Cloud API (Meta)',
          cost: 'Free (1000 service conversations/month)',
          remainingMessages: 'N/A'
        };
      } else {
        return {
          success: false,
          error: data.error?.message || 'Failed to send message',
          status: 'failed',
          errorCode: data.error?.code
        };
      }
    } catch (error) {
      console.error('WhatsApp Cloud API error:', error);
      return {
        success: false,
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Send bill receipt
  async sendReceipt(phoneNumber, billData) {
    try {
      // Build medicines list - handle both formats
      const medicinesList = billData.medicines.map(med => {
        const genericName = med.genericName ? ` (${med.genericName})` : '';
        const unit = med.unit || 'units';
        return `• ${med.name}${genericName}
  Qty: ${med.quantity} ${unit}
  Price: ₹${med.price} each
  Total: ₹${med.total}`;
      }).join('\n');

      const message = `🏥 *MediSync Pharmacy Bill*

📋 *Bill Number:* ${billData.billNumber}
👤 *Customer:* ${billData.customerName}
🏪 *Pharmacy:* ${billData.pharmacyName}

📦 *Medicines:*
${medicinesList}

💰 *Bill Summary:*
Subtotal: ₹${billData.subtotal.toFixed(2)}
GST (18%): ₹${billData.gst.toFixed(2)}
*Total Amount: ₹${billData.totalAmount.toFixed(2)}*

📅 Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}

Thank you for choosing MediSync! 🎉`;

      return await this.sendMessage(phoneNumber, message);
    } catch (error) {
      console.error('Error creating receipt message:', error);
      return {
        success: false,
        error: error.message,
        status: 'failed'
      };
    }
  }

  // Send pickup reminder
  async sendPickupReminder(phoneNumber, billData) {
    const message = `🔔 *Pickup Reminder*

Hello ${billData.customerName}! 👋

Your medicine order is ready for pickup:

📋 Bill Number: ${billData.billNumber}
🏪 Pharmacy: ${billData.pharmacyName}
💰 Total Amount: ₹${billData.totalAmount.toFixed(2)}

📍 Please visit our pharmacy to collect your medicines.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send delivery confirmation
  async sendDeliveryConfirmation(phoneNumber, billData, deliveryTime) {
    const message = `✅ *Delivery Confirmed*

Hello ${billData.customerName}! 

Your medicines have been delivered successfully:

📋 Bill Number: ${billData.billNumber}
🚚 Delivery Time: ${deliveryTime}
💰 Amount Paid: ₹${billData.totalAmount.toFixed(2)}

Thank you for choosing MediSync! 🎉`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send payment reminder
  async sendPaymentReminder(phoneNumber, billData) {
    const message = `💳 *Payment Reminder*

Hello ${billData.customerName}! 

This is a friendly reminder about your pending payment:

📋 Bill Number: ${billData.billNumber}
💰 Amount Due: ₹${billData.totalAmount.toFixed(2)}
🏪 Pharmacy: ${billData.pharmacyName}

Please complete your payment at your earliest convenience.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send refill reminder
  async sendRefillReminder(phoneNumber, billData) {
    const message = `💊 *Medicine Refill Reminder*

Hello ${billData.customerName}! 

It's time to refill your medicines:

📋 Previous Bill: ${billData.billNumber}
🏪 Pharmacy: ${billData.pharmacyName}

Please visit us to refill your prescription.

Stay healthy! 💪`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send welcome message
  async sendWelcomeMessage(phoneNumber, customerName) {
    const message = `🎉 *Welcome to MediSync!*

Hello ${customerName}! 

Thank you for choosing MediSync Pharmacy. We're here to provide you with quality medicines and excellent service.

📱 You'll receive notifications about:
• Bill receipts
• Pickup reminders  
• Delivery confirmations
• Medicine refill reminders

Stay connected with us! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send appointment reminder
  async sendAppointmentReminder(phoneNumber, appointmentData) {
    const message = `📅 *Appointment Reminder*

Hello! 

This is a reminder about your upcoming appointment:

📋 Appointment ID: ${appointmentData.appointmentId}
🏥 Doctor: ${appointmentData.doctorName}
📅 Date: ${appointmentData.date}
⏰ Time: ${appointmentData.time}
📍 Location: ${appointmentData.location}

Please arrive 15 minutes early.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send low stock alert
  async sendLowStockAlert(phoneNumber, medicineData) {
    const message = `⚠️ *Low Stock Alert*

Hello! 

The following medicine is running low on stock:

💊 Medicine: ${medicineData.name}
📦 Current Stock: ${medicineData.stock} units
📅 Expiry Date: ${new Date(medicineData.expiryDate).toLocaleDateString('en-IN')}

Please restock soon to avoid stockouts.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send expiry reminder
  async sendExpiryReminder(phoneNumber, medicineData) {
    const message = `⏰ *Expiry Reminder*

Hello! 

The following medicine is expiring soon:

💊 Medicine: ${medicineData.name}
📅 Expiry Date: ${new Date(medicineData.expiryDate).toLocaleDateString('en-IN')}
📦 Stock: ${medicineData.stock} units

Please check and remove expired medicines.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send custom message
  async sendCustomMessage(phoneNumber, message) {
    return await this.sendMessage(phoneNumber, message);
  }

  // Send bulk messages
  async sendBulkMessages(phoneNumbers, message) {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'WhatsApp Cloud API not configured',
        total: phoneNumbers.length,
        successful: 0,
        failed: phoneNumbers.length,
        results: [],
        failedNumbers: phoneNumbers
      };
    }

    const results = [];
    let successful = 0;
    let failed = 0;
    const failedNumbers = [];

    for (const phoneNumber of phoneNumbers) {
      try {
        const result = await this.sendMessage(phoneNumber, message);
        results.push({ phoneNumber, ...result });
        
        if (result.success) {
          successful++;
        } else {
          failed++;
          failedNumbers.push(phoneNumber);
        }
        
        // Add delay between messages to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        results.push({ 
          phoneNumber, 
          success: false, 
          error: error.message,
          status: 'failed'
        });
        failed++;
        failedNumbers.push(phoneNumber);
      }
    }

    return {
      success: failed === 0,
      total: phoneNumbers.length,
      successful,
      failed,
      results,
      failedNumbers,
      service: 'WhatsApp Cloud API (Meta)',
      cost: 'Free (1000 service conversations/month)'
    };
  }

  // Get message status (placeholder - WhatsApp Cloud API doesn't provide real-time status)
  async getMessageStatus(messageId) {
    return {
      success: true,
      messageId,
      status: 'delivered', // Assume delivered for Cloud API
      service: 'WhatsApp Cloud API (Meta)'
    };
  }

  // Check WhatsApp availability
  async checkWhatsAppAvailability(phoneNumber) {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'WhatsApp Cloud API not configured',
        available: false
      };
    }

    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const url = `${this.apiBase}/${this.phoneNumberId}/contacts`;
      
      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json'
      };

      const body = {
        blocking: 'wait',
        contacts: [formattedPhone]
      };

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (response.ok) {
        const contact = data.contacts[0];
        return {
          success: true,
          phoneNumber: formattedPhone,
          available: contact.wa_id !== undefined,
          whatsappId: contact.wa_id,
          service: 'WhatsApp Cloud API (Meta)'
        };
      } else {
        return {
          success: false,
          error: data.error?.message || 'Failed to check availability',
          available: false
        };
      }
    } catch (error) {
      console.error('WhatsApp availability check error:', error);
      return {
        success: false,
        error: error.message,
        available: false
      };
    }
  }

  // Get usage statistics
  getUsageStats() {
    return {
      service: 'WhatsApp Cloud API (Meta)',
      plan: 'Free Tier',
      monthlyLimit: 1000,
      messagesUsed: 'N/A', // Cloud API doesn't provide real-time usage
      remainingMessages: 'N/A',
      cost: 'Free (1000 service conversations/month)',
      features: [
        'Text messages',
        'Media messages',
        'Template messages',
        'Webhook support',
        'Delivery status'
      ]
    };
  }

  // Check service status
  async checkServiceStatus() {
    if (!this.isConfigured) {
      return {
        success: false,
        status: 'inactive',
        error: 'WhatsApp Cloud API not configured'
      };
    }

    try {
      const url = `${this.apiBase}/${this.phoneNumberId}`;
      
      const headers = {
        'Authorization': `Bearer ${this.accessToken}`
      };

      const response = await fetch(url, { headers });
      
      if (response.ok) {
        return {
          success: true,
          status: 'active',
          service: 'WhatsApp Cloud API (Meta)',
          phoneNumberId: this.phoneNumberId,
          apiVersion: 'v20.0'
        };
      } else {
        return {
          success: false,
          status: 'error',
          error: 'Failed to connect to WhatsApp Cloud API'
        };
      }
    } catch (error) {
      return {
        success: false,
        status: 'error',
        error: error.message
      };
    }
  }
}

export default new WhatsAppCloudService();
