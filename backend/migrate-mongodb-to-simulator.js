import { MongoClient } from 'mongodb';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, 'data/mongodb-simulator');
const DB_FILE = path.join(DB_DIR, 'medisync.json');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medisync';

async function migrateData() {
  try {
    console.log('🔄 Starting migration from MongoDB to Simulator...');
    console.log('📍 MongoDB URI:', MONGODB_URI);
    
    // Connect to MongoDB
    const options = {
      retryWrites: true,
      w: 'majority',
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 60000,
      ssl: false,
      tls: false
    };
    
    const client = new MongoClient(MONGODB_URI, options);
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db();
    
    // Get all collections
    const collections = await db.listCollections().toArray();
    console.log(`📦 Found ${collections.length} collections`);
    
    // Read existing simulator data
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
    
    // Migrate each collection
    for (const collectionInfo of collections) {
      const collectionName = collectionInfo.name;
      
      if (collectionName.startsWith('system.')) {
        continue; // Skip system collections
      }
      
      const collection = db.collection(collectionName);
      const documents = await collection.find({}).toArray();
      
      console.log(`📥 Migrating ${collectionName}: ${documents.length} documents`);
      
      if (simulatorData.collections[collectionName]) {
        simulatorData.collections[collectionName] = documents;
      } else {
        simulatorData.collections[collectionName] = documents;
      }
    }
    
    // Ensure directory exists
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    
    // Write simulator data
    fs.writeFileSync(DB_FILE, JSON.stringify(simulatorData, null, 2));
    console.log(`✅ Migration complete! Data saved to ${DB_FILE}`);
    
    // Print summary
    console.log('\n📊 Migration Summary:');
    for (const [collectionName, docs] of Object.entries(simulatorData.collections)) {
      if (Array.isArray(docs) && docs.length > 0) {
        console.log(`   - ${collectionName}: ${docs.length} documents`);
      }
    }
    
    await client.close();
    console.log('\n✅ Migration successful!');
    
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    process.exit(1);
  }
}

migrateData();
