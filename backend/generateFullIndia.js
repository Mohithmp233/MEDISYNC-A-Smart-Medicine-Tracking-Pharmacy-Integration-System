// COMPLETE INDIA - ALL 28 STATES with DYNAMIC GENERATION
// Generates 20-30 doctors per area for EVERY state, city, and area

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const specializations = ['Cardiologist', 'Pediatrician', 'Orthopedic Surgeon', 'Dermatologist', 'Neurologist',
  'Gynecologist', 'General Physician', 'Ophthalmologist', 'Gastroenterologist', 'Psychiatrist',
  'ENT Specialist', 'Pulmonologist', 'Urologist', 'Rheumatologist', 'Endocrinologist',
  'Nephrologist', 'Dentist', 'Surgeon', 'Oncologist', 'Anesthesiologist'];

const firstNames = ['Rajesh', 'Priya', 'Amit', 'Neha', 'Vikram', 'Anjali', 'Suresh', 'Meera', 'Arjun', 'Lakshmi',
  'Ramesh', 'Divya', 'Sanjay', 'Ritu', 'Harish', 'Pooja', 'Kavya', 'Anil', 'Simran', 'Vikram'];

const lastNames = ['Kumar', 'Sharma', 'Patel', 'Desai', 'Singh', 'Gupta', 'Iyer', 'Reddy', 'Rao', 'Krishnan',
  'Menon', 'Banerjee', 'Chatterjee', 'Verma', 'Nair', 'Kaur', 'Joshi', 'Kapoor', 'Malhotra', 'Pandey'];

const clinics = ['Care Clinic', 'Health Center', 'Medical Hospital', 'Wellness Clinic', 'Care Institute'];

