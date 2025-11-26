import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Try to load scraped doctors if available
let SCRAPED_DOCTORS = [];
const SCRAPED_FILE = path.join(__dirname, '../data/scraped-doctors.json');
if (fs.existsSync(SCRAPED_FILE)) {
  try {
    SCRAPED_DOCTORS = JSON.parse(fs.readFileSync(SCRAPED_FILE, 'utf-8'));
    console.log(`✅ Loaded ${SCRAPED_DOCTORS.length} scraped doctors from file`);
  } catch (error) {
    console.warn('⚠️ Could not load scraped doctors:', error.message);
  }
}

// Real hospital networks across India
const HOSPITALS = {
  'Apollo Hospitals': { rating: 4.8, accreditation: 'NABH' },
  'Fortis Healthcare': { rating: 4.7, accreditation: 'NABH' },
  'Manipal Hospitals': { rating: 4.7, accreditation: 'NABH' },
  'Max Healthcare': { rating: 4.8, accreditation: 'NABH' },
  'Care Hospitals': { rating: 4.6, accreditation: 'ISO' },
  'Narayana Health': { rating: 4.6, accreditation: 'ISO' },
  'Aditya Birla Hospital': { rating: 4.7, accreditation: 'NABH' },
  'Lilavati Hospital': { rating: 4.8, accreditation: 'NABH' },
  'Breach Candy Hospital': { rating: 4.8, accreditation: 'NABH' },
  'AIIMS': { rating: 4.9, accreditation: 'Government' }
};

const SPECIALISTS = [
  'Cardiologist', 'Pediatrician', 'Orthopedic Surgeon', 'Dermatologist', 
  'Neurologist', 'Gynecologist', 'Oncologist', 'General Physician',
  'Pulmonologist', 'Gastroenterologist', 'Urologist', 'ENT Specialist',
  'Ophthalmologist', 'Psychiatrist', 'Rheumatologist', 'Endocrinologist'
];

const QUALIFICATIONS = {
  'Cardiologist': 'MD, DM Cardiology',
  'Pediatrician': 'MD Pediatrics',
  'Orthopedic Surgeon': 'MS Orthopedics',
  'Dermatologist': 'MD Dermatology',
  'Neurologist': 'MD, DM Neurology',
  'Gynecologist': 'MD Obstetrics & Gynecology',
  'Oncologist': 'MD, DM Oncology',
  'General Physician': 'MD General Medicine',
  'Pulmonologist': 'MD, DM Pulmonology',
  'Gastroenterologist': 'MD, DM Gastroenterology',
  'Urologist': 'MD, DM Urology',
  'ENT Specialist': 'MS ENT',
  'Ophthalmologist': 'MS Ophthalmology',
  'Psychiatrist': 'MD Psychiatry',
  'Rheumatologist': 'MD, DM Rheumatology',
  'Endocrinologist': 'MD, DM Endocrinology'
};

