// Mtalkz Configuration for FREE SMS functionality
// Get 50,000 FREE credits at: https://mtalkz.com/developer-tools/sms-api-for-developer/
export const mtalkzConfig = {
  // Get these credentials from Mtalkz (FREE)
  // https://mtalkz.com/developer-tools/sms-api-for-developer/
  apiKey: process.env.MTALKZ_API_KEY,
  senderId: process.env.MTALKZ_SENDER_ID || 'PHARMA',
  
  // Check if Mtalkz is properly configured
  isConfigured: () => {
    return !!(process.env.MTALKZ_API_KEY);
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
  }
};

// Instructions for setting up Mtalkz (COMPLETELY FREE):
/*
🎉 MTALKZ - 50,000 FREE CREDITS! 🎉

1. Sign up for FREE at: https://mtalkz.com/developer-tools/sms-api-for-developer/
2. Get your FREE API key (no credit card required)
3. Add this environment variable to your .env file:

MTALKZ_API_KEY=your_free_api_key_here
MTALKZ_SENDER_ID=your_sender_id_here (optional, defaults to PHARMA)

4. You get 50,000 FREE credits for:
   - SMS messages
   - WhatsApp messages  
   - RCS messages
   - No expiration date
   - No hidden fees

5. Perfect for pharmacy businesses in India
6. Supports all Indian mobile numbers
7. 24/7 customer support included

This is MUCH better than Twilio's limited trial!
*/
