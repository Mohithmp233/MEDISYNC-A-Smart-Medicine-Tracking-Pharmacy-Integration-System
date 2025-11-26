// Script to generate comprehensive doctors database
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const specializations = [
  'Cardiologist', 'Pediatrician', 'Orthopedic Surgeon', 'Dermatologist', 'Neurologist',
  'Gynecologist', 'General Physician', 'Ophthalmologist', 'Gastroenterologist', 'Psychiatrist',
  'ENT Specialist', 'Pulmonologist', 'Urologist', 'Rheumatologist', 'Endocrinologist',
  'Nephrologist', 'Dentist', 'Surgeon', 'Oncologist', 'Anesthesiologist'
];

const firstNames = [
  'Rajesh', 'Priya', 'Amit', 'Neha', 'Vikram', 'Anjali', 'Suresh', 'Meera', 'Arjun', 'Lakshmi',
  'Ramesh', 'Divya', 'Sanjay', 'Ritu', 'Harish', 'Pooja', 'Kavya', 'Anil', 'Simran', 'Vikram',
  'Neha', 'Rajesh', 'Priya', 'Arun', 'Simran', 'Arun', 'Sneha', 'Rahul', 'Ananya', 'Sanjay',
  'Priya', 'Nikhil', 'Anjali', 'Vikram', 'Meera', 'Arjun', 'Kavya', 'Rohan', 'Meera', 'Nikhil'
];

const lastNames = [
  'Kumar', 'Sharma', 'Patel', 'Desai', 'Singh', 'Gupta', 'Iyer', 'Reddy', 'Rao', 'Krishnan',
  'Menon', 'Banerjee', 'Chatterjee', 'Verma', 'Nair', 'Kaur', 'Joshi', 'Kapoor', 'Malhotra', 'Pandey'
];

const clinics = [
  'Care Clinic', 'Health Center', 'Medical Hospital', 'Wellness Clinic', 'Care Institute',
  'Health Plus', 'Medical Center', 'Advanced Clinic', 'Prime Health', 'City Medical'
];

const statesCities = {
  'Delhi': ['New Delhi', 'Gurgaon', 'Noida', 'Faridabad'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Aurangabad'],
  'Karnataka': ['Bangalore', 'Mysore', 'Mangalore', 'Belgaum'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem'],
  'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi', 'Agra'],
  'West Bengal': ['Kolkata', 'Asansol', 'Durgapur', 'Siliguri'],
  'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota'],
  'Punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar'],
  'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'],
  'Haryana': ['Faridabad', 'Gurgaon', 'Hisar', 'Rohtak'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Nellore'],
  'Jharkhand': ['Ranchi', 'Dhanbad', 'Giridih', 'Bokaro'],
  'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Nagaon'],
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Nainital'],
  'Himachal Pradesh': ['Shimla', 'Mandi', 'Kangra', 'Solan'],
  'Goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Ponda']
};

const areas = {
  'New Delhi': ['Connaught Place', 'Karol Bagh', 'Dwarka', 'Rohini', 'Pitampura', 'Saket', 'Vasant Kunj', 'Greater Kailash', 'Lajpat Nagar', 'Hauz Khas'],
  'Gurgaon': ['DLF Phase 3', 'Sector 18', 'Sector 31', 'Sector 44', 'Sector 52', 'Sector 62', 'Cyber Hub', 'Golf Course Road', 'MG Road', 'Sector 15'],
  'Noida': ['Sector 18', 'Sector 62', 'Sector 50', 'Sector 51', 'Sector 52', 'Sector 53', 'Sector 54', 'Sector 55', 'Sector 56', 'Sector 57'],
  'Mumbai': ['Bandra', 'Andheri', 'Powai', 'Dadar', 'Fort', 'Marine Drive', 'Worli', 'Navi Mumbai', 'Thane', 'Vile Parle'],
  'Pune': ['Koregaon Park', 'Viman Nagar', 'Kalyani Nagar', 'Kothrud', 'Shivajinagar', 'Deccan', 'Bund Garden', 'Aundh', 'Pashan', 'Hadapsar'],
  'Bangalore': ['Indiranagar', 'Whitefield', 'Koramangala', 'Bellandur', 'Sarjapur', 'Marathahalli', 'MG Road', 'Brigade Road', 'Jayanagar', 'Malleswaram'],
  'Chennai': ['Nungambakkam', 'Mylapore', 'Alwarpet', 'Teynampet', 'Egmore', 'Triplicane', 'George Town', 'Purasawalkam', 'Aminjikarai', 'Vepery'],
  'Hyderabad': ['HITEC City', 'Jubilee Hills', 'Banjara Hills', 'Madhapur', 'Gachibowli', 'Kondapur', 'Manikonda', 'Nanakramguda', 'Raidurgam', 'Tellapur'],
  'Ahmedabad': ['Satellite', 'Thaltej', 'Vastrapur', 'Bodakdev', 'Ambli', 'Iscon', 'Mithakhali', 'Navrangpura', 'Paldi', 'Rajpur'],
  'Surat': ['Adajan', 'Athwa Lines', 'Vesu', 'Magdalla', 'Katargam', 'Urvashi Complex', 'Piplod', 'Mota Varachha', 'Chuna Bhatti', 'Varachha'],
  'Lucknow': ['Gomti Nagar', 'Indira Nagar', 'Hazratganj', 'Alambagh', 'Charbagh', 'Aliganj', 'Ashok Marg', 'Nishatganj', 'Rajajipuram', 'Vibhuti Khand'],
  'Kolkata': ['Ballygunge', 'Park Circus', 'Alipore', 'Behala', 'Tollygunge', 'Jadavpur', 'Kasba', 'Dhakuria', 'Rabindra Sarovar', 'Gariahat'],
  'Jaipur': ['C-Scheme', 'Bani Park', 'Malviya Nagar', 'Adarsh Nagar', 'Ashok Nagar', 'Bapu Nagar', 'Bhankrota', 'Brahmpuri', 'Civil Lines', 'Durgapura'],
  'Kochi': ['Fort Kochi', 'Ernakulathappan', 'Mattancherry', 'Willingdon Island', 'Kakkanad', 'Palarivattom', 'Kacheripady', 'Panampilly Nagar', 'Vyttila', 'Edappally'],
  'Chandigarh': ['Sector 17', 'Sector 35', 'Sector 1', 'Sector 2', 'Sector 3', 'Sector 4', 'Sector 5', 'Sector 6', 'Sector 7', 'Sector 8']
};

