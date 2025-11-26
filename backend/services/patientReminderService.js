/**
 * Patient Reminder Service
 * Handles medicine dosage reminders, expiry alerts, and real notifications
 */

class PatientReminderService {
  constructor() {
    this.reminders = new Map(); // Store active reminders
    this.activeIntervals = new Map(); // Store interval IDs
  }

  /**
   * Calculate dosage schedule based on quantity
   * Returns dosage pattern like "1-1-1" (morning-afternoon-evening)
   */
  calculateDosageSchedule(quantity, frequency = 'daily') {
    if (frequency === 'daily') {
      if (quantity >= 3) return '1-1-1'; // 3 times daily
      if (quantity >= 2) return '1-0-1'; // Morning and evening
      return '1-0-0'; // Once daily
    }
    return '1-0-0'; // Default
  }

  /**
   * Calculate reminder times based on dosage pattern
   * Returns array of times in 24-hour format
   */
  calculateReminderTimes(dosagePattern) {
    const times = [];
    const pattern = dosagePattern.split('-').map(Number);

    if (pattern[0] > 0) times.push({ hour: 8, minute: 0, label: 'Morning' }); // 8 AM
    if (pattern[1] > 0) times.push({ hour: 14, minute: 0, label: 'Afternoon' }); // 2 PM
    if (pattern[2] > 0) times.push({ hour: 20, minute: 0, label: 'Evening' }); // 8 PM

    return times;
  }

  /**
   * Create patient reminder record
   */
  createReminder(billData, db) {
    const reminders = [];

    for (const medicine of billData.medicines) {
      const dosagePattern = this.calculateDosageSchedule(medicine.quantity);
      const reminderTimes = this.calculateReminderTimes(dosagePattern);
      
      // Parse expiry date - handle null, string, and Date objects
      let expiryDate = null;
      if (medicine.expiryDate) {
        expiryDate = new Date(medicine.expiryDate);
        if (isNaN(expiryDate.getTime())) {
          expiryDate = null; // Invalid date
        }
      }
      
      const daysUntilExpiry = expiryDate ? Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24)) : -1;

      // Calculate total doses based on REAL quantity and dosage pattern
      const dosageCounts = dosagePattern.split('-').map(Number);
      const dosesPerDay = dosageCounts.reduce((a, b) => a + b, 0); // Sum of pattern (e.g., 1+1+1=3)
      const totalDoses = medicine.quantity * dosesPerDay; // Real calculation: quantity * doses per day