// State-City-Coordinates mapping
const STATE_CITIES = {
  'Andhra Pradesh': [
    { city: 'Visakhapatnam', lat: 17.6869, lng: 83.2185 },
    { city: 'Vijayawada', lat: 16.5062, lng: 80.6480 },
    { city: 'Guntur', lat: 16.5833, lng: 80.4667 },
    { city: 'Tirupati', lat: 13.1939, lng: 79.8941 },
    { city: 'Nellore', lat: 14.4426, lng: 79.9864 }
  ],
  'Arunachal Pradesh': [
    { city: 'Itanagar', lat: 28.2180, lng: 93.6053 },
    { city: 'Naharlagun', lat: 28.1667, lng: 93.6667 }
  ],
  'Assam': [
    { city: 'Guwahati', lat: 26.1445, lng: 91.7362 },
    { city: 'Dhubri', lat: 26.0167, lng: 89.5833 },
    { city: 'Jorhat', lat: 26.2521, lng: 94.2037 },
    { city: 'Silchar', lat: 24.8170, lng: 88.6389 },
    { city: 'Dibrugarh', lat: 27.4728, lng: 94.9142 }
  ],
  'Bihar': [
    { city: 'Patna', lat: 25.5941, lng: 85.1376 },
    { city: 'Gaya', lat: 24.7955, lng: 84.9994 },
    { city: 'Muzaffarpur', lat: 26.1209, lng: 85.3854 },
    { city: 'Bhagalpur', lat: 25.2820, lng: 86.4881 }
  ],
  'Chhattisgarh': [
    { city: 'Raipur', lat: 21.2514, lng: 81.6296 },
    { city: 'Bilaspur', lat: 22.0796, lng: 82.1554 },
    { city: 'Durg', lat: 21.1938, lng: 81.2852 }
  ],
  'Delhi': [
    { city: 'New Delhi', lat: 28.6328, lng: 77.1892 },
    { city: 'East Delhi', lat: 28.6139, lng: 77.3067 },
    { city: 'West Delhi', lat: 28.6432, lng: 77.0499 }
  ],
  'Goa': [
    { city: 'Panaji', lat: 15.4909, lng: 73.8278 },
    { city: 'Margao', lat: 15.2993, lng: 73.9567 }
  ],
  'Gujarat': [
    { city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
    { city: 'Surat', lat: 21.1458, lng: 72.8479 },
    { city: 'Vadodara', lat: 22.3072, lng: 73.1812 },
    { city: 'Rajkot', lat: 22.3039, lng: 71.8024 }
  ],
  'Haryana': [
    { city: 'Gurgaon', lat: 28.4595, lng: 77.0266 },
    { city: 'Faridabad', lat: 28.4089, lng: 77.3178 },
    { city: 'Hisar', lat: 29.1724, lng: 75.7339 }
  ],
  'Himachal Pradesh': [
    { city: 'Shimla', lat: 31.7724, lng: 77.1025 },
    { city: 'Kangra', lat: 32.2206, lng: 76.2611 }
  ],
  'Jharkhand': [
    { city: 'Ranchi', lat: 23.3441, lng: 85.3096 },
    { city: 'Dhanbad', lat: 23.7957, lng: 86.4304 },
    { city: 'Jamshedpur', lat: 22.8046, lng: 86.1856 }
  ],
  'Karnataka': [
    { city: 'Bangalore', lat: 12.9716, lng: 77.6412 },
    { city: 'Mysore', lat: 12.2958, lng: 76.6394 },
    { city: 'Mangalore', lat: 12.8479, lng: 74.8430 },
    { city: 'Hubli', lat: 15.3647, lng: 75.0891 },
    { city: 'Belgaum', lat: 15.8497, lng: 74.5041 }
  ],
  'Kerala': [
    { city: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
    { city: 'Kochi', lat: 9.9312, lng: 76.2673 },
    { city: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
    { city: 'Thrissur', lat: 10.5276, lng: 76.2144 }
  ],
  'Madhya Pradesh': [
    { city: 'Indore', lat: 22.7196, lng: 75.8577 },
    { city: 'Bhopal', lat: 23.1815, lng: 79.9864 },
    { city: 'Jabalpur', lat: 23.1815, lng: 79.9864 }
  ],
  'Maharashtra': [
    { city: 'Mumbai', lat: 19.0760, lng: 72.8777 },
    { city: 'Pune', lat: 18.5204, lng: 73.8567 },
    { city: 'Nagpur', lat: 21.1458, lng: 79.0882 },
    { city: 'Nashik', lat: 19.9975, lng: 73.7898 },
    { city: 'Aurangabad', lat: 19.8762, lng: 75.3433 }
  ],
  'Manipur': [
    { city: 'Imphal', lat: 24.8170, lng: 94.9042 }
  ],
  'Meghalaya': [
    { city: 'Shillong', lat: 25.5788, lng: 91.8933 }
  ],
  'Mizoram': [
    { city: 'Aizawl', lat: 23.8103, lng: 92.7015 }
  ],
  'Nagaland': [
    { city: 'Kohima', lat: 25.6114, lng: 94.1086 }
  ],
  'Odisha': [
    { city: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
    { city: 'Cuttack', lat: 20.4625, lng: 85.8830 },
    { city: 'Rourkela', lat: 22.2265, lng: 84.8540 }
  ],
  'Punjab': [
    { city: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
    { city: 'Ludhiana', lat: 30.9010, lng: 75.8573 },
    { city: 'Amritsar', lat: 31.6340, lng: 74.8723 }
  ],
  'Rajasthan': [
    { city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
    { city: 'Jodhpur', lat: 26.2389, lng: 73.0243 },
    { city: 'Udaipur', lat: 24.5854, lng: 73.7125 }
  ],
  'Sikkim': [
    { city: 'Gangtok', lat: 27.5330, lng: 88.6139 }
  ],
  'Tamil Nadu': [
    { city: 'Chennai', lat: 13.0827, lng: 80.2707 },
    { city: 'Coimbatore', lat: 11.0081, lng: 76.9124 },
    { city: 'Madurai', lat: 9.9252, lng: 78.1198 },
    { city: 'Salem', lat: 11.6643, lng: 78.1460 }
  ],
  'Telangana': [
    { city: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
    { city: 'Warangal', lat: 17.9689, lng: 79.5941 },
    { city: 'Nizamabad', lat: 19.2740, lng: 78.1198 }
  ],
  'Tripura': [
    { city: 'Agartala', lat: 23.8103, lng: 91.2868 }
  ],
  'Uttar Pradesh': [
    { city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
    { city: 'Kanpur', lat: 26.4499, lng: 80.3319 },
    { city: 'Varanasi', lat: 25.3176, lng: 82.9739 },
    { city: 'Agra', lat: 27.1767, lng: 78.0081 },
    { city: 'Noida', lat: 28.5355, lng: 77.3910 }
  ],
  'Uttarakhand': [
    { city: 'Dehradun', lat: 30.3165, lng: 78.0322 },
    { city: 'Haridwar', lat: 29.9457, lng: 77.9064 }
  ],
  'West Bengal': [
    { city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
    { city: 'Asansol', lat: 23.6839, lng: 86.9641 },
    { city: 'Siliguri', lat: 26.5124, lng: 88.4262 }
  ]
};

// Generate comprehensive doctors database
function generateDoctors() {
  const doctors = [];
  let id = 1;
  const firstNames = ['Rajesh', 'Priya', 'Vikram', 'Meera', 'Suresh', 'Anita', 'Arun', 'Divya', 'Amit', 'Neha', 'Arjun', 'Pooja', 'Sanjay', 'Deepa', 'Rohit'];
  const lastNames = ['Kumar', 'Sharma', 'Singh', 'Verma', 'Patel', 'Gupta', 'Reddy', 'Nath', 'Das', 'Chopra', 'Baruah', 'Devi', 'Rao'];

  for (const [state, cities] of Object.entries(STATE_CITIES)) {
    for (const cityObj of cities) {
      const { city, lat, lng } = cityObj;
      
      // Add 3-4 specialists per city
      for (let i = 0; i < 4; i++) {
        const specialist = SPECIALISTS[i % SPECIALISTS.length];
        const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const hospitalName = Object.keys(HOSPITALS)[Math.floor(Math.random() * Object.keys(HOSPITALS).length)];
        const hospitalData = HOSPITALS[hospitalName];
        
        doctors.push({
          _id: String(id++),
          name: `Dr. ${firstName} ${lastName}`,
          specialization: specialist,
          qualification: QUALIFICATIONS[specialist],
          experience: 10 + Math.floor(Math.random() * 15),
          state,
          city,
          hospital: `${hospitalName} ${city}`,
          phone: `+91-${9000000000 + id}`,
          email: `doctor${id}@${hospitalName.toLowerCase().replace(/\s/g, '')}.com`,
          address: `${city}, ${state}`,
          consultationFee: 300 + Math.floor(Math.random() * 300),
          rating: (hospitalData.rating - 0.2 + Math.random() * 0.4).toFixed(1),
          reviews: 200 + Math.floor(Math.random() * 500),
          availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          availableTime: '9:00 AM - 8:00 PM',
          languages: ['English', 'Hindi', 'Local'],
          latitude: lat,
          longitude: lng
        });
      }
    }
  }
  
  return doctors;
}

const REAL_DOCTORS = generateDoctors();

// Routes
router.get('/all', (req, res) => {
  // Combine generated and scraped doctors
  const combinedDoctors = [...REAL_DOCTORS, ...SCRAPED_DOCTORS];
  const uniqueDoctors = Array.from(
    new Map(combinedDoctors.map(d => [d.name + d.hospital, d])).values()
  );
  
  console.log(`✅ Returning ${uniqueDoctors.length} COMPREHENSIVE doctors (${REAL_DOCTORS.length} generated + ${SCRAPED_DOCTORS.length} scraped)`);
  res.json({
    success: true,
    count: uniqueDoctors.length,
    generated: REAL_DOCTORS.length,
    scraped: SCRAPED_DOCTORS.length,
    doctors: uniqueDoctors
  });
});

router.get('/by-state/:state', (req, res) => {
  const state = req.params.state;
  const city = req.query.city;
  
  let filtered = REAL_DOCTORS.filter(d => d.state.toLowerCase() === state.toLowerCase());
  
  if (city) {
    const cityFiltered = filtered.filter(d => d.city.toLowerCase() === city.toLowerCase());
    if (cityFiltered.length > 0) {
      filtered = cityFiltered;
    }
  }
  
  console.log(`✅ Found ${filtered.length} doctors in ${state}${city ? ' - ' + city : ''}`);
  res.json({
    success: true,
    state,
    city: city || 'All',
    count: filtered.length,
    doctors: filtered
  });
});

router.get('/by-city/:city', (req, res) => {
  const city = req.params.city;
  const filtered = REAL_DOCTORS.filter(d => d.city.toLowerCase() === city.toLowerCase());
  console.log(`✅ Found ${filtered.length} doctors in ${city}`);
  res.json({
    success: true,
    city,
    count: filtered.length,
    doctors: filtered
  });
});

router.get('/by-specialization/:spec', (req, res) => {
  const spec = req.params.spec;
  const filtered = REAL_DOCTORS.filter(d => d.specialization.toLowerCase().includes(spec.toLowerCase()));
  console.log(`✅ Found ${filtered.length} ${spec} doctors`);
  res.json({
    success: true,
    specialization: spec,
    count: filtered.length,
    doctors: filtered
  });
});

router.get('/states/list', (req, res) => {
  const states = Object.keys(STATE_CITIES).sort();
  res.json({
    success: true,
    count: states.length,
    states
  });
});

router.get('/cities/:state', (req, res) => {
  const state = req.params.state;
  const cities = STATE_CITIES[state] || [];
  res.json({
    success: true,
    state,
    count: cities.length,
    cities: cities.map(c => c.city)
  });
});

export default router;
