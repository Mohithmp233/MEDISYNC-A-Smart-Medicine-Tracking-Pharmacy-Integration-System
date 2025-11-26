import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import medicineRoutes from './routes/medicines.js';
import pharmacyRoutes from './routes/pharmacies.js';
import userRoutes from './routes/users.js';
import billingRoutes from './routes/billing.js';
import notificationRoutes from './routes/notifications.js';
import doctorRoutes from './routes/doctors.js';
import usersAuthRoutes from './routes/users-auth.js';
import emailRoutes from './routes/emails.js';
import pharmacyManagementRoutes from './routes/pharmacy.js';
import patientRoutes from './routes/patient.js';
import realFacilitiesRoutes from './routes/real-facilities.js';
import realMedicalFacilitiesRoutes from './routes/real-medical-facilities.js';
import googlePlacesRoutes from './routes/google-places.js';
import customerPurchasesRoutes from './routes/customer-purchases.js';
import patientRemindersRoutes from './routes/patient-reminders.js';
import realDoctorsRoutes from './routes/comprehensive-doctors.js';
import healthRecordsRoutes from './routes/health-records.js';
import unifiedNotificationService from './services/unifiedNotificationService.js';
import twilioWhatsAppService from './services/twilioWhatsAppService.js';
import fileStorageService from './services/fileStorageService.js';
import mongoDBSimulator from './services/mongoDBSimulator.js';
import fs from 'fs';
import path from 'path';

dotenv.config();

console.log('Environment variables:');
console.log('PORT:', process.env.PORT);
console.log('MONGODB_URI:', process.env.MONGODB_URI);
console.log('CORS_ORIGIN:', process.env.CORS_ORIGIN);
console.log('Current working directory:', process.cwd());
console.log('.env file exists:', fs.existsSync(path.join(process.cwd(), '.env')));

// Initialize file storage service
fileStorageService.initialize();

// Initialize MongoDB Simulator (permanent storage)
mongoDBSimulator.initialize();

const app = express();
const PORT = config.PORT;

// Middleware
// Permissive CORS for local development: reflect the request Origin header
app.use(cors({ origin: true, credentials: true }));
// Ensure OPTIONS preflight succeeds quickly
app.options('*', cors({ origin: true, credentials: true }));
app.use(express.json());

// MongoDB Connection or Simulator
let db;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medisync';

async function connectToMongo() {
  try {
    console.log('🔌 Attempting to connect to MongoDB Cloud...');
    console.log('📍 Connection string:', MONGODB_URI.substring(0, 50) + '...');
    
    const options = {
      retryWrites: true,
      w: 'majority',
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 90000,
      maxPoolSize: 10,
      minPoolSize: 2,
      // Disable SSL verification for development (NOT for production)
      ssl: true,
      tlsAllowInvalidCertificates: false,
      tlsAllowInvalidHostnames: false
    };
    
    const client = new MongoClient(MONGODB_URI, options);
    console.log('⏳ Connecting to MongoDB...');
    
    // Add timeout to MongoDB connection (5 seconds)
    const connectPromise = client.connect();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('MongoDB connection timeout')), 5000)
    );
    
    await Promise.race([connectPromise, timeoutPromise]);
    
    // Test the connection
    console.log('🧪 Testing MongoDB connection...');
    await client.db().admin().ping();
    console.log('✅ Connected to MongoDB Cloud successfully!');
    
    db = client.db('medisync');
    
    // Make db available to routes
    app.locals.db = db;
    
    // Initialize collections if they don't exist
    await initializeCollections();
    
    console.log('✅ MongoDB is PRIMARY storage - All data stored in Cloud');
    
  } catch (error) {
    console.error('❌ MongoDB connection FAILED:', error.message);
    console.error('🔍 Error details:', error.name);
    
    console.warn('\n⚠️  FALLBACK: Using MongoDB Simulator');
    console.warn('💡 To fix MongoDB connection:');
    console.warn('   1. Check .env file has MONGODB_URI');
    console.warn('   2. Verify IP whitelist in MongoDB Atlas');
    console.warn('   3. Check username and password');
    console.warn('   4. Ensure cluster is running');
    
    // Use MongoDB Simulator instead
    db = mongoDBSimulator;
    app.locals.db = db;
    
    // Initialize collections
    await initializeCollections();
    
    console.warn('📁 Using file-based storage: /backend/data/mongodb-simulator/medisync.json');
  }
}

