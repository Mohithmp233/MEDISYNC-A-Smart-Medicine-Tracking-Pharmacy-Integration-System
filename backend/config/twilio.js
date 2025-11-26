// Twilio Configuration for SMS functionality
export const twilioConfig = {
  // Get these credentials from Twilio Console
  // https://console.twilio.com/
  accountSid: process.env.TWILIO_ACCOUNT_SID,
  authToken: process.env.TWILIO_AUTH_TOKEN,
  phoneNumber: process.env.TWILIO_PHONE_NUMBER,
  
  // Check if Twilio is properly configured
  isConfigured: () => {
    return !!(process.env.TWILIO_ACCOUNT_SID && 
              process.env.TWILIO_AUTH_TOKEN && 
              process.env.TWILIO_PHONE_NUMBER);
  },
  
  // SMS message templates with enhanced formatting
  templates: {
    receipt: (billData) => `🏥 *${billData.pharmacyName}* - Medicine Receipt

📋 Bill #: ${billData.billNumber}
📅 Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}
⏰ Time: ${new Date(billData.createdAt).toLocaleTimeString('en-IN')}
👤 Customer: ${billData.customerName}

💊 *Medicines Purchased:*
${billData.medicines.map(med => 
  `• ${med.name} (${med.quantity} ${med.unit}) - ₹${(med.price * med.quantity).toFixed(2)}`
).join('\n')}

💰 *Bill Summary:*
   Subtotal: ₹${billData.subtotal.toFixed(2)}
   GST (18%): ₹${billData.gst.toFixed(2)}
   💵 Total: ₹${billData.totalAmount.toFixed(2)}

💳 Payment: ${billData.paymentMethod.toUpperCase()}

📱 *Thank you for choosing us!*
💊 Keep your medicines in a cool, dry place
⏰ Take medicines as prescribed by your doctor

Reply STOP to unsubscribe from SMS receipts.`,

    reminder: (medicineName, expiryDate) => `🏥 *Medicine Expiry Reminder*

⚠️ *${medicineName}* expires on ${new Date(expiryDate).toLocaleDateString('en-IN')}

Please check your medicine stock and dispose of expired medicines safely.

Reply STOP to unsubscribe from reminders.`,

    lowStock: (medicineName, currentStock) => `🏥 *Low Stock Alert*

📦 *${medicineName}* is running low on stock.

Current stock: ${currentStock} units

Please reorder soon to avoid stockouts.

Reply STOP to unsubscribe from alerts.`,

    pickupReminder: (billData) => `🏥 *${billData.pharmacyName}* - Pickup Reminder

📋 Bill #: ${billData.billNumber}
💊 Your medicines are ready for pickup!

📅 Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}
⏰ Time: ${new Date(billData.createdAt).toLocaleTimeString('en-IN')}

💰 Total Amount: ₹${billData.totalAmount.toFixed(2)}

📍 Please visit our pharmacy to collect your medicines.

Reply STOP to unsubscribe from reminders.`,

    deliveryConfirmation: (billData, deliveryTime) => `🏥 *${billData.pharmacyName}* - Delivery Confirmation

📋 Bill #: ${billData.billNumber}
🚚 Your medicines have been delivered!

📅 Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}
⏰ Delivery Time: ${deliveryTime}

💊 Total Items: ${billData.medicines.length}
💰 Amount Paid: ₹${billData.totalAmount.toFixed(2)}

✅ Please confirm receipt and check all items.

Reply STOP to unsubscribe from notifications.`,

    refillReminder: (medicineName, lastPurchaseDate) => `🏥 *Medicine Refill Reminder*

💊 *${medicineName}* Refill Due

📅 Last Purchase: ${new Date(lastPurchaseDate).toLocaleDateString('en-IN')}

It's time to refill your prescription. Please visit our pharmacy or call us to place your order.

Reply STOP to unsubscribe from reminders.`,

    welcome: (customerName) => `🏥 *Welcome to MediSync Pharmacy!*

👋 Hello ${customerName},

Thank you for choosing us for your healthcare needs!

💊 We offer:
• Wide range of medicines
• Professional consultation
• Home delivery service
• 24/7 customer support

📞 Call us: +91-XXXXXXXXXX
🌐 Visit: www.medisync.com

Reply STOP to unsubscribe from promotional messages.`,

    appointment: (customerName, appointmentDate, doctorName) => `🏥 *Appointment Reminder*

👤 ${customerName},
📅 Your appointment is scheduled for: ${new Date(appointmentDate).toLocaleDateString('en-IN')}
⏰ Time: ${new Date(appointmentDate).toLocaleTimeString('en-IN')}
👨‍⚕️ Doctor: Dr. ${doctorName}

📍 Location: MediSync Pharmacy
📞 Contact: +91-XXXXXXXXXX

Please arrive 10 minutes before your appointment time.

Reply STOP to unsubscribe from reminders.`
  },

  // SMS delivery status tracking
  deliveryStatus: {
    PENDING: 'pending',
    SENT: 'sent',
    DELIVERED: 'delivered',
    FAILED: 'failed',
    UNDELIVERED: 'undelivered'
  },

  // Rate limiting for SMS (to prevent spam)
  rateLimit: {
    maxSMSPerHour: 100,
    maxSMSPerDay: 1000
  },

  // Webhook configuration
  webhook: {
    statusCallback: process.env.BASE_URL ? 
      `${process.env.BASE_URL}/api/billing/sms-status` : 
      'http://localhost:5000/api/billing/sms-status',
    statusCallbackEvent: ['delivered', 'failed', 'undelivered']
  }
};

// Instructions for setting up Twilio:
/*
🎯 TWILIO SMS SETUP GUIDE 🎯

1. Sign up for FREE at: https://console.twilio.com/
2. Get your FREE trial credentials:
   - Account SID
   - Auth Token
   - Trial Phone Number

3. Add these environment variables to your .env file:

TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=your_twilio_phone_number_here

4. Verify your phone numbers in Twilio Console (required for trial)

5. Test your setup with: node test-twilio.js

🎉 You get FREE trial credits to start with!
*/
