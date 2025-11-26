// WhatsApp Configuration for Twilio
export default {
  // Twilio WhatsApp credentials
  accountSid: process.env.TWILIO_ACCOUNT_SID,
  authToken: process.env.TWILIO_AUTH_TOKEN,
  whatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886', // Default sandbox number
  
  // WhatsApp message templates
  templates: {
    // Bill receipt template
    receipt: (billData) => `🏥 *MediSync Pharmacy - Bill Receipt*

📋 *Bill Number:* ${billData.billNumber}
👤 *Customer:* ${billData.customerName}
📞 *Phone:* ${billData.customerPhone}
📅 *Date:* ${new Date(billData.createdAt).toLocaleDateString('en-IN')}

💊 *Medicines:*
${billData.medicines.map(med => `• ${med.name} - ${med.quantity} x ₹${med.price} = ₹${med.total}`).join('\n')}

💰 *Subtotal:* ₹${billData.subtotal}
🏥 *GST (18%):* ₹${billData.gst}
💳 *Total Amount:* ₹${billData.totalAmount}

💳 *Payment Status:* ${billData.paymentStatus}
📝 *Notes:* ${billData.notes || 'No additional notes'}

Thank you for choosing MediSync Pharmacy! 🏥✨`,

    // Pickup reminder template
    pickupReminder: (billData) => `🔔 *MediSync Pharmacy - Pickup Reminder*

Dear ${billData.customerName},

Your medicine order is ready for pickup!

📋 *Bill Number:* ${billData.billNumber}
💰 *Total Amount:* ₹${billData.totalAmount}
📍 *Pharmacy Location:* ${billData.pharmacyName || 'MediSync Pharmacy'}

⏰ *Please collect within 24 hours*

For any queries, contact us at ${billData.pharmacyPhone || '+91-XXXXXXXXXX'}

Thank you! 🏥`,

    // Delivery confirmation template
    deliveryConfirmation: (billData, deliveryTime) => `✅ *MediSync Pharmacy - Delivery Confirmation*

Dear ${billData.customerName},

Your medicine order has been successfully delivered!

📋 *Bill Number:* ${billData.billNumber}
🚚 *Delivered At:* ${deliveryTime}
💰 *Amount Paid:* ₹${billData.totalAmount}

💊 *Medicines Delivered:*
${billData.medicines.map(med => `• ${med.name} - ${med.quantity} units`).join('\n')}

📝 *Instructions:* Please follow the dosage instructions provided with your medicines.

Thank you for choosing MediSync Pharmacy! 🏥✨`,

    // Payment reminder template
    paymentReminder: (billData) => `💳 *MediSync Pharmacy - Payment Reminder*

Dear ${billData.customerName},

This is a friendly reminder about your pending payment.

📋 *Bill Number:* ${billData.billNumber}
💰 *Pending Amount:* ₹${billData.totalAmount}
📅 *Due Date:* ${new Date(billData.dueDate || Date.now() + 7*24*60*60*1000).toLocaleDateString('en-IN')}

💳 *Payment Methods:*
• Cash at Pharmacy
• UPI: ${billData.upiId || 'medi-sync@upi'}
• Card Payment

Please complete your payment to avoid any delays.

Thank you! 🏥`,

    // Refill reminder template
    refillReminder: (billData) => `🔄 *MediSync Pharmacy - Refill Reminder*

Dear ${billData.customerName},

It's time to refill your medicines!

💊 *Medicines Due for Refill:*
${billData.medicines.map(med => `• ${med.name} - Last refill: ${med.lastRefillDate || 'N/A'}`).join('\n')}

📅 *Recommended Refill Date:* ${new Date().toLocaleDateString('en-IN')}

💳 *Quick Refill Options:*
• Reply "REFILL" to order
• Call us: ${billData.pharmacyPhone || '+91-XXXXXXXXXX'}
• Visit our pharmacy

Stay healthy! 🏥💊`,

    // Welcome message template
    welcome: (customerData) => `🎉 *Welcome to MediSync Pharmacy!*

Dear ${customerData.name},

Thank you for registering with MediSync Pharmacy!

🏥 *Your Account Details:*
📞 *Phone:* ${customerData.phone}
👤 *Customer ID:* ${customerData.customerId}

💊 *Services Available:*
• Medicine Delivery
• Bill Notifications
• Refill Reminders
• Health Consultations

📱 *Quick Commands:*
• "BILL" - Check recent bills
• "REFILL" - Request medicine refill
• "HELP" - Get assistance

Welcome to better healthcare! 🏥✨`,

    // Appointment reminder template
    appointment: (appointmentData) => `📅 *MediSync Pharmacy - Appointment Reminder*

Dear ${appointmentData.customerName},

This is a reminder for your upcoming appointment.

📅 *Date:* ${new Date(appointmentData.appointmentDate).toLocaleDateString('en-IN')}
⏰ *Time:* ${appointmentData.appointmentTime}
👨‍⚕️ *Doctor:* ${appointmentData.doctorName}
🏥 *Location:* ${appointmentData.location || 'MediSync Pharmacy'}

📝 *Purpose:* ${appointmentData.purpose || 'General Consultation'}

Please arrive 10 minutes before your scheduled time.

Thank you! 🏥`,

    // Low stock alert template
    lowStock: (medicineData) => `⚠️ *MediSync Pharmacy - Low Stock Alert*

Dear ${medicineData.customerName},

Some of your regular medicines are running low on stock.

💊 *Medicines with Low Stock:*
${medicineData.medicines.map(med => `• ${med.name} - Available: ${med.availableQuantity} units`).join('\n')}

🔄 *Recommended Action:*
• Order refill now to avoid stockout
• Contact us for alternatives

📞 *Contact:* ${medicineData.pharmacyPhone || '+91-XXXXXXXXXX'}

Thank you! 🏥`,

    // Expiry reminder template
    expiryReminder: (medicineData) => `⏰ *MediSync Pharmacy - Medicine Expiry Reminder*

Dear ${medicineData.customerName},

Some of your medicines are approaching expiry.

💊 *Medicines Expiring Soon:*
${medicineData.medicines.map(med => `• ${med.name} - Expires: ${med.expiryDate}`).join('\n')}

⚠️ *Important:*
• Please check expiry dates before consumption
• Dispose expired medicines safely
• Contact us for replacements

🏥 *Safety First!*`
  },

  // Delivery status constants
  deliveryStatus: {
    SENT: 'sent',
    DELIVERED: 'delivered',
    READ: 'read',
    FAILED: 'failed',
    UNDELIVERED: 'undelivered'
  },

  // Rate limits
  rateLimits: {
    messagesPerMinute: 30,
    messagesPerHour: 1000,
    messagesPerDay: 10000
  },

  // Webhook configuration
  webhook: {
    statusCallback: process.env.WHATSAPP_STATUS_CALLBACK_URL || 'http://localhost:5000/api/billing/whatsapp-status',
    statusCallbackEvent: ['sent', 'delivered', 'read', 'failed', 'undelivered']
  },

  // Message formatting options
  formatting: {
    maxLength: 4096, // WhatsApp message limit
    supportMedia: true,
    supportTemplates: true,
    supportInteractive: true
  }
};