async function initializeCollections() {
  try {
    // Create collections with validation
    await db.createCollection('users', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['email', 'password', 'userType', 'createdAt'],
          properties: {
            email: { bsonType: 'string' },
            password: { bsonType: 'string' },
            userType: { enum: ['pharmacy', 'user'] },
            name: { bsonType: 'string' },
            phone: { bsonType: 'string' },
            createdAt: { bsonType: 'date' }
          }
        }
      }
    });
    
    await db.createCollection('medicines', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'genericName', 'category', 'expiryDate', 'pharmacyId', 'createdAt'],
          properties: {
            name: { bsonType: 'string' },
            genericName: { bsonType: 'string' },
            category: { bsonType: 'string' },
            description: { bsonType: 'string' },
            dosage: { bsonType: 'string' },
            expiryDate: { bsonType: 'date' },
            price: { bsonType: 'number' },
            stock: { bsonType: 'number' },
            pharmacyId: { bsonType: 'objectId' },
            createdAt: { bsonType: 'date' }
          }
        }
      }
    });
    
    await db.createCollection('pharmacies', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'location', 'contact', 'createdAt'],
          properties: {
            name: { bsonType: 'string' },
            location: {
              bsonType: 'object',
              required: ['address', 'coordinates'],
              properties: {
                address: { bsonType: 'string' },
                coordinates: {
                  bsonType: 'object',
                  required: ['lat', 'lng'],
                  properties: {
                    lat: { bsonType: 'number' },
                    lng: { bsonType: 'number' }
                  }
                }
              }
            },
            contact: {
              bsonType: 'object',
              required: ['phone', 'email'],
              properties: {
                phone: { bsonType: 'string' },
                email: { bsonType: 'string' }
              }
            },
            createdAt: { bsonType: 'date' }
          }
        }
      }
    });

    // Create bills collection
    await db.createCollection('bills', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['billNumber', 'customerPhone', 'pharmacyId', 'medicines', 'totalAmount', 'createdAt'],
          properties: {
            billNumber: { bsonType: 'string' },
            customerPhone: { bsonType: 'string' },
            customerName: { bsonType: 'string' },
            pharmacyId: { bsonType: 'objectId' },
            pharmacyName: { bsonType: 'string' },
            medicines: { bsonType: 'array' },
            subtotal: { bsonType: 'number' },
            gst: { bsonType: 'number' },
            totalAmount: { bsonType: 'number' },
            paymentMethod: { bsonType: 'string' },
            notes: { bsonType: 'string' },
            status: { bsonType: 'string' },
            smsStatus: { bsonType: 'string' },
            createdAt: { bsonType: 'date' },
            updatedAt: { bsonType: 'date' }
          }
        }
      }
    });

    // Create transactions collection
    await db.createCollection('transactions', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['billId', 'billNumber', 'customerPhone', 'pharmacyId', 'amount', 'createdAt'],
          properties: {
            billId: { bsonType: 'objectId' },
            billNumber: { bsonType: 'string' },
            customerPhone: { bsonType: 'string' },
            customerName: { bsonType: 'string' },
            pharmacyId: { bsonType: 'objectId' },
            amount: { bsonType: 'number' },
            paymentMethod: { bsonType: 'string' },
            status: { bsonType: 'string' },
            createdAt: { bsonType: 'date' }
          }
        }
      }
    });

    // Create notifications collection for SMS tracking
    await db.createCollection('notifications', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['customerPhone', 'message', 'notificationType', 'createdAt'],
          properties: {
            customerPhone: { bsonType: 'string' },
            message: { bsonType: 'string' },
            notificationType: { bsonType: 'string' },
            pharmacyId: { bsonType: 'objectId' },
            smsStatus: { bsonType: 'string' },
            smsMessageId: { bsonType: 'string' },
            smsError: { bsonType: 'string' },
            createdAt: { bsonType: 'date' }
          }
        }
      }
    });

    // Create emails collection for email storage and tracking
    await db.createCollection('emails', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['billNumber', 'recipientEmail', 'subject', 'createdAt'],
          properties: {
            billId: { bsonType: 'objectId' },
            billNumber: { bsonType: 'string' },
            recipientEmail: { bsonType: 'string' },
            recipientPhone: { bsonType: 'string' },
            recipientName: { bsonType: 'string' },
            subject: { bsonType: 'string' },
            htmlContent: { bsonType: 'string' },
            textContent: { bsonType: 'string' },
            pharmacyId: { bsonType: 'objectId' },
            pharmacyName: { bsonType: 'string' },
            status: { bsonType: 'string' },
            deliveryStatus: { enum: ['pending', 'sent', 'failed', 'bounced'] },
            sentAt: { bsonType: 'date' },
            error: { bsonType: 'string' },
            retryCount: { bsonType: 'int' },
            metadata: { bsonType: 'object' },
            createdAt: { bsonType: 'date' },
            updatedAt: { bsonType: 'date' }
          }
        }
      }
    });
    
    console.log('Collections initialized successfully!');
  } catch (error) {
    console.log('Collections already exist or error creating them:', error.message);
  }
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'MediSync Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: db ? 'Connected' : 'Disconnected',
    availableRoutes: {
      health: '/api/health',
      api: '/api/',
      auth: '/api/auth',
      medicines: '/api/medicines',
      pharmacies: '/api/pharmacies',
      users: '/api/users',
      billing: '/api/billing',
      notifications: '/api/notifications',
      doctors: '/api/doctors'
    }
  });
});

