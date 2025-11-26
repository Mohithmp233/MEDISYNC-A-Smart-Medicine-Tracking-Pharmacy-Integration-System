import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const GOOGLE_PLACES_BASE_URL = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';
const GOOGLE_PLACES_DETAILS_URL = 'https://maps.googleapis.com/maps/api/place/details/json';

// All Indian states and major cities
const INDIAN_LOCATIONS = [
  // Andhra Pradesh
  { state: 'Andhra Pradesh', city: 'Visakhapatnam', lat: 17.6869, lng: 83.2185 },
  { state: 'Andhra Pradesh', city: 'Vijayawada', lat: 16.5062, lng: 80.6480 },
  { state: 'Andhra Pradesh', city: 'Tirupati', lat: 13.1939, lng: 79.8941 },
  
  // Arunachal Pradesh
  { state: 'Arunachal Pradesh', city: 'Itanagar', lat: 28.2180, lng: 93.6053 },
  
  // Assam
  { state: 'Assam', city: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  { state: 'Assam', city: 'Dibrugarh', lat: 27.4728, lng: 94.9142 },
  
  // Bihar
  { state: 'Bihar', city: 'Patna', lat: 25.5941, lng: 85.1376 },
  { state: 'Bihar', city: 'Gaya', lat: 24.7955, lng: 84.9994 },
  
  // Chhattisgarh
  { state: 'Chhattisgarh', city: 'Raipur', lat: 21.2514, lng: 81.6296 },
  { state: 'Chhattisgarh', city: 'Bilaspur', lat: 22.0796, lng: 82.1469 },
  
  // Delhi
  { state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.2090 },
  { state: 'Delhi', city: 'Delhi', lat: 28.7041, lng: 77.1025 },
  
  // Goa
  { state: 'Goa', city: 'Panaji', lat: 15.4909, lng: 73.8278 },
  { state: 'Goa', city: 'Vasco da Gama', lat: 15.3867, lng: 73.8245 },
  
  // Gujarat
  { state: 'Gujarat', city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { state: 'Gujarat', city: 'Surat', lat: 21.1458, lng: 72.8479 },
  { state: 'Gujarat', city: 'Vadodara', lat: 22.3072, lng: 73.1812 },
  { state: 'Gujarat', city: 'Rajkot', lat: 22.3039, lng: 70.8022 },
  
  // Haryana
  { state: 'Haryana', city: 'Faridabad', lat: 28.4089, lng: 77.3178 },
  { state: 'Haryana', city: 'Gurgaon', lat: 28.4595, lng: 77.0266 },
  
  // Himachal Pradesh
  { state: 'Himachal Pradesh', city: 'Shimla', lat: 31.7724, lng: 77.1025 },
  
  // Jharkhand
  { state: 'Jharkhand', city: 'Ranchi', lat: 23.3441, lng: 85.3096 },
  { state: 'Jharkhand', city: 'Jamshedpur', lat: 22.8046, lng: 86.1826 },
  
  // Karnataka
  { state: 'Karnataka', city: 'Bangalore', lat: 12.9716, lng: 77.5946 },
  { state: 'Karnataka', city: 'Mangalore', lat: 12.8656, lng: 74.8670 },
  { state: 'Karnataka', city: 'Mysore', lat: 12.2958, lng: 76.6394 },
  { state: 'Karnataka', city: 'Belgaum', lat: 15.8497, lng: 74.4977 },
  
  // Kerala
  { state: 'Kerala', city: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { state: 'Kerala', city: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
  { state: 'Kerala', city: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
  
  // Madhya Pradesh
  { state: 'Madhya Pradesh', city: 'Indore', lat: 22.7196, lng: 75.8577 },
  { state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.1815, lng: 79.9864 },
  
  // Maharashtra
  { state: 'Maharashtra', city: 'Mumbai', lat: 19.0760, lng: 72.8777 },
  { state: 'Maharashtra', city: 'Pune', lat: 18.5204, lng: 73.8567 },
  { state: 'Maharashtra', city: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { state: 'Maharashtra', city: 'Aurangabad', lat: 19.8762, lng: 75.3433 },
  
  // Manipur
  { state: 'Manipur', city: 'Imphal', lat: 24.8170, lng: 94.9062 },
  
  // Meghalaya
  { state: 'Meghalaya', city: 'Shillong', lat: 25.5788, lng: 91.8933 },
  
  // Mizoram
  { state: 'Mizoram', city: 'Aizawl', lat: 23.1815, lng: 92.9789 },
  
  // Nagaland
  { state: 'Nagaland', city: 'Kohima', lat: 25.6114, lng: 94.1086 },
  
  // Odisha
  { state: 'Odisha', city: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
  { state: 'Odisha', city: 'Cuttack', lat: 20.4625, lng: 85.8830 },
  
  // Punjab
  { state: 'Punjab', city: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { state: 'Punjab', city: 'Ludhiana', lat: 30.9010, lng: 75.8573 },
  { state: 'Punjab', city: 'Amritsar', lat: 31.6340, lng: 74.8723 },
  
  // Rajasthan
  { state: 'Rajasthan', city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { state: 'Rajasthan', city: 'Jodhpur', lat: 26.2389, lng: 73.0243 },
  { state: 'Rajasthan', city: 'Udaipur', lat: 24.5854, lng: 73.7125 },
  
  // Sikkim
  { state: 'Sikkim', city: 'Gangtok', lat: 27.5330, lng: 88.6139 },
  
  // Tamil Nadu
  { state: 'Tamil Nadu', city: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { state: 'Tamil Nadu', city: 'Coimbatore', lat: 11.0066, lng: 76.9655 },
  { state: 'Tamil Nadu', city: 'Madurai', lat: 9.9252, lng: 78.1198 },
  
  // Telangana
  { state: 'Telangana', city: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { state: 'Telangana', city: 'Warangal', lat: 17.9689, lng: 79.5941 },
  
  // Tripura
  { state: 'Tripura', city: 'Agartala', lat: 23.8103, lng: 91.2787 },
  
  // Uttar Pradesh
  { state: 'Uttar Pradesh', city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { state: 'Uttar Pradesh', city: 'Kanpur', lat: 26.4499, lng: 80.3319 },
  { state: 'Uttar Pradesh', city: 'Varanasi', lat: 25.3176, lng: 82.9739 },
  { state: 'Uttar Pradesh', city: 'Agra', lat: 27.1767, lng: 78.0081 },
  { state: 'Uttar Pradesh', city: 'Noida', lat: 28.5355, lng: 77.3910 },
  
  // Uttarakhand
  { state: 'Uttarakhand', city: 'Dehradun', lat: 30.3165, lng: 78.0322 },
  
  // West Bengal
  { state: 'West Bengal', city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { state: 'West Bengal', city: 'Asansol', lat: 23.6845, lng: 86.9990 }
];

/**
 * Fetch real doctors from Google Places API for all Indian cities
 */
export async function fetchAllRealDoctorsFromGoogle() {
  console.log(`🔍 Starting to fetch REAL doctors from Google Places API for ALL Indian states and cities...`);
  
  if (!GOOGLE_PLACES_API_KEY) {
    console.error('❌ GOOGLE_PLACES_API_KEY not found in environment variables');
    return [];
  }

  let allDoctors = [];
  let doctorCount = 0;

  for (const location of INDIAN_LOCATIONS) {
    try {
      console.log(`📍 Fetching doctors from ${location.city}, ${location.state}...`);

      const response = await axios.get(GOOGLE_PLACES_BASE_URL, {
        params: {
          location: `${location.lat},${location.lng}`,
          radius: 5000, // 5 km radius
          keyword: 'doctor clinic hospital medical',
          key: GOOGLE_PLACES_API_KEY,
          type: 'health'
        },
        timeout: 5000
      });

      if (response.data.results && response.data.results.length > 0) {
        for (const place of response.data.results) {
          const doctor = {
            _id: place.place_id,
            name: place.name,
            specialization: 'Medical Professional',
            qualification: 'Licensed',
            experience: 0,
            state: location.state,
            city: location.city,
            area: place.vicinity || '',
            phone: place.formatted_phone_number || 'Not available',
            email: place.website || 'Not available',
            clinic: place.name,
            address: place.formatted_address || place.vicinity || '',
            consultationFee: 300,
            rating: place.rating || 0,
            reviews: place.user_ratings_total || 0,
            availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            availableTime: '9:00 AM - 6:00 PM',
            languages: ['English', 'Hindi'],
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng
          };

          allDoctors.push(doctor);
          doctorCount++;
        }

        console.log(`✅ Found ${response.data.results.length} doctors in ${location.city}`);
      }

      // Add delay to avoid API rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));

    } catch (error) {
      console.warn(`⚠️ Error fetching doctors from ${location.city}:`, error.message);
    }
  }

  console.log(`✅ Successfully fetched ${doctorCount} REAL doctors from Google Places API`);
  return allDoctors;
}

/**
 * Save doctors to JSON file
 */
export async function saveDoctorsToFile(doctors) {
  try {
    const filePath = path.join(__dirname, '../data/real-doctors-google-all-states.json');
    
    // Create data directory if it doesn't exist
    const dataDir = path.dirname(filePath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const data = {
      timestamp: new Date().toISOString(),
      totalDoctors: doctors.length,
      doctors: doctors
    };

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    console.log(`✅ Saved ${doctors.length} doctors to ${filePath}`);
    return true;
  } catch (error) {
    console.error('❌ Error saving doctors to file:', error);
    return false;
  }
}

/**
 * Load doctors from file
 */
export function loadDoctorsFromFile() {
  try {
    const filePath = path.join(__dirname, '../data/real-doctors-google-all-states.json');
    
    if (!fs.existsSync(filePath)) {
      console.warn('⚠️ Doctors file not found');
      return [];
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(data);
    console.log(`✅ Loaded ${parsed.doctors.length} doctors from file`);
    return parsed.doctors || [];
  } catch (error) {
    console.error('❌ Error loading doctors from file:', error);
    return [];
  }
}

export default {
  fetchAllRealDoctorsFromGoogle,
  saveDoctorsToFile,
  loadDoctorsFromFile,
  INDIAN_LOCATIONS
};
