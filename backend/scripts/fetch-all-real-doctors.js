import dotenv from 'dotenv';
import { fetchAllRealDoctorsFromGoogle, saveDoctorsToFile, INDIAN_LOCATIONS } from '../services/googleDoctorsFetcher.js';

dotenv.config();

async function main() {
  console.log('🏥 REAL DOCTORS FETCHER - ALL INDIAN STATES & CITIES');
  console.log('=' .repeat(60));
  console.log(`📍 Total locations to search: ${INDIAN_LOCATIONS.length}`);
  console.log(`📍 States covered: ${new Set(INDIAN_LOCATIONS.map(l => l.state)).size}`);
  console.log(`📍 Cities covered: ${INDIAN_LOCATIONS.length}`);
  console.log('=' .repeat(60));

  // Check API key
  if (!process.env.GOOGLE_PLACES_API_KEY) {
    console.error('❌ ERROR: GOOGLE_PLACES_API_KEY not found in .env file');
    console.error('Please add: GOOGLE_PLACES_API_KEY=your_api_key');
    process.exit(1);
  }

  console.log('✅ Google Places API key found');
  console.log('🔍 Starting to fetch REAL doctors from Google Places API...\n');

  try {
    // Fetch all doctors
    const doctors = await fetchAllRealDoctorsFromGoogle();

    if (doctors.length === 0) {
      console.warn('⚠️ No doctors found. Check your API key and internet connection.');
      process.exit(1);
    }

    // Save to file
    const saved = await saveDoctorsToFile(doctors);

    if (!saved) {
      console.error('❌ Failed to save doctors to file');
      process.exit(1);
    }

    // Print statistics
    console.log('\n' + '=' .repeat(60));
    console.log('📊 STATISTICS');
    console.log('=' .repeat(60));
    console.log(`✅ Total doctors fetched: ${doctors.length}`);
    
    // Group by state
    const byState = {};
    doctors.forEach(d => {
      byState[d.state] = (byState[d.state] || 0) + 1;
    });

    console.log(`✅ States covered: ${Object.keys(byState).length}`);
    console.log('\nDoctors by state:');
    Object.entries(byState).sort((a, b) => b[1] - a[1]).forEach(([state, count]) => {
      console.log(`  • ${state}: ${count} doctors`);
    });

    // Group by city
    const byCity = {};
    doctors.forEach(d => {
      byCity[d.city] = (byCity[d.city] || 0) + 1;
    });

    console.log(`\n✅ Cities covered: ${Object.keys(byCity).length}`);
    console.log('\nTop 10 cities by doctor count:');
    Object.entries(byCity).sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([city, count]) => {
      console.log(`  • ${city}: ${count} doctors`);
    });

    // Sample doctor
    if (doctors.length > 0) {
      console.log('\n' + '=' .repeat(60));
      console.log('📋 SAMPLE DOCTOR');
      console.log('=' .repeat(60));
      const sample = doctors[0];
      console.log(`Name: ${sample.name}`);
      console.log(`City: ${sample.city}, ${sample.state}`);
      console.log(`Address: ${sample.address}`);
      console.log(`Phone: ${sample.phone}`);
      console.log(`Rating: ${sample.rating}/5 (${sample.reviews} reviews)`);
      console.log(`Location: ${sample.latitude.toFixed(6)}°, ${sample.longitude.toFixed(6)}°`);
    }

    console.log('\n' + '=' .repeat(60));
    console.log('✅ SUCCESS! Real doctors data saved to:');
    console.log('   /backend/data/real-doctors-google-all-states.json');
    console.log('=' .repeat(60));

  } catch (error) {
    console.error('❌ ERROR:', error.message);
    process.exit(1);
  }
}

main();
