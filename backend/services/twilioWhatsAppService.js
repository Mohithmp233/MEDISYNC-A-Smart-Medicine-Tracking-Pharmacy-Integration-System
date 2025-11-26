import twilio from 'twilio';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

class TwilioWhatsAppService {
  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_WHATSAPP_FROM;
    
    // Check if Twilio is configured
    this.isConfigured = !!(this.accountSid && this.authToken && this.fromNumber);
    
    if (this.isConfigured) {
      this.client = twilio(this.accountSid, this.authToken);
      console.log('✅ Twilio WhatsApp Service initialized!');
      console.log('   Real WhatsApp messages will be sent via Twilio');
    } else {
      console.log('📱 Twilio WhatsApp Service - Not configured');
      console.log('   Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM in .env');
    }
  }

  // Format phone number to E.164 format
  formatPhoneNumber(phoneNumber) {
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    if (cleaned.length === 10) {
      return `+91${cleaned}`;
    } else if (cleaned.startsWith('91') && cleaned.length === 12) {
      return `+${cleaned}`;
    } else if (!phoneNumber.startsWith('+')) {
      return `+${cleaned}`;
    }
    
    return phoneNumber;
  }

  // Send WhatsApp message
  async sendMessage(to, message) {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'Twilio WhatsApp not configured',
        status: 'failed'
      };
    }

    try {
      const formattedPhone = this.formatPhoneNumber(to);
      
      const result = await this.client.messages.create({
        from: `whatsapp:${this.fromNumber}`,
        to: `whatsapp:${formattedPhone}`,
        body: message
      });

      console.log(`✅ WhatsApp sent to ${formattedPhone} - SID: ${result.sid}`);

      return {
        success: true,
        messageId: result.sid,
        status: 'sent',
        service: 'Twilio WhatsApp',
        cost: 'Free (Sandbox)',
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Twilio WhatsApp error:', error.message);
      return {
        success: false,
        error: error.message,
        status: 'failed',
        service: 'Twilio WhatsApp'
      };
    }
  }

  // Send bill receipt
  async sendReceipt(phoneNumber, billData) {
    const medicinesList = billData.medicines.map(med => {
      const genericName = med.genericName ? ` (${med.genericName})` : '';
      return `• ${med.name}${genericName} - Qty: ${med.quantity} - ₹${med.total}`;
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
*Total: ₹${billData.totalAmount.toFixed(2)}*

📅 Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}

Thank you for choosing MediSync! 🎉`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send pickup reminder
  async sendPickupReminder(phoneNumber, billData) {
    const message = `🔔 *Pickup Reminder*

Hello ${billData.customerName}! 👋

Your medicine order is ready for pickup:

📋 Bill Number: ${billData.billNumber}
🏪 Pharmacy: ${billData.pharmacyName}
💰 Total: ₹${billData.totalAmount.toFixed(2)}

Please visit us to collect your medicines.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send delivery confirmation
  async sendDeliveryConfirmation(phoneNumber, billData) {
    const message = `✅ *Delivery Confirmed*

Hello ${billData.customerName}! 

Your medicines have been delivered successfully:

📋 Bill Number: ${billData.billNumber}
💰 Amount: ₹${billData.totalAmount.toFixed(2)}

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

Please complete your payment at your earliest convenience.

Thank you! 🙏`;

    return await this.sendMessage(phoneNumber, message);
  }

  // Send custom message
  async sendCustomMessage(phoneNumber, message) {
    return await this.sendMessage(phoneNumber, message);
  }

  // Get service status
  getServiceStatus() {
    return {
      service: 'Twilio WhatsApp',
      configured: this.isConfigured,
      status: this.isConfigured ? 'active' : 'inactive',
      type: 'Sandbox',
      cost: 'Free'
    };
  }
}

export default new TwilioWhatsAppService();