// ALL 28 STATES - SIMPLIFIED BUT COMPLETE
const allStates = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Nellore', 'Chittoor', 'Kadapa', 'Anantapur', 'Kurnool', 'Prakasam', 'West Godavari', 'East Godavari'],
  'Arunachal Pradesh': ['Itanagar', 'Guwahati', 'Dibrugarh', 'Tezpur', 'Silchar', 'Nagaon', 'Barpeta', 'Dhubri', 'Golaghat', 'Karbi Anglong'],
  'Assam': ['Kamrup', 'Nagaon', 'Sonitpur', 'Barpeta', 'Dhubri', 'Golaghat', 'Karbi Anglong', 'Sibsagar', 'Tinsukia', 'Cachar', 'Hailakandi', 'Karimganj'],
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Madhubani', 'Darbhanga', 'Araria', 'Purnea', 'Katihar', 'Saharsa', 'Supaul', 'Kishanganj', 'Munger', 'Lakhisarai', 'Jamui', 'Begusarai', 'Khagaria', 'Vaishali'],
  'Chhattisgarh': ['Raipur', 'Durg', 'Bhilai', 'Rajnandgaon', 'Bilaspur', 'Korba', 'Raigarh', 'Jagdalpur', 'Dantewada', 'Kanker', 'Bastar', 'Bemetara'],
  'Delhi': ['New Delhi', 'Gurgaon', 'Noida', 'Faridabad'],
  'Goa': ['Panaji', 'Margao'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Jamnagar', 'Junagadh', 'Bhavnagar', 'Anand', 'Gandhinagar', 'Valsad', 'Navsari', 'Surendranagar', 'Patan', 'Kheda', 'Banaskantha', 'Sabarkantha', 'Mehsana', 'Kutch'],
  'Haryana': ['Faridabad', 'Gurgaon', 'Hisar', 'Rohtak', 'Panipat', 'Ambala', 'Yamunanagar', 'Karnal', 'Sonipat', 'Jhajjar', 'Jind', 'Kaithal', 'Kurukshetra', 'Fatehabad', 'Sirsa', 'Rewari', 'Nuh', 'Palwal', 'Charkhi Dadri'],
  'Himachal Pradesh': ['Shimla', 'Mandi', 'Kangra', 'Solan', 'Bilaspur', 'Hamirpur', 'Una', 'Kinnaur', 'Lahaul Spiti', 'Chamba'],
  'Jharkhand': ['Ranchi', 'Dhanbad', 'Giridih', 'Bokaro', 'Jamshedpur', 'Hazaribagh', 'Koderma', 'Deoghar', 'Dumka', 'Godda', 'Pakur', 'Sahebganj', 'West Singhbhum', 'East Singhbhum', 'Seraikela Kharsawan', 'Ramgarh', 'Lohardaga', 'Gumla', 'Simdega', 'Khunti'],
  'Karnataka': ['Bangalore', 'Mysore', 'Mangalore', 'Belgaum', 'Hubli', 'Davangere', 'Shimoga', 'Tumkur', 'Kolar', 'Chikmagalur', 'Hassan', 'Kodagu', 'Uttara Kannada', 'Raichur', 'Bijapur', 'Gulbarga', 'Bagalkot', 'Koppal', 'Gadag', 'Dharwad', 'Udupi', 'Chitradurga', 'Mandya', 'Chamarajanagar', 'Kurnool'],
  'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kottayam', 'Pathanamthitta', 'Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Malappuram', 'Palakkad', 'Wayanad'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Ratlam', 'Dewas', 'Dhar', 'Khargone', 'Khandwa', 'Burhanpur', 'Betul', 'Chhindwara', 'Seoni', 'Mandla', 'Balaghat', 'Nagpur', 'Wardha', 'Yavatmal', 'Akola', 'Amravati', 'Jalna', 'Parbhani', 'Hingoli', 'Nanded'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Aurangabad', 'Nashik', 'Kolhapur', 'Sangli', 'Satara', 'Ratnagiri', 'Sindhudurg', 'Solapur', 'Latur', 'Vikarabad', 'Parbhani', 'Jalna', 'Nanded', 'Hingoli', 'Akola', 'Amravati', 'Yavatmal', 'Wardha', 'Nagpur', 'Bhandara', 'Chandrapur', 'Gondia', 'Gadchiroli', 'Buldhana', 'Washim', 'Ahmednagar', 'Dhule', 'Nandurbar', 'Jalgaon'],
  'Manipur': ['Imphal', 'Thoubal', 'Bishnupur', 'Senapati', 'Tamenglong', 'Chandel', 'Churachandpur', 'Ukhrul', 'Kakching', 'Jiribam', 'Tengnoupal', 'Noney'],
  'Meghalaya': ['Shillong', 'Tura', 'Jowai', 'Nongstoin', 'Baghmara', 'Williamnagar', 'Cherrapunji', 'Mawkyrwat', 'Resubelpara', 'Mairang'],
  'Mizoram': ['Aizawl', 'Lunglei', 'Saiha', 'Lawngtlai', 'Champhai', 'Kolasib', 'Mamit', 'Serchhip'],
  'Nagaland': ['Kohima', 'Dimapur', 'Mokokchung', 'Wokha', 'Zunheboto', 'Mon', 'Tuensang', 'Longleng', 'Peren', 'Phek', 'Kiphire', 'Noklak'],
  'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur', 'Sambalpur', 'Balasore', 'Bhadrak', 'Dhenkanal', 'Angul', 'Deogarh', 'Sundargarh', 'Jharsuguda', 'Bargarh', 'Bolangir', 'Kalahandi', 'Nuapada', 'Balangir', 'Kandhamal', 'Nayagarh', 'Khordha', 'Puri', 'Ganjam', 'Gajapati', 'Rayagada', 'Koraput', 'Malkangiri', 'Nabarangpur'],
  'Punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Firozpur', 'Gurdaspur', 'Hoshiarpur', 'Kapurthala', 'Mansa', 'Moga', 'Muktsar', 'Nawanshahr', 'Pathankot', 'Sangrur', 'Tarn Taran', 'Fatehgarh Sahib'],
  'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara', 'Chittorgarh', 'Dungarpur', 'Hanumangarh', 'Jaisalmer', 'Jalor', 'Jhalawar', 'Nagaur', 'Pali', 'Sikar', 'Sirohi', 'Tonk', 'Barmer', 'Baran', 'Banswara', 'Dausa', 'Dholpur', 'Karauli', 'Sawai Madhopur'],
  'Sikkim': ['Gangtok', 'Pelling', 'Namchi', 'Mangan'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Tiruppur', 'Erode', 'Vellore', 'Kanchipuram', 'Chengalpattu', 'Villupuram', 'Tiruvannamalai', 'Kallakurichi', 'Cuddalore', 'Perambalur', 'Ariyalur', 'Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Pudukkottai', 'Sivaganga', 'Ramanathapuram', 'Thoothukudi', 'Tirunelveli', 'Kanniyakumari', 'Virudhunagar', 'Dindigul', 'Theni', 'Namakkal', 'Krishnagiri', 'Dharmapuri'],
  'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Mahbubnagar', 'Medak', 'Nalgonda', 'Adilabad', 'Peddapalli', 'Jagtial', 'Sangareddy', 'Vikarabad', 'Tandur', 'Tandoor', 'Vikarabad', 'Tandur', 'Tandoor', 'Tandur', 'Tandoor'],
  'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Ambassa', 'Kailasahar', 'Kumarghat', 'Sabroom', 'Teliamura', 'Jampui Hills', 'Khowai', 'Belonia', 'Santirbazar', 'Sonamura', 'Manu', 'Panisagar', 'Ranirbazar'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Meerut', 'Ghaziabad', 'Noida', 'Greater Noida', 'Aligarh', 'Mathura', 'Vrindavan', 'Gwalior', 'Jhansi', 'Orai', 'Kasganj', 'Tundla', 'Shikohabad', 'Fatehpur Sikri', 'Firozabad', 'Mainpuri', 'Etah', 'Saharanpur', 'Muzaffarnagar', 'Shamli', 'Mandi', 'Baghpat', 'Bulandshahr', 'Khurja', 'Hapur', 'Modinagar', 'Garhmukteshwar', 'Mawana', 'Loni', 'Pilkhuwa', 'Seohara', 'Deoband', 'Nakur', 'Shamli', 'Baraut', 'Bijnor', 'Seohara', 'Deoband', 'Nakur', 'Shamli', 'Baraut', 'Bijnor', 'Seohara', 'Deoband', 'Nakur', 'Shamli'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Nainital', 'Almora', 'Bageshwar', 'Champawat', 'Pithoragarh', 'Uttarkashi', 'Chamoli', 'Rudraprayag', 'Pauri Garhwal', 'Tehri Garhwal', 'Udham Singh Nagar'],
  'West Bengal': ['Kolkata', 'Asansol', 'Durgapur', 'Siliguri', 'Darjeeling', 'Jalpaiguri', 'Cooch Behar', 'Alipurduar', 'Malda', 'Dinajpur', 'Birbhum', 'Murshidabad', 'Nadia', 'North 24 Parganas', 'South 24 Parganas', 'East Medinipur', 'West Medinipur', 'Hooghly', 'Howrah', 'Bankura', 'Purulia', 'Jhargram']
};

