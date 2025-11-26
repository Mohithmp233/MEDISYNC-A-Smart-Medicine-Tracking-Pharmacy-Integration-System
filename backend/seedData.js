import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import { config } from './config.js';

async function seedDatabase() {
  try {
    const client = new MongoClient(config.MONGODB_URI);
    await client.connect();
    console.log('Connected to MongoDB for seeding...');
    
    const db = client.db();
    
    // Clear existing data
    await db.collection('users').deleteMany({});
    await db.collection('pharmacies').deleteMany({});
    await db.collection('medicines').deleteMany({});
    
    console.log('Cleared existing data...');
    
    // Create sample pharmacies
    const pharmacy1 = await db.collection('pharmacies').insertOne({
      name: 'MediCare Pharmacy',
      location: {
        address: '123 Main Street, Downtown',
        coordinates: { lat: 40.7128, lng: -74.0060 }
      },
      contact: {
        phone: '+1-555-0123',
        email: 'info@medicare-pharmacy.com'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    const pharmacy2 = await db.collection('pharmacies').insertOne({
      name: 'HealthFirst Pharmacy',
      location: {
        address: '456 Oak Avenue, Uptown',
        coordinates: { lat: 40.7589, lng: -73.9851 }
      },
      contact: {
        phone: '+1-555-0456',
        email: 'contact@healthfirst-pharmacy.com'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    console.log('Created sample pharmacies...');
    
    console.log('No sample users created - users will register themselves');
    
    // Create sample medicines
    const medicines = [
      {
        name: 'Paracetamol 500mg',
        genericName: 'Acetaminophen',
        category: 'Pain Relief',
        description: 'Used to treat pain and fever',
        dosage: '1-2 tablets every 4-6 hours',
        expiryDate: new Date('2025-12-31'),
        price: 5.99,
        stock: 150,
        pharmacyId: pharmacy1.insertedId,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Ibuprofen 400mg',
        genericName: 'Ibuprofen',
        category: 'Pain Relief',
        description: 'Anti-inflammatory pain reliever',
        dosage: '1 tablet every 6-8 hours',
        expiryDate: new Date('2025-10-15'),
        price: 7.99,
        stock: 100,
        pharmacyId: pharmacy1.insertedId,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Amoxicillin 250mg',
        genericName: 'Amoxicillin',
        category: 'Antibiotics',
        description: 'Broad-spectrum antibiotic',
        dosage: '1 capsule 3 times daily',
        expiryDate: new Date('2024-06-30'),
        price: 15.99,
        stock: 75,
        pharmacyId: pharmacy1.insertedId,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Omeprazole 20mg',
        genericName: 'Omeprazole',
        category: 'Gastrointestinal',
        description: 'Proton pump inhibitor for acid reflux',
        dosage: '1 capsule daily',
        expiryDate: new Date('2026-03-15'),
        price: 12.99,
        stock: 60,
        pharmacyId: pharmacy2.insertedId,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Cetirizine 10mg',
        genericName: 'Cetirizine',
        category: 'Antihistamine',
        description: 'Non-drowsy allergy relief',
        dosage: '1 tablet daily',
        expiryDate: new Date('2025-08-20'),
        price: 8.99,
        stock: 120,
        pharmacyId: pharmacy2.insertedId,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('medicines').insertMany(medicines);
    
    console.log('Created sample medicines...');
    
    console.log('\n✅ Database seeded successfully!');
    console.log('\nSample Data Created:');
    console.log(`- ${await db.collection('pharmacies').countDocuments()} pharmacies`);
    console.log(`- ${await db.collection('users').countDocuments()} users (users will register themselves)`);
    console.log(`- ${await db.collection('medicines').countDocuments()} medicines`);
    
    console.log('\nNext Steps:');
    console.log('1. Start your frontend application');
    console.log('2. Users can now create their own accounts');
    console.log('3. No sample accounts - all users will be real registrations');
    
    await client.close();
    
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seeding function
seedDatabase();