// Root API endpoint
app.get('/api/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'MediSync Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: db ? 'Connected' : 'Disconnected',
    availableRoutes: {
      health: '/api/health',
      auth: '/api/auth',
      medicines: '/api/medicines',
      pharmacies: '/api/pharmacies',
      users: '/api/users',
      billing: '/api/billing',
      notifications: '/api/notifications',
      doctors: '/api/doctors'
    }
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  const isMongoDB = db && db.collection && !db.getStats; // Real MongoDB has collection method, simulator has getStats
  const isSimulator = db && db.getStats; // Simulator has getStats method
  
  res.json({ 
    status: 'OK', 
    message: 'MediSync Backend is running',
    timestamp: new Date().toISOString(),
    database: db ? 'Connected' : 'Disconnected',
    storageType: isMongoDB ? 'MongoDB Atlas (Cloud)' : (isSimulator ? 'MongoDB Simulator (Local File)' : 'Not Connected'),
    connectionString: MONGODB_URI ? MONGODB_URI.substring(0, 30) + '...' : 'Not Set'
  });
});

// Database storage status endpoint
app.get('/api/database/status', async (req, res) => {
  try {
    const isMongoDB = db && db.collection && !db.getStats;
    const isSimulator = db && db.getStats;
    
    let stats = {};
    let storageLocation = '';
    
    if (isMongoDB) {
      // Real MongoDB - get collection counts
      const collections = ['users', 'medicines', 'bills', 'emails', 'notifications', 'transactions', 'pharmacies', 'doctors'];
      for (const collName of collections) {
        try {
          const count = await db.collection(collName).countDocuments();
          stats[collName] = count;
        } catch (err) {
          stats[collName] = 0;
        }
      }
      storageLocation = 'MongoDB Atlas Cloud Database';
    } else if (isSimulator) {
      // Simulator - get stats
      stats = db.getStats();
      storageLocation = 'Local File: backend/data/mongodb-simulator/medisync.json';
    }
    
    res.json({
      status: 'OK',
      storageType: isMongoDB ? 'MongoDB Atlas (Cloud)' : (isSimulator ? 'MongoDB Simulator (Local File)' : 'Not Connected'),
      storageLocation: storageLocation,
      connectionString: MONGODB_URI ? (MONGODB_URI.includes('mongodb+srv://') ? 'MongoDB Atlas' : 'Local MongoDB') : 'Not Set',
      isCloudStorage: isMongoDB,
      isLocalStorage: isSimulator,
      collectionStats: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/pharmacies', pharmacyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/auth/users', usersAuthRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/pharmacy', pharmacyManagementRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/real-facilities', realFacilitiesRoutes);
app.use('/api/real-medical-facilities', realMedicalFacilitiesRoutes);
app.use('/api/google-places', googlePlacesRoutes);
app.use('/api/customer-purchases', customerPurchasesRoutes);
app.use('/api/patient-reminders', patientRemindersRoutes);
app.use('/api/real-doctors', realDoctorsRoutes);
app.use('/api/health-records', healthRecordsRoutes);

// Test user creation endpoint (for development only)
app.post('/api/test/create-user', async (req, res) => {
  try {
    const bcrypt = await import('bcryptjs');
    const hashedPassword = await bcrypt.default.hash('111111', 12);
    
    const testUser = {
      _id: `user_${Date.now()}_test`,
      email: 'test@patient.com',
      phone: '9480533033',
      password: hashedPassword,
      userType: 'user',
      name: 'Test Patient',
      createdAt: new Date()
    };
    
    if (db && db.collection) {
      // MongoDB mode
      await db.collection('users').insertOne(testUser);
      res.json({ 
        message: 'Test user created successfully',
        user: { ...testUser, password: '***' }
      });
    } else {
      // Simulator mode
      mongoDBSimulator.insert('users', testUser);
      res.json({ 
        message: 'Test user created in simulator',
        user: { ...testUser, password: '***' }
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
connectToMongo().then(() => {
  console.log(`Attempting to start server on port ${PORT}`);
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    
    // Log WhatsApp service status
    const twilioStatus = twilioWhatsAppService.getServiceStatus();
    console.log(`\n📱 WhatsApp Service Status:`);
    console.log(`   Service: ${twilioStatus.service}`);
    console.log(`   Status: ${twilioStatus.status}`);
    console.log(`   Configured: ${twilioStatus.configured ? '✅ Yes' : '❌ No'}`);
    if (!twilioStatus.configured) {
      console.log(`   💡 To enable: Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM to .env`);
    }
  });
});

export default app;