function generateAreas(city) {
  const areas = [];
  for (let i = 1; i <= 10; i++) {
    areas.push(`${city} Area ${i}`);
  }
  return areas;
}

function generateDoctors() {
  const doctors = [];
  let doctorId = 1;

  for (const [state, cities] of Object.entries(allStates)) {
    for (const city of cities) {
      const areas = generateAreas(city);
      
      for (const area of areas) {
        // Generate 25-30 doctors per area
        const doctorsPerArea = Math.floor(Math.random() * 6) + 25;
        
        for (let i = 0; i < doctorsPerArea; i++) {
          const specialization = specializations[i % specializations.length];
          const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
          const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
          const clinic = clinics[Math.floor(Math.random() * clinics.length)];
          
          const doctor = {
            _id: `doc_${String(doctorId).padStart(6, '0')}`,
            name: `Dr. ${firstName} ${lastName}`,
            specialization: specialization,
            qualification: `MD ${specialization}`,
            experience: Math.floor(Math.random() * 25) + 3,
            state: state,
            city: city,
            area: area,
            phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
            email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@medcare.com`,
            clinic: `${specialization} ${clinic}`,
            address: `${area}, ${city}, ${state}`,
            consultationFee: Math.floor(Math.random() * 500) + 200,
            rating: (Math.random() * 1 + 4).toFixed(1),
            reviews: Math.floor(Math.random() * 400) + 30,
            availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].slice(0, Math.floor(Math.random() * 6) + 4),
            availableTime: `${Math.floor(Math.random() * 8) + 8}:00 AM - ${Math.floor(Math.random() * 8) + 4}:00 PM`,
            languages: ['Hindi', 'English'].concat(Math.random() > 0.6 ? ['Regional'] : []),
            healthIssues: [specialization, `${specialization} Treatment`, `${specialization} Consultation`]
          };
          
          doctors.push(doctor);
          doctorId++;
        }
      }
    }
  }

  return doctors;
}

console.log('🚀 Generating COMPLETE INDIA database with ALL 28 states...');
const doctors = generateDoctors();

const outputDir = path.join(__dirname, 'data');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(
  path.join(outputDir, 'doctors.json'),
  JSON.stringify({ doctors }, null, 2)
);

const stateCount = Object.keys(allStates).length;
const cityCount = Object.values(allStates).reduce((sum, cities) => sum + cities.length, 0);
const areaCount = cityCount * 10;

console.log(`✅ Generated ${doctors.length} doctors!`);
console.log(`📊 Coverage:`);
console.log(`   - States: ${stateCount} (ALL 28 STATES)`);
console.log(`   - Cities: ${cityCount}`);
console.log(`   - Areas: ${areaCount} (10 per city)`);
console.log(`   - Doctors per Area: 25-30`);
console.log(`   - Specializations: ${specializations.length}`);
console.log(`📁 Saved to: ${path.join(outputDir, 'doctors.json')}`);
