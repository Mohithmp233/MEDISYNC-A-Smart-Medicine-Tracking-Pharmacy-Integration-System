/**
 * Email Service - Handles email sending and storage
 * Stores all emails in MongoDB for tracking and history
 */

class EmailService {
  constructor() {
    this.emailsStored = 0;
    this.emailsFailed = 0;
  }

  /**
   * Format bill data into email HTML content
   */
  formatBillEmailHTML(billData) {
    const medicines = billData.medicines
      .map(
        (med) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${med.name}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${med.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${med.price.toFixed(2)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${med.total.toFixed(2)}</td>
      </tr>
    `
      )
      .join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2563eb; color: white; padding: 20px; border-radius: 5px 5px 0 0; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { background-color: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
        .bill-info { margin-bottom: 20px; }
        .bill-info p { margin: 5px 0; }
        .bill-info strong { color: #2563eb; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        table th { background-color: #2563eb; color: white; padding: 10px; text-align: left; }
        .totals { margin-top: 20px; padding-top: 20px; border-top: 2px solid #2563eb; }
        .total-row { display: flex; justify-content: space-between; margin: 10px 0; font-size: 16px; }
        .total-amount { font-size: 20px; font-weight: bold; color: #2563eb; }
        .footer { background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 5px 5px; }
        .thank-you { color: #2563eb; font-weight: bold; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏥 ${billData.pharmacyName}</h1>
          <p>Medicine Purchase Receipt</p>
        </div>
        
        <div class="content">
          <div class="bill-info">
            <p><strong>Bill Number:</strong> ${billData.billNumber}</p>
            <p><strong>Date:</strong> ${new Date(billData.createdAt).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</p>
            <p><strong>Customer Name:</strong> ${billData.customerName}</p>
            <p><strong>Phone:</strong> ${billData.customerPhone}</p>
          </div>

          <h3 style="color: #2563eb; margin-top: 20px;">Medicines Purchased</h3>
          <table>
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th style="text-align: center;">Quantity</th>
                <th style="text-align: right;">Unit Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${medicines}
            </tbody>
          </table>

          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>₹${billData.subtotal.toFixed(2)}</span>
            </div>
            <div class="total-row">
              <span>GST (18%):</span>
              <span>₹${billData.gst.toFixed(2)}</span>
            </div>
            <div class="total-row total-amount">
              <span>Total Amount:</span>
              <span>₹${billData.totalAmount.toFixed(2)}</span>
            </div>
            <div class="total-row">
              <span>Payment Method:</span>
              <span style="text-transform: uppercase;">${billData.paymentMethod || 'CASH'}</span>
            </div>
          </div>

          ${billData.notes ? `<p style="margin-top: 20px; padding: 10px; background-color: #fff3cd; border-left: 4px solid #ffc107;"><strong>Notes:</strong> ${billData.notes}</p>` : ''}

          <p class="thank-you">Thank you for your purchase! 💊</p>
        </div>

        <div class="footer">
          <p>This is an automated email. Please do not reply to this email.</p>
          <p>For any queries, contact us at the pharmacy.</p>
          <p>&copy; 2025 MediSync Pharmacy. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
  }

  /**
   * Format bill data into plain text email
   */
  formatBillEmailText(billData) {
    const medicines = billData.medicines
      .map((med) => `  - ${med.name}: ${med.quantity} x ₹${med.price.toFixed(2)} = ₹${med.total.toFixed(2)}`)
      .join('\n');

    return `
🏥 ${billData.pharmacyName} - Medicine Purchase Receipt

Bill Number: ${billData.billNumber}
Date: ${new Date(billData.createdAt).toLocaleDateString('en-IN')}
Customer: ${billData.customerName}
Phone: ${billData.customerPhone}

MEDICINES PURCHASED:
${medicines}

BILL SUMMARY:
Subtotal: ₹${billData.subtotal.toFixed(2)}
GST (18%): ₹${billData.gst.toFixed(2)}
Total Amount: ₹${billData.totalAmount.toFixed(2)}

Payment Method: ${(billData.paymentMethod || 'CASH').toUpperCase()}

${billData.notes ? `Notes: ${billData.notes}` : ''}

Thank you for your purchase! 💊

---
This is an automated email. Please do not reply.
For queries, contact us at the pharmacy.
© 2025 MediSync Pharmacy
  `.trim();
  }

  /**
   * Store email in MongoDB
   */
  async storeEmailInDB(db, emailData) {
    try {
      if (!db) {
        console.warn('⚠️  Database not connected. Email will not be stored.');
        return {
          success: false,
          error: 'Database not connected',
          stored: false
        };
      }

      console.log(`📧 Attempting to store email for bill: ${emailData.billNumber}`);
      console.log(`   Recipient: ${emailData.recipientEmail}`);

      const emailRecord = {
        billId: emailData.billId,
        billNumber: emailData.billNumber,
        recipientEmail: emailData.recipientEmail,
        recipientPhone: emailData.recipientPhone,
        recipientName: emailData.recipientName,
        subject: emailData.subject,
        htmlContent: emailData.htmlContent,
        textContent: emailData.textContent,
        pharmacyId: emailData.pharmacyId,
        pharmacyName: emailData.pharmacyName,
        status: emailData.status || 'stored',
        sentAt: emailData.sentAt || new Date(),
        deliveryStatus: emailData.deliveryStatus || 'pending',
        error: emailData.error || null,
        retryCount: emailData.retryCount || 0,
        metadata: emailData.metadata || {},
        // Include inventory updates if present
        inventoryUpdates: emailData.inventoryUpdates || [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Insert email record
      const result = await db.collection('emails').insertOne(emailRecord);

      console.log(`✅ Email stored in MongoDB - ID: ${result.insertedId}`);
      console.log(`   Collection: emails`);
      console.log(`   Bill Number: ${emailData.billNumber}`);
      console.log(`   Recipient: ${emailData.recipientEmail}`);

      this.emailsStored++;

      return {
        success: true,
        emailId: result.insertedId,
        stored: true,
        message: 'Email stored successfully in database'
      };
    } catch (error) {
      console.error('❌ Failed to store email in database:', error.message);
      console.error('   Error Details:', error);
      this.emailsFailed++;

      return {
        success: false,
        error: error.message,
        stored: false
      };
    }
  }

  /**
   * Create email data object for storage
   */
  createEmailData(billData, recipientEmail, db) {
    const htmlContent = this.formatBillEmailHTML(billData);
    const textContent = this.formatBillEmailText(billData);

    return {
      billId: billData._id,
      billNumber: billData.billNumber,
      recipientEmail,
      recipientPhone: billData.customerPhone,
      recipientName: billData.customerName,
      subject: `🏥 Bill Receipt #${billData.billNumber} from ${billData.pharmacyName}`,
      htmlContent,
      textContent,
      pharmacyId: billData.pharmacyId,
      pharmacyName: billData.pharmacyName,
      status: 'created',
      deliveryStatus: 'pending',
      metadata: {
        totalAmount: billData.totalAmount,
        medicineCount: billData.medicines.length,
        paymentMethod: billData.paymentMethod
      }
    };
  }

  /**
   * Get email statistics
   */
  async getEmailStats(db, pharmacyId = null) {
    try {
      if (!db) {
        return { error: 'Database not connected' };
      }

      const filter = pharmacyId ? { pharmacyId } : {};

      const totalEmails = await db.collection('emails').countDocuments(filter);
      const sentEmails = await db.collection('emails').countDocuments({
        ...filter,
        deliveryStatus: 'sent'
      });
      const failedEmails = await db.collection('emails').countDocuments({
        ...filter,
        deliveryStatus: 'failed'
      });
      const pendingEmails = await db.collection('emails').countDocuments({
        ...filter,
        deliveryStatus: 'pending'
      });

      return {
        totalEmails,
        sentEmails,
        failedEmails,
        pendingEmails,
        successRate: totalEmails > 0 ? ((sentEmails / totalEmails) * 100).toFixed(2) : 0
      };
    } catch (error) {
      console.error('Error getting email stats:', error);
      return { error: error.message };
    }
  }

  /**
   * Get email history for a customer
   */
  async getCustomerEmailHistory(db, customerPhone, limit = 10) {
    try {
      if (!db) {
        return { error: 'Database not connected' };
      }

      const emails = await db
        .collection('emails')
        .find({ recipientPhone: customerPhone })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();

      return {
        customerPhone,
        totalEmails: emails.length,
        emails
      };
    } catch (error) {
      console.error('Error getting customer email history:', error);
      return { error: error.message };
    }
  }

  /**
   * Get service status
   */
  getServiceStatus() {
    return {
      service: 'Email Storage Service',
      status: 'operational',
      emailsStored: this.emailsStored,
      emailsFailed: this.emailsFailed,
      mode: 'Database Storage (MongoDB)'
    };
  }
}

export default new EmailService();
