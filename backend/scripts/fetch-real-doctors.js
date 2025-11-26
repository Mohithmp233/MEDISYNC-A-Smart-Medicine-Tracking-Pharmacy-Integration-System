#!/usr/bin/env node

import dotenv from 'dotenv';
import { fetchRealDoctorsFromGoogle, saveRealDoctorsToDatabase } from '../services/realDoctorsFetcher.js';

dotenv.config();

console.log('🏥 MediSync - Real Doctors Fetcher');
console.log('==================================\n');

const apiKey = process.env.GOOGLE_PLACES_API_KEY;

if (!apiKey) {
  console.error('❌ ERROR: GOOGLE_PLACES_API_KEY not found in .env file');
  console.error('\nTo fix this:');
  console.error('1. Go to https://console.cloud.google.com');
  console.error('2. Create a new project or select existing one');
  console.error('3. Enable "Places API"');
  console.error('4. Create an API key');
  console.error('5. Add to .env: GOOGLE_PLACES_API_KEY=your_key_here');
  process.exit(1);
}

console.log('✅ Google Places API Key found');
console.log('🔍 Fetching real doctors from Google Places API...\n');

try {
  const doctors = await fetchRealDoctorsFromGoogle();

  if (doctors.length > 0) {
    console.log(`\n✅ Successfully fetched ${doctors.length} REAL doctors`);
    console.log('\n📊 Statistics:');
    
    const states = new Set(doctors.map(d => d.state));
    const specializations = new Set(doctors.map(d => d.specialization));
    const cities = new Set(doctors.map(d => d.city));

    console.log(`   States: ${states.size}`);
    console.log(`   Cities: ${cities.size}`);
    console.log(`   Specializations: ${specializations.size}`);
    console.log(`   Total Doctors: ${doctors.length}`);

    console.log('\n💾 Saving to database...');
    const saved = await saveRealDoctorsToDatabase(doctors);

    if (saved) {
      console.log('✅ Real doctors saved successfully!');
      console.log('\n📍 Sample Doctor:');
      const sample = doctors[0];
      console.log(`   Name: ${sample.name}`);
      console.log(`   Specialization: ${sample.specialization}`);
      console.log(`   Location: ${sample.city}, ${sample.state}`);
      console.log(`   Exact Coordinates: ${sample.latitude.toFixed(6)}°N, ${sample.longitude.toFixed(6)}°E`);
      console.log(`   Rating: ⭐ ${sample.rating}/5`);
      console.log(`   Phone: ${sample.phone}`);
    }
  } else {
    console.error('❌ No doctors found. Check your API key and try again.');
  }
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
