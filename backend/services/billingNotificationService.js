// Billing Notification Service - Formats bills with medicine doses

/**
 * Format bill for SMS notification with medicine doses
 */
export function formatBillForSMS(billData) {
  const { billNumber, customerName, medicines, subtotal, gst, totalAmount, paymentType } = billData;

  let message = `🏥 MediSync Pharmacy Bill\n`;
  message += `Bill #: ${billNumber}\n`;
  message += `Customer: ${customerName}\n\n`;
  message += `💊 Medicines:\n`;

  medicines.forEach((med, index) => {
    message += `${index + 1}. ${med.name}\n`;
    message += `   Dose: ${med.dose || '1-1-1'}\n`;
    message += `   Qty: ${med.quantity} x ₹${med.price} = ₹${med.total}\n`;
  });

  message += `\n💰 Billing:\n`;
  message += `Subtotal: ₹${subtotal.toFixed(2)}\n`;
  message += `GST (18%): ₹${gst.toFixed(2)}\n`;
  message += `Total: ₹${totalAmount.toFixed(2)}\n`;
  message += `Payment: ${paymentType || 'Cash'}\n\n`;
  message += `Thank you for shopping with us!`;

  return message;
}

/**
 * Format bill for WhatsApp notification with medicine doses
 */
export function formatBillForWhatsApp(billData) {
  const { billNumber, customerName, medicines, subtotal, gst, totalAmount, paymentType, pharmacyName } = billData;

  let message = `🏥 *MediSync Pharmacy Bill*\n\n`;
  message += `*Bill Number:* ${billNumber}\n`;
  message += `*Customer:* ${customerName}\n`;
  message += `*Pharmacy:* ${pharmacyName}\n\n`;
  message += `*💊 Medicines & Doses:*\n`;

  medicines.forEach((med, index) => {
    message += `${index + 1}. *${med.name}*\n`;
    message += `   📋 Dose: *${med.dose || '1-1-1'}*\n`;
    message += `   📦 Quantity: ${med.quantity}\n`;
    message += `   💵 Price: ₹${med.price} each\n`;
    message += `   💰 Total: ₹${med.total}\n\n`;
  });

  message += `*📊 Billing Summary:*\n`;
  message += `Subtotal: ₹${subtotal.toFixed(2)}\n`;
  message += `GST (18%): ₹${gst.toFixed(2)}\n`;
  message += `*Total Amount: ₹${totalAmount.toFixed(2)}*\n\n`;
  message += `*💳 Payment Type:* ${paymentType || 'Cash'}\n\n`;
  message += `Thank you for shopping with us! 🙏\n`;
  message += `For any queries, contact us.`;

  return message;
}

/**
 * Format bill for email notification with medicine doses
 */
export function formatBillForEmail(billData) {
  const { billNumber, customerName, medicines, subtotal, gst, totalAmount, paymentType, pharmacyName } = billData;

  let htmlContent = `
    <html>
      <body style="font-family: Arial, sans-serif; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h1 style="color: #2c3e50; text-align: center;">🏥 MediSync Pharmacy Bill</h1>
          
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Bill Number:</strong> ${billNumber}</p>
            <p><strong>Customer Name:</strong> ${customerName}</p>
            <p><strong>Pharmacy:</strong> ${pharmacyName}</p>
            <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          </div>

          <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">💊 Medicines & Doses</h2>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background-color: #3498db; color: white;">
                <th style="padding: 10px; text-align: left;">Medicine Name</th>
                <th style="padding: 10px; text-align: center;">Dose</th>
                <th style="padding: 10px; text-align: center;">Qty</th>
                <th style="padding: 10px; text-align: right;">Price</th>
                <th style="padding: 10px; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
  `;

  medicines.forEach((med) => {
    htmlContent += `
              <tr style="border-bottom: 1px solid #ddd;">
                <td style="padding: 10px;">${med.name}</td>
                <td style="padding: 10px; text-align: center;"><strong>${med.dose || '1-1-1'}</strong></td>
                <td style="padding: 10px; text-align: center;">${med.quantity}</td>
                <td style="padding: 10px; text-align: right;">₹${med.price.toFixed(2)}</td>
                <td style="padding: 10px; text-align: right;">₹${med.total.toFixed(2)}</td>
              </tr>
    `;
  });

  htmlContent += `
            </tbody>
          </table>

          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #2c3e50;">📊 Billing Summary</h3>
            <p style="display: flex; justify-content: space-between;">
              <span>Subtotal:</span>
              <strong>₹${subtotal.toFixed(2)}</strong>
            </p>
            <p style="display: flex; justify-content: space-between;">
              <span>GST (18%):</span>
              <strong>₹${gst.toFixed(2)}</strong>
            </p>
            <p style="display: flex; justify-content: space-between; font-size: 18px; color: #27ae60;">
              <span>Total Amount:</span>
              <strong>₹${totalAmount.toFixed(2)}</strong>
            </p>
            <p style="display: flex; justify-content: space-between;">
              <span>Payment Type:</span>
              <strong>${paymentType || 'Cash'}</strong>
            </p>
          </div>

          <div style="background-color: #e8f5e9; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;">
            <p style="color: #27ae60; font-size: 16px;">✅ Thank you for shopping with us!</p>
            <p style="color: #666; font-size: 12px;">For any queries, please contact us.</p>
          </div>

          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="text-align: center; color: #999; font-size: 12px;">
            This is an automated bill. Please keep it for your records.
          </p>
        </div>
      </body>
    </html>
  `;

  return htmlContent;
}

/**
 * Format bill for display in cart/UI
 */
export function formatBillForDisplay(billData) {
  return {
    billNumber: billData.billNumber,
    customerName: billData.customerName,
    customerPhone: billData.customerPhone,
    pharmacyName: billData.pharmacyName,
    medicines: billData.medicines.map(med => ({
      name: med.name,
      dose: med.dose || '1-1-1',
      quantity: med.quantity,
      price: med.price,
      total: med.total
    })),
    billing: {
      subtotal: billData.subtotal,
      gst: billData.gst,
      totalAmount: billData.totalAmount
    },
    paymentType: billData.paymentType || 'Cash',
    createdAt: billData.createdAt
  };
}

/**
 * Create notification message with all details
 */
export function createNotificationMessage(billData, type = 'whatsapp') {
  switch (type) {
    case 'sms':
      return formatBillForSMS(billData);
    case 'whatsapp':
      return formatBillForWhatsApp(billData);
    case 'email':
      return formatBillForEmail(billData);
    case 'display':
      return formatBillForDisplay(billData);
    default:
      return formatBillForWhatsApp(billData);
  }
}

export default {
  formatBillForSMS,
  formatBillForWhatsApp,
  formatBillForEmail,
  formatBillForDisplay,
  createNotificationMessage
};