      const reminder = {
        _id: `reminder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        billId: billData._id || billData.billNumber,
        customerPhone: billData.customerPhone,
        customerName: billData.customerName,
        medicineName: medicine.name,
        medicineId: medicine.medicineId || medicine.name,
        quantity: medicine.quantity,
        dosagePattern: dosagePattern,
        reminderTimes: reminderTimes,
        expiryDate: expiryDate,
        daysUntilExpiry: daysUntilExpiry,
        status: 'active',
        consumedDoses: 0,
        totalDoses: totalDoses, // Real calculation: quantity * doses per day
        createdAt: new Date(),
        updatedAt: new Date(),
        lastReminderSent: null,
        nextReminderTime: this.getNextReminderTime(reminderTimes)
      };

      reminders.push(reminder);
    }

    return reminders;
  }

  /**
   * Get next reminder time
   */
  getNextReminderTime(reminderTimes) {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    for (const time of reminderTimes) {
      if (time.hour > currentHour || (time.hour === currentHour && time.minute > currentMinute)) {
        const nextTime = new Date();
        nextTime.setHours(time.hour, time.minute, 0, 0);
        return nextTime;
      }
    }

    // If no reminder today, return first reminder tomorrow
    const nextTime = new Date();
    nextTime.setDate(nextTime.getDate() + 1);
    nextTime.setHours(reminderTimes[0].hour, reminderTimes[0].minute, 0, 0);
    return nextTime;
  }

  /**
   * Store reminders in database
   */
  async storeReminders(reminders, db) {
    try {
      if (!db || !db.collection) {
        console.warn('⚠️  Database not available for storing reminders');
        return { success: false, error: 'Database not available' };
      }

      const result = await db.collection('reminders').insertMany(reminders);
      console.log(`✅ Stored ${result.insertedIds.length} reminders in database`);

      return {
        success: true,
        count: result.insertedIds.length,
        reminderIds: result.insertedIds
      };
    } catch (error) {
      console.error('❌ Error storing reminders:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send dosage reminder notification
   */
  async sendDosageReminder(reminder, whatsappService, smsService) {
    try {
      const message = `💊 **Medicine Reminder**\n\n` +
        `Medicine: ${reminder.medicineName}\n` +
        `Dosage: ${reminder.dosagePattern}\n` +
        `Time: ${reminder.nextReminderTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}\n` +
        `Quantity Left: ${reminder.quantity - Math.floor(reminder.consumedDoses / reminder.reminderTimes.length)}\n` +
        `Expires: ${reminder.expiryDate.toLocaleDateString('en-IN')}\n\n` +
        `Take your medicine on time! ⏰`;

      // Send WhatsApp reminder
      if (whatsappService) {
        await whatsappService.sendCustomMessage(reminder.customerPhone, message);
        console.log(`✅ WhatsApp dosage reminder sent to ${reminder.customerPhone}`);
      }

      // Send SMS reminder
      if (smsService) {
        const smsMessage = `💊 Time to take ${reminder.medicineName} (${reminder.dosagePattern})`;
        await smsService.sendSMS(reminder.customerPhone, smsMessage);
        console.log(`✅ SMS dosage reminder sent to ${reminder.customerPhone}`);
      }

      return { success: true, sent: true };
    } catch (error) {
      console.error('❌ Error sending dosage reminder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send expiry alert notification
   */
  async sendExpiryAlert(reminder, whatsappService, smsService) {
    try {
      const daysLeft = reminder.daysUntilExpiry;

      if (daysLeft <= 0) {
        const message = `⚠️ **EXPIRED MEDICINE ALERT**\n\n` +
          `Medicine: ${reminder.medicineName}\n` +
          `Status: EXPIRED\n` +
          `Expiry Date: ${reminder.expiryDate.toLocaleDateString('en-IN')}\n\n` +
          `Please dispose of this medicine safely and consult your pharmacist.`;

        if (whatsappService) {
          await whatsappService.sendCustomMessage(reminder.customerPhone, message);
        }
        if (smsService) {
          await smsService.sendSMS(reminder.customerPhone, `⚠️ Medicine ${reminder.medicineName} has EXPIRED`);
        }
      } else if (daysLeft <= 7) {
        const message = `⏰ **Medicine Expiring Soon**\n\n` +
          `Medicine: ${reminder.medicineName}\n` +
          `Days Left: ${daysLeft}\n` +
          `Expiry Date: ${reminder.expiryDate.toLocaleDateString('en-IN')}\n\n` +
          `Please use this medicine before expiry.`;

        if (whatsappService) {
          await whatsappService.sendCustomMessage(reminder.customerPhone, message);
        }
        if (smsService) {
          await smsService.sendSMS(reminder.customerPhone, `⏰ ${reminder.medicineName} expires in ${daysLeft} days`);
        }
      }

      return { success: true, sent: true };
    } catch (error) {
      console.error('❌ Error sending expiry alert:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start reminder scheduler for a patient
   */
  startReminderScheduler(customerPhone, db, whatsappService, smsService) {
    try {
      // Check if scheduler already running
      if (this.activeIntervals.has(customerPhone)) {
        console.log(`⚠️  Reminder scheduler already running for ${customerPhone}`);
        return { success: false, error: 'Scheduler already running' };
      }

      // Start interval to check reminders every minute
      const intervalId = setInterval(async () => {
        try {
          const now = new Date();
          const reminders = await db.collection('reminders')
            .find({
              customerPhone: customerPhone,
              status: 'active'
            })
            .toArray();

          for (const reminder of reminders) {
            // Check expiry alerts
            if (reminder.daysUntilExpiry <= 7) {
              await this.sendExpiryAlert(reminder, whatsappService, smsService);
            }

            // Check dosage reminders
            for (const time of reminder.reminderTimes) {
              const reminderTime = new Date();
              reminderTime.setHours(time.hour, time.minute, 0, 0);

              // Send reminder if within 1 minute window
              if (
                now.getHours() === reminderTime.getHours() &&
                now.getMinutes() === reminderTime.getMinutes() &&
                (!reminder.lastReminderSent || 
                 new Date(reminder.lastReminderSent).getTime() < reminderTime.getTime())
              ) {
                await this.sendDosageReminder(reminder, whatsappService, smsService);

                // Update last reminder sent time
                await db.collection('reminders').updateOne(
                  { _id: reminder._id },
                  { $set: { lastReminderSent: new Date() } }
                );
              }
            }
          }
        } catch (error) {
          console.error('❌ Error in reminder scheduler:', error);
        }
      }, 60000); // Check every minute

      this.activeIntervals.set(customerPhone, intervalId);
      console.log(`✅ Reminder scheduler started for ${customerPhone}`);

      return { success: true, schedulerId: intervalId };
    } catch (error) {
      console.error('❌ Error starting reminder scheduler:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop reminder scheduler
   */
  stopReminderScheduler(customerPhone) {
    try {
      const intervalId = this.activeIntervals.get(customerPhone);
      if (intervalId) {
        clearInterval(intervalId);
        this.activeIntervals.delete(customerPhone);
        console.log(`✅ Reminder scheduler stopped for ${customerPhone}`);
        return { success: true };
      }
      return { success: false, error: 'No active scheduler found' };
    } catch (error) {
      console.error('❌ Error stopping reminder scheduler:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get patient reminders
   */
  async getPatientReminders(customerPhone, db) {
    try {
      const reminders = await db.collection('reminders')
        .find({ customerPhone: customerPhone })
        .toArray();

      return {
        success: true,
        reminders: reminders,
        count: reminders.length
      };
    } catch (error) {
      console.error('❌ Error fetching reminders:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Mark dose as consumed
   */
  async markDoseConsumed(reminderId, db) {
    try {
      // First, get the current reminder to check if all doses are consumed
      const reminder = await db.collection('reminders').findOne({ _id: reminderId });
      
      if (!reminder) {
        return { success: false, error: 'Reminder not found' };
      }

      console.log(`📝 Current reminder: ${reminder.medicineName}`);
      console.log(`   Consumed: ${reminder.consumedDoses}/${reminder.totalDoses}`);

      // Increment consumed doses
      const result = await db.collection('reminders').updateOne(
        { _id: reminderId },
        { $inc: { consumedDoses: 1 } }
      );

      if (result.modifiedCount === 0) {
        return { success: false, error: 'Failed to update reminder' };
      }

      // Get updated reminder
      const updatedReminder = await db.collection('reminders').findOne({ _id: reminderId });
      console.log(`✅ Updated: ${updatedReminder.consumedDoses}/${updatedReminder.totalDoses}`);

      // Check if all doses are consumed
      if (updatedReminder.consumedDoses >= updatedReminder.totalDoses) {
        console.log(`🎉 All doses consumed! Deleting reminder: ${reminder.medicineName}`);
        
        // Delete the reminder
        await db.collection('reminders').deleteOne({ _id: reminderId });
        
        console.log(`✅ Reminder deleted: ${reminder.medicineName}`);
        
        return { 
          success: true, 
          updated: true, 
          completed: true,
          message: `All doses completed for ${reminder.medicineName}. Reminder removed.`
        };
      }

      return { 
        success: true, 
        updated: true, 
        completed: false,
        message: `Dose marked. ${updatedReminder.totalDoses - updatedReminder.consumedDoses} doses remaining.`
      };
    } catch (error) {
      console.error('❌ Error marking dose consumed:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new PatientReminderService();
