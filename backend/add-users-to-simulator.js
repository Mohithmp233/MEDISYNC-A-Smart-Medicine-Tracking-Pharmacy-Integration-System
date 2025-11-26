import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, 'data/mongodb-simulator');
const DB_FILE = path.join(DB_DIR, 'medisync.json');

async function addUsersToSimulator() {
  try {
    console.log('🔄 Adding users to MongoDB Simulator...');
    
    // Ensure directory exists
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    
    // Read or create simulator data
    let simulatorData = {
      collections: {
        emails: [],
        bills: [],
        medicines: [],
        users: [],
        notifications: [],
        transactions: [],
        pharmacies: [],
        doctors: []
      },
      lastUpdated: new Date().toISOString()
    };
    
    if (fs.existsSync(DB_FILE)) {
      const existing = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      simulatorData = existing;
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash('111111', 12);
    
    // Users from MongoDB screenshot
    const usersToAdd = [
      {
        _id: 'user_1',
        email: 'adarsh@email.com',
        password: hashedPassword,
        userType: 'user',
        name: 'adarsh',
        phone: '9480533033',
        createdAt: new Date().toISOString()
      },
      {
        _id: 'user_2',
        email: 'adarsh@gmail.com',
        password: hashedPassword,
        userType: 'user',
        name: 'Adarsh Shetty',
        phone: '9480533031',
        createdAt: new Date().toISOString()
      },
      {
        _id: 'pharmacy_1',
        email: 'pharmacy@medisync.com',
        password: hashedPassword,
        userType: 'pharmacy',
        name: 'MediSync Pharmacy',
        phone: '9876543210',
        staffId: 'STAFF001',
        createdAt: new Date().toISOString()
      }
    ];
    
    // Clear existing users and add new ones
    simulatorData.collections.users = usersToAdd;
    simulatorData.lastUpdated = new Date().toISOString();
    
    // Write simulator data
    fs.writeFileSync(DB_FILE, JSON.stringify(simulatorData, null, 2));
    console.log(`✅ Added ${usersToAdd.length} users to simulator`);
    
    // Print summary
    console.log('\n📊 Users Added:');
    usersToAdd.forEach(user => {
      console.log(`   - ${user.email} (${user.userType}): ${user.name}`);
    });
    
    console.log(`\n✅ Users saved to ${DB_FILE}`);
    console.log('\n💡 Test Login:');
    console.log('   Email: adarsh@email.com');
    console.log('   Password: 111111');
    console.log('   User Type: Patient');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

addUsersToSimulator();
