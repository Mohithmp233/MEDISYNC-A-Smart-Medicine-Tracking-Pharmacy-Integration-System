import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class HealthRecordsService {
  constructor() {
    this.realHealthRecords = [];
    this.loadRealHealthRecords();
  }

  loadRealHealthRecords() {
    try {
      const filePath = path.join(__dirname, '../data/real-health-records.json');
      const data = fs.readFileSync(filePath, 'utf8');
      this.realHealthRecords = JSON.parse(data).healthRecords || [];
      console.log(`✅ Loaded ${this.realHealthRecords.length} real health records from database`);
    } catch (error) {
      console.error('❌ Error loading real health records:', error.message);
      this.realHealthRecords = [];
    }
  }

  /**
   * Get all health records for a patient
   */
  getHealthRecordsByPhone(customerPhone) {
    console.log(`🔍 Searching health records for phone: ${customerPhone}`);
    console.log(`📊 Total records in database: ${this.realHealthRecords.length}`);

    // Normalize phone number (remove +91, spaces, dashes)
    const normalizePhone = (phone) => {
      return phone.replace(/^\+91/, '').replace(/\s|-/g, '').trim();
    };

    const normalizedInput = normalizePhone(customerPhone);
    console.log(`📱 Normalized phone: ${normalizedInput}`);

    // Try multiple phone formats
    const phoneFormats = [
      normalizedInput,
      `+91${normalizedInput}`,
      customerPhone
    ];

    console.log(`🔎 Trying formats:`, phoneFormats);

    for (const phone of phoneFormats) {
      const records = this.realHealthRecords.filter(r => {
        const normalizedRecord = normalizePhone(r.customerPhone);
        const normalizedPhone = normalizePhone(phone);
        return normalizedRecord === normalizedPhone;
      });

      if (records.length > 0) {
        console.log(`✅ Found ${records.length} health records for ${customerPhone} (matched: ${phone})`);
        return records.sort((a, b) => new Date(b.date) - new Date(a.date));
      }
    }

    console.log(`⚠️ No health records found for ${customerPhone}`);
    console.log(`📋 Available phones in database:`, [...new Set(this.realHealthRecords.map(r => r.customerPhone))]);
    return [];
  }

  /**
   * Get health records by type
   */
  getHealthRecordsByType(customerPhone, type) {
    const allRecords = this.getHealthRecordsByPhone(customerPhone);
    const filtered = allRecords.filter(r => r.type === type);
    console.log(`📋 Found ${filtered.length} ${type} records for ${customerPhone}`);
    return filtered;
  }

  /**
   * Get a specific health record
   */
  getHealthRecord(recordId) {
    const record = this.realHealthRecords.find(r => r._id === recordId);
    if (record) {
      console.log(`✅ Found health record: ${recordId}`);
    } else {
      console.log(`❌ Health record not found: ${recordId}`);
    }
    return record;
  }

  /**
   * Get all record types
   */
  getAllRecordTypes() {
    const types = [...new Set(this.realHealthRecords.map(r => r.type))];
    return types;
  }

  /**
   * Get health records summary for a patient
   */
  getHealthRecordsSummary(customerPhone) {
    const records = this.getHealthRecordsByPhone(customerPhone);
    
    const summary = {
      totalRecords: records.length,
      recordsByType: {},
      latestRecord: records[0] || null,
      allergies: [],
      prescriptions: [],
      labReports: []
    };

    records.forEach(record => {
      // Count by type
      summary.recordsByType[record.type] = (summary.recordsByType[record.type] || 0) + 1;

      // Extract allergies
      if (record.type === 'Allergy') {
        summary.allergies.push({
          allergen: record.medicines,
          severity: record.details.includes('CRITICAL') ? 'Critical' : 'Moderate',
          details: record.details
        });
      }

      // Extract prescriptions
      if (record.type === 'Prescription') {
        summary.prescriptions.push({
          medicines: record.medicines,
          dosage: record.dosage,
          duration: record.duration,
          date: record.date
        });
      }

      // Extract lab reports
      if (record.type === 'Lab Report') {
        summary.labReports.push({
          testType: record.medicines,
          date: record.date,
          results: record.testResults
        });
      }
    });

    return summary;
  }
}

export default new HealthRecordsService();
