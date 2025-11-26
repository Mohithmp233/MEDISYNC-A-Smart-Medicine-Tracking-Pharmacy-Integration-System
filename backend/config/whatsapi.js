// WhatsApi.dev Free WhatsApp API Configuration
export default {
  // WhatsApi.dev credentials
  apiKey: process.env.WHATSAPI_API_KEY,
  instanceId: process.env.WHATSAPI_INSTANCE_ID,
  baseUrl: 'https://api.whatsapi.dev',
  
  // Message templates for pharmacy notifications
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

  // API endpoints
  endpoints: {
    sendMessage: '/send-message',
    sendBulk: '/send-bulk',
    getStatus: '/get-status',
    getMessages: '/get-messages',
    getContacts: '/get-contacts'
  },

  // Rate limits (free plan)
  rateLimits: {
    messagesPerDay: 250,
    messagesPerMinute: 10,
    bulkMessagesPerDay: 50
  },

  // Message types supported
  messageTypes: {
    TEXT: 'text',
    IMAGE: 'image',
    DOCUMENT: 'document',
    AUDIO: 'audio',
    VIDEO: 'video',
    LOCATION: 'location',
    CONTACT: 'contact'
  },

  // Delivery status constants
  deliveryStatus: {
    SENT: 'sent',
    DELIVERED: 'delivered',
    READ: 'read',
    FAILED: 'failed',
    PENDING: 'pending'
  },

  // Webhook configuration
  webhook: {
    enabled: true,
    url: process.env.WHATSAPI_WEBHOOK_URL || 'http://localhost:5000/api/billing/whatsapi-webhook',
    events: ['message', 'status', 'contact']
  },

  // Error codes and messages
  errorCodes: {
    INVALID_PHONE: 'Invalid phone number format',
    RATE_LIMIT: 'Daily message limit reached (250 messages)',
    UNAUTHORIZED: 'Invalid API key or instance ID',
    QUOTA_EXCEEDED: 'Free plan quota exceeded',
    NETWORK_ERROR: 'Network connection error',
    INVALID_MESSAGE: 'Message format is invalid'
  }
};
