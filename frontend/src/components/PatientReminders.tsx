import React, { useState, useEffect } from 'react';
import { Bell, Clock, AlertTriangle, CheckCircle, X, RefreshCw } from 'lucide-react';

interface Reminder {
  _id: string;
  medicineName: string;
  dosagePattern: string;
  reminderTimes: Array<{ hour: number; minute: number; label: string }>;
  expiryDate: string;
  daysUntilExpiry: number;
  quantity: number;
  status: string;
  consumedDoses: number;
  totalDoses: number;
  upcomingTimes?: Array<{ hour: number; minute: number; label: string }>;
}

interface PatientRemindersProps {
  customerPhone: string;
}

export default function PatientReminders({ customerPhone }: PatientRemindersProps) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeReminder, setActiveReminder] = useState<string | null>(null);
  const [showExpiryAlert, setShowExpiryAlert] = useState(false);

  // Fetch reminders with REAL-TIME updates
  useEffect(() => {
    const fetchReminders = async () => {
      try {
        setLoading(true);
        console.log(`📥 Fetching ALL pending reminders for: ${customerPhone}`);
        
        // Fetch ALL pending reminders (not just today's)
        const response = await fetch(
          `http://localhost:5002/api/patient-reminders/pending/${customerPhone}`
        );
        const data = await response.json();

        console.log(`📊 API Response:`, data);

        if (data.success && data.reminders) {
          console.log(`✅ Found ${data.reminders.length} reminders`);
          setReminders(data.reminders);
          
          // Check for expiry alerts
          const expiringMedicines = data.reminders.filter(
            (r: Reminder) => r.daysUntilExpiry <= 7
          );
          console.log(`⚠️ Found ${expiringMedicines.length} expiring medicines`);
          if (expiringMedicines.length > 0) {
            setShowExpiryAlert(true);
          }
        } else {
          console.warn(`⚠️ API returned success: false or no reminders`);
        }
      } catch (error) {
        console.error('❌ Error fetching reminders:', error);
      } finally {
        setLoading(false);
      }
    };

    if (customerPhone) {
      // Fetch immediately on mount
      fetchReminders();
      
      // REAL-TIME: Refresh every 3 seconds for instant updates (stable, no glitching)
      const interval = setInterval(fetchReminders, 3000);
      return () => clearInterval(interval);
    }
  }, [customerPhone]);

  const markDoseConsumed = async (reminderId: string) => {
    try {
      console.log(`✅ Marking dose as consumed for reminder: ${reminderId}`);
      const response = await fetch(
        `http://localhost:5002/api/patient-reminders/${reminderId}/consume`,
        { method: 'PUT' }
      );
      const data = await response.json();

      if (data.success) {
        console.log(`✅ Dose marked as consumed successfully`);
        // Refresh reminders from pending endpoint (shows all reminders, not just today)
        const refreshResponse = await fetch(
          `http://localhost:5002/api/patient-reminders/pending/${customerPhone}`
        );
        const refreshData = await refreshResponse.json();
        if (refreshData.success) {
          console.log(`✅ Reminders refreshed after marking dose`);
          setReminders(refreshData.reminders);
        }
      } else {
        console.error('❌ Failed to mark dose as consumed:', data);
      }
    } catch (error) {
      console.error('❌ Error marking dose consumed:', error);
    }
  };

  const sendTestReminder = async (medicineName: string) => {
    try {
      const response = await fetch(
        'http://localhost:5002/api/patient-reminders/test-send',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerPhone: customerPhone,
            medicineName: medicineName
          })
        }
      );
      const data = await response.json();

      if (data.success) {
        alert(`✅ Test reminder sent for ${medicineName}`);
      }
    } catch (error) {
      console.error('Error sending test reminder:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* ✅ REMOVED: Auto-popup Expiry Alert banner
          Only show when bell icon clicked */}
      {false && showExpiryAlert && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-800">Expiry Alert</h3>
              <p className="text-sm text-red-700 mt-1">
                Some medicines are expiring soon. Check details below.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowExpiryAlert(false)}
            className="text-red-500 hover:text-red-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Reminders List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Bell className="h-6 w-6 mr-2 text-blue-600" />
            All Pending Medicine Reminders
          </h2>
          <button
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1000);
            }}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {reminders.length === 0 ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
            <Bell className="h-12 w-12 text-blue-400 mx-auto mb-3" />
            <p className="text-gray-600">No pending reminders</p>
            <p className="text-sm text-gray-500 mt-2">Your reminders will appear here when you purchase medicines</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {reminders.map((reminder) => (
              <div
                key={reminder._id}
                className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">
                      💊 {reminder.medicineName}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Dosage: <span className="font-mono font-semibold">{reminder.dosagePattern}</span>
                    </p>
                  </div>
                  {reminder.daysUntilExpiry <= 7 && (
                    <div className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-semibold">
                      ⚠️ Expires in {reminder.daysUntilExpiry} days
                    </div>
                  )}
                </div>

                {/* Reminder Times */}
                <div className="mb-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Reminder Schedule:</p>
                  <div className="flex flex-wrap gap-2">
                    {reminder.reminderTimes && reminder.reminderTimes.length > 0 ? (
                      reminder.reminderTimes.map((time, idx) => (
                        <div
                          key={idx}
                          className="bg-blue-100 text-blue-700 px-3 py-2 rounded-lg text-sm font-semibold flex items-center"
                        >
                          <Clock className="h-4 w-4 mr-1" />
                          {String(time.hour).padStart(2, '0')}:
                          {String(time.minute).padStart(2, '0')} {time.label}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">No reminders scheduled</p>
                    )}
                  </div>
                </div>

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-semibold text-gray-700">Progress</p>
                    <p className="text-sm text-gray-600">
                      {reminder.consumedDoses}/{reminder.totalDoses} doses
                    </p>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{
                        width: `${(reminder.consumedDoses / reminder.totalDoses) * 100}%`
                      }}
                    ></div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => markDoseConsumed(reminder._id)}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark Dose Taken
                  </button>
                  <button
                    onClick={() => sendTestReminder(reminder.medicineName)}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center"
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Send Reminder
                  </button>
                </div>

                {/* Expiry Info */}
                {reminder.daysUntilExpiry <= 7 && (
                  <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-sm text-red-700">
                      <strong>⚠️ Expiry Alert:</strong> This medicine expires on{' '}
                      {new Date(reminder.expiryDate).toLocaleDateString('en-IN')} ({reminder.daysUntilExpiry} days left)
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tip info box removed as per requirements */}
    </div>
  );
}
