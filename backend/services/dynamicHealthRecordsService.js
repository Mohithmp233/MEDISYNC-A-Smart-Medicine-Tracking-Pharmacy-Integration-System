import mongoDBSimulator from './mongoDBSimulator.js';

class DynamicHealthRecordsService {
  /**
   * Generate REAL health records from patient's actual billing history
   * Creates records based on medicines they actually purchased
   */
  async generateRealHealthRecords(customerPhone, db) {
    try {
      console.log(`🏥 Generating REAL health records for: ${customerPhone}`);

      // Use provided db or fallback to simulator
      const database = db || mongoDBSimulator;
      const billsCollection = database.collection('bills');
      const medicinesCollection = database.collection('medicines');

      // Normalize phone
      const normalizePhone = (phone) => {
        return phone.replace(/^\+91/, '').replace(/\s|-/g, '').trim();
      };

      const normalizedPhone = normalizePhone(customerPhone);

      // Get all bills for this patient
      const bills = billsCollection.find({});
      const patientBills = bills.filter(b => {
        const billPhone = normalizePhone(b.customerPhone || '');
        return billPhone === normalizedPhone;
      });

      console.log(`📋 Found ${patientBills.length} bills for ${customerPhone}`);

      if (patientBills.length === 0) {
        console.log(`⚠️ No bills found for ${customerPhone} - returning empty records`);
        return [];
      }

      // Generate health records from bills
      const healthRecords = [];
      const recordIds = new Set();

      // 1. Create Prescription records from each bill
      patientBills.forEach((bill, index) => {
        if (bill.medicines && bill.medicines.length > 0) {
          const medicineList = bill.medicines
            .map(m => `${m.name || 'Medicine'} ${m.price ? `(₹${m.price})` : ''}`)
            .join(', ');

          const recordId = `record_${normalizedPhone}_bill_${index}`;
          if (!recordIds.has(recordId)) {
            recordIds.add(recordId);

            healthRecords.push({
              _id: recordId,
              customerPhone: customerPhone,
              type: 'Prescription',
              date: bill.createdAt ? new Date(bill.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              doctor: 'Pharmacy Consultation',
              clinic: bill.pharmacyName || 'MediSync Pharmacy',
              medicines: medicineList,
              details: `Patient purchased medicines from ${bill.pharmacyName || 'pharmacy'}. Bill #${bill.billNumber || index + 1}. Total Amount: ₹${bill.totalAmount || 0}. Payment: ${bill.paymentMethod || 'Cash'}`,
              dosage: 'As prescribed',
              duration: '7-30 days',
              createdAt: bill.createdAt || new Date().toISOString()
            });
          }
        }
      });

      // 2. Create Lab Report record (summary of all medicines)
      if (patientBills.length > 0) {
        const allMedicines = [];
        patientBills.forEach(bill => {
          if (bill.medicines && bill.medicines.length > 0) {
            bill.medicines.forEach(m => {
              allMedicines.push(m.name || 'Medicine');
            });
          }
        });

        if (allMedicines.length > 0) {
          const recordId = `record_${normalizedPhone}_summary`;
          if (!recordIds.has(recordId)) {
            recordIds.add(recordId);

            healthRecords.push({
              _id: recordId,
              customerPhone: customerPhone,
              type: 'Lab Report',
              date: new Date().toISOString().split('T')[0],
              doctor: 'MediSync Health System',
              clinic: 'MediSync Digital Health Records',
              medicines: 'Medication History Summary',
              details: `Patient has purchased ${allMedicines.length} different medicines through MediSync. Total bills: ${patientBills.length}. Total spent: ₹${patientBills.reduce((sum, b) => sum + (b.totalAmount || 0), 0)}`,
              testResults: `Medicines purchased: ${[...new Set(allMedicines)].join(', ')}. Patient is actively managing their health through regular pharmacy visits.`,
              createdAt: new Date().toISOString()
            });
          }
        }
      }

      // 3. Create Medical History record
      const recordId = `record_${normalizedPhone}_history`;
      if (!recordIds.has(recordId)) {
        recordIds.add(recordId);

        healthRecords.push({
          _id: recordId,
          customerPhone: customerPhone,
          type: 'Medical History',
          date: new Date().toISOString().split('T')[0],
          doctor: 'MediSync System',
          clinic: 'MediSync Digital Health Records',
          medicines: 'Patient Health Profile',
          details: `Patient registered on MediSync. Active patient using pharmacy services. Number of transactions: ${patientBills.length}. Last purchase: ${patientBills[patientBills.length - 1]?.createdAt ? new Date(patientBills[patientBills.length - 1].createdAt).toLocaleDateString('en-IN') : 'N/A'}. Patient is proactive about health management.`,
          createdAt: new Date().toISOString()
        });
      }

      console.log(`✅ Generated ${healthRecords.length} REAL health records from patient's actual bills`);
      return healthRecords.sort((a, b) => new Date(b.date) - new Date(a.date));

    } catch (error) {
      console.error('❌ Error generating health records:', error);
      return [];
    }
  }

  /**
   * Get health records - tries real generated records first, then fallback
   */
  async getHealthRecords(customerPhone, db) {
    try {
      console.log(`🔍 Fetching REAL health records for: ${customerPhone}`);

      // Generate real records from patient's actual billing history
      const realRecords = await this.generateRealHealthRecords(customerPhone, db);

      if (realRecords.length > 0) {
        console.log(`✅ Found ${realRecords.length} REAL health records from billing history`);
        return realRecords;
      }

      console.log(`ℹ️ No billing history found for ${customerPhone}`);
      return [];

    } catch (error) {
      console.error('❌ Error fetching health records:', error);
      return [];
    }
  }
}

export default new DynamicHealthRecordsService();
