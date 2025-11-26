import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '../data/storage');

// Ensure storage directory exists
function ensureStorageDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log(`✅ Storage directory created: ${DATA_DIR}`);
  }
}

// Initialize storage files
function initializeStorageFiles() {
  ensureStorageDir();
  
  const files = {
    emails: 'emails.json',
    inventory: 'inventory.json',
    bills: 'bills.json'
  };

  for (const [key, filename] of Object.entries(files)) {
    const filepath = path.join(DATA_DIR, filename);
    if (!fs.existsSync(filepath)) {
      fs.writeFileSync(filepath, JSON.stringify({ records: [], lastUpdated: new Date().toISOString() }, null, 2));
      console.log(`✅ Created storage file: ${filename}`);
    }
  }
}

// Read data from file
function readFromFile(filename) {
  try {
    const filepath = path.join(DATA_DIR, filename);
    if (!fs.existsSync(filepath)) {
      return { records: [], lastUpdated: new Date().toISOString() };
    }
    const data = fs.readFileSync(filepath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`❌ Error reading ${filename}:`, error.message);
    return { records: [], lastUpdated: new Date().toISOString() };
  }
}

// Write data to file
function writeToFile(filename, data) {
  try {
    ensureStorageDir();
    const filepath = path.join(DATA_DIR, filename);
    const fileData = {
      records: data,
      lastUpdated: new Date().toISOString()
    };
    fs.writeFileSync(filepath, JSON.stringify(fileData, null, 2));
    return true;
  } catch (error) {
    console.error(`❌ Error writing to ${filename}:`, error.message);
    return false;
  }
}

export const fileStorageService = {
  /**
   * Store email record WITH inventory details
   */
  storeEmail(emailData, inventoryUpdates = []) {
    try {
      console.log(`📧 Storing email to file: ${emailData.billNumber}`);
      
      const data = readFromFile('emails.json');
      const emailRecord = {
        _id: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...emailData,
        // Include inventory updates in email record
        inventoryUpdates: inventoryUpdates.length > 0 ? inventoryUpdates : emailData.medicines?.map(m => ({
          name: m.name,
          quantitySold: m.quantity,
          price: m.price,
          total: m.total
        })) || [],
        storedAt: new Date().toISOString()
      };
      
      data.records.push(emailRecord);
      
      if (writeToFile('emails.json', data.records)) {
        console.log(`✅ Email stored successfully - ID: ${emailRecord._id}`);
        console.log(`✅ Inventory details included: ${inventoryUpdates.length || emailData.medicines?.length || 0} items`);
        return {
          success: true,
          emailId: emailRecord._id,
          message: 'Email stored in file system with inventory details'
        };
      } else {
        return {
          success: false,
          error: 'Failed to write email to file'
        };
      }
    } catch (error) {
      console.error('❌ Error storing email:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Store bill record
   */
  storeBill(billData) {
    try {
      console.log(`📄 Storing bill to file: ${billData.billNumber}`);
      
      const data = readFromFile('bills.json');
      const billRecord = {
        _id: `bill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...billData,
        storedAt: new Date().toISOString()
      };
      
      data.records.push(billRecord);
      
      if (writeToFile('bills.json', data.records)) {
        console.log(`✅ Bill stored successfully - ID: ${billRecord._id}`);
        return {
          success: true,
          billId: billRecord._id,
          message: 'Bill stored in file system'
        };
      } else {
        return {
          success: false,
          error: 'Failed to write bill to file'
        };
      }
    } catch (error) {
      console.error('❌ Error storing bill:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Update inventory
   */
  updateInventory(medicines) {
    try {
      console.log(`📦 Updating inventory for ${medicines.length} medicines`);
      
      const data = readFromFile('inventory.json');
      const results = [];

      for (const medicine of medicines) {
        // Find existing medicine
        const existingIndex = data.records.findIndex(m => m.name === medicine.name);
        
        if (existingIndex >= 0) {
          // Update existing medicine
          const quantityReduced = parseInt(medicine.quantity);
          data.records[existingIndex].stockQuantity -= quantityReduced;
          data.records[existingIndex].updatedAt = new Date().toISOString();
          
          console.log(`✅ Inventory updated: ${medicine.name} - Reduced by ${quantityReduced}`);
          results.push({
            name: medicine.name,
            updated: true,
            newStock: data.records[existingIndex].stockQuantity
          });
        } else {
          // Create new medicine entry
          const newMedicine = {
            _id: `med_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: medicine.name,
            stockQuantity: -parseInt(medicine.quantity),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          
          data.records.push(newMedicine);
          
          console.log(`✅ New inventory entry created: ${medicine.name}`);
          results.push({
            name: medicine.name,
            updated: true,
            newStock: newMedicine.stockQuantity
          });
        }
      }

      if (writeToFile('inventory.json', data.records)) {
        return {
          success: true,
          message: `Inventory updated for ${results.length} medicines`,
          results
        };
      } else {
        return {
          success: false,
          error: 'Failed to write inventory to file'
        };
      }
    } catch (error) {
      console.error('❌ Error updating inventory:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Get all emails
   */
  getAllEmails() {
    try {
      const data = readFromFile('emails.json');
      return {
        success: true,
        count: data.records.length,
        emails: data.records
      };
    } catch (error) {
      console.error('❌ Error reading emails:', error.message);
      return {
        success: false,
        error: error.message,
        emails: []
      };
    }
  },

  /**
   * Get all bills
   */
  getAllBills() {
    try {
      const data = readFromFile('bills.json');
      return {
        success: true,
        count: data.records.length,
        bills: data.records
      };
    } catch (error) {
      console.error('❌ Error reading bills:', error.message);
      return {
        success: false,
        error: error.message,
        bills: []
      };
    }
  },

  /**
   * Get all inventory
   */
  getAllInventory() {
    try {
      const data = readFromFile('inventory.json');
      return {
        success: true,
        count: data.records.length,
        inventory: data.records
      };
    } catch (error) {
      console.error('❌ Error reading inventory:', error.message);
      return {
        success: false,
        error: error.message,
        inventory: []
      };
    }
  },

  /**
   * Get email by bill number
   */
  getEmailByBillNumber(billNumber) {
    try {
      const data = readFromFile('emails.json');
      const email = data.records.find(e => e.billNumber === billNumber);
      
      if (email) {
        return {
          success: true,
          email
        };
      } else {
        return {
          success: false,
          error: 'Email not found'
        };
      }
    } catch (error) {
      console.error('❌ Error finding email:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Get bill by bill number
   */
  getBillByBillNumber(billNumber) {
    try {
      const data = readFromFile('bills.json');
      const bill = data.records.find(b => b.billNumber === billNumber);
      
      if (bill) {
        return {
          success: true,
          bill
        };
      } else {
        return {
          success: false,
          error: 'Bill not found'
        };
      }
    } catch (error) {
      console.error('❌ Error finding bill:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Get storage statistics
   */
  getStatistics() {
    try {
      const emails = readFromFile('emails.json');
      const bills = readFromFile('bills.json');
      const inventory = readFromFile('inventory.json');

      return {
        success: true,
        statistics: {
          totalEmails: emails.records.length,
          totalBills: bills.records.length,
          totalInventoryItems: inventory.records.length,
          storageLocation: DATA_DIR,
          lastUpdated: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('❌ Error getting statistics:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Initialize storage on startup
   */
  initialize() {
    console.log('🔧 Initializing file storage service...');
    initializeStorageFiles();
    console.log('✅ File storage service initialized');
  }
};

export default fileStorageService;