const healthIssues = {
  'Cardiologist': ['Heart Disease', 'Chest Pain', 'High Blood Pressure', 'Arrhythmia', 'Heart Attack Prevention'],
  'Pediatrician': ['Fever in Children', 'Cough', 'Diarrhea', 'Vaccination', 'Growth Issues'],
  'Orthopedic Surgeon': ['Back Pain', 'Joint Pain', 'Fracture', 'Arthritis', 'Knee Pain'],
  'Dermatologist': ['Acne', 'Eczema', 'Psoriasis', 'Hair Loss', 'Skin Allergy'],
  'Neurologist': ['Headache', 'Migraine', 'Epilepsy', 'Vertigo', 'Memory Loss'],
  'Gynecologist': ['Pregnancy', 'Gynecological Issues', 'Menstrual Problems', 'Infertility', 'Women Health'],
  'General Physician': ['Fever', 'Cold', 'Cough', 'General Checkup', 'Flu'],
  'Ophthalmologist': ['Eye Pain', 'Blurred Vision', 'Cataract', 'Glaucoma', 'Myopia'],
  'Gastroenterologist': ['Stomach Pain', 'Acidity', 'Diarrhea', 'Constipation', 'Ulcer'],
  'Psychiatrist': ['Depression', 'Anxiety', 'Stress', 'Insomnia', 'OCD'],
  'ENT Specialist': ['Ear Pain', 'Hearing Loss', 'Sinus', 'Throat Pain', 'Tonsillitis'],
  'Pulmonologist': ['Asthma', 'Bronchitis', 'Pneumonia', 'Shortness of Breath', 'Tuberculosis'],
  'Urologist': ['Urinary Issues', 'Kidney Stone', 'Prostate Problems', 'Incontinence', 'Erectile Dysfunction'],
  'Rheumatologist': ['Rheumatoid Arthritis', 'Lupus', 'Joint Inflammation', 'Autoimmune Disease', 'Gout'],
  'Endocrinologist': ['Diabetes', 'Thyroid', 'Obesity', 'Hormonal Imbalance', 'Metabolic Disorder'],
  'Nephrologist': ['Kidney Disease', 'Dialysis', 'Renal Failure', 'Proteinuria', 'Hypertension'],
  'Dentist': ['Tooth Pain', 'Cavity', 'Gum Disease', 'Teeth Cleaning', 'Root Canal'],
  'Surgeon': ['Surgical Issues', 'Appendicitis', 'Hernia', 'Gallstones', 'Hemorrhoids'],
  'Oncologist': ['Cancer', 'Tumor', 'Chemotherapy', 'Radiation', 'Palliative Care'],
  'Anesthesiologist': ['Pain Management', 'Anesthesia', 'Critical Care', 'Sedation', 'Regional Anesthesia']
};

function generateDoctors() {
  const doctors = [];
  let doctorId = 1;

  for (const [state, cities] of Object.entries(statesCities)) {
    for (const city of cities) {
      const cityAreas = areas[city] || ['Area 1', 'Area 2', 'Area 3', 'Area 4', 'Area 5'];
      
      // Generate 25-30 doctors per city
      for (let i = 0; i < 28; i++) {
        const specialization = specializations[i % specializations.length];
        const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const area = cityAreas[i % cityAreas.length];
        const clinic = clinics[Math.floor(Math.random() * clinics.length)];
        
        const doctor = {
          _id: `doc_${String(doctorId).padStart(4, '0')}`,
          name: `Dr. ${firstName} ${lastName}`,
          specialization: specialization,
          qualification: `MD ${specialization}`,
          experience: Math.floor(Math.random() * 20) + 5,
          state: state,
          city: city,
          area: area,
          phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@medcare.com`,
          clinic: `${specialization} ${clinic}`,
          address: `${area}, ${city}`,
          consultationFee: Math.floor(Math.random() * 400) + 250,
          rating: (Math.random() * 1 + 4).toFixed(1),
          reviews: Math.floor(Math.random() * 300) + 50,
          availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].slice(0, Math.floor(Math.random() * 6) + 4),
          availableTime: `${Math.floor(Math.random() * 8) + 9}:00 AM - ${Math.floor(Math.random() * 8) + 5}:00 PM`,
          languages: ['Hindi', 'English'].concat(Math.random() > 0.5 ? ['Marathi'] : []),
          healthIssues: healthIssues[specialization] || []
        };
        
        doctors.push(doctor);
        doctorId++;
      }
    }
  }

  return doctors;
}

const doctors = generateDoctors();
const outputDir = path.join(__dirname, 'data');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(
  path.join(outputDir, 'doctors.json'),
  JSON.stringify({ doctors }, null, 2)
);

console.log(`Generated ${doctors.length} doctors across all states and cities!`);
console.log(`Data saved to: ${path.join(outputDir, 'doctors.json')}`);
