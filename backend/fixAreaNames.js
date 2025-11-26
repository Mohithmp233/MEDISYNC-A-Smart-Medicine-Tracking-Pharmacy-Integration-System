import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, 'data/doctors.json');

// Real area names for major cities
const realAreas = {
  'Jamnagar': ['Jamnagar City', 'Khimsar', 'Lalpur', 'Bedi', 'Kalyanpur', 'Jamnagar Port', 'Industrial Area', 'Suburban Area', 'Urban Center', 'Rural Area', 'Business District', 'Residential Zone', 'Commercial Hub', 'Market Area', 'Temple Area'],
  'Mumbai': ['Bandra', 'Andheri', 'Powai', 'Dadar', 'Fort', 'Marine Drive', 'Worli', 'Navi Mumbai', 'Thane', 'Vile Parle', 'Juhu', 'Malad', 'Kandivali', 'Churchgate', 'Breach Candy'],
  'Pune': ['Koregaon Park', 'Viman Nagar', 'Kalyani Nagar', 'Kothrud', 'Shivajinagar', 'Deccan', 'Bund Garden', 'Sadashiv Peth', 'Bhavani Peth', 'Aundh', 'Pashan', 'Bavdhan', 'Hadapsar', 'Magarpatta', 'Wagholi'],
  'Bangalore': ['Indiranagar', 'Whitefield', 'Koramangala', 'Bellandur', 'Sarjapur', 'Marathahalli', 'MG Road', 'Brigade Road', 'Jayanagar', 'Malleswaram', 'Ulsoor', 'Frazer Town', 'Cantonment', 'Residency Road', 'Lavelle Road'],
  'Delhi': ['Connaught Place', 'Karol Bagh', 'Chandni Chowk', 'Kasturba Nagar', 'Malviya Nagar', 'Dwarka', 'Rohini', 'Pitampura', 'Saket', 'Vasant Kunj', 'Greater Kailash', 'Lajpat Nagar', 'Hauz Khas', 'Safdarjung', 'Patel Nagar'],
  'Hyderabad': ['HITEC City', 'Jubilee Hills', 'Banjara Hills', 'Madhapur', 'Gachibowli', 'Kondapur', 'Manikonda', 'Nanakramguda', 'Raidurgam', 'Tellapur', 'Shilparamam', 'Kukatpally', 'Miyapur', 'Jeedimetla', 'Bachupally'],
  'Chennai': ['Nungambakkam', 'Mylapore', 'Alwarpet', 'Teynampet', 'Egmore', 'Triplicane', 'George Town', 'Purasawalkam', 'Aminjikarai', 'Vepery', 'Chetpet', 'Chintadripet', 'Perambur', 'Vyasarpadi', 'Tondiarpet'],
  'Kolkata': ['Ballygunge', 'Park Circus', 'Alipore', 'Behala', 'Tollygunge', 'Jadavpur', 'Kasba', 'Dhakuria', 'Rabindra Sarovar', 'Gariahat', 'Kalighat', 'Kidderpore', 'Metiabruz', 'Howrah', 'Shibpur'],
  'Jaipur': ['C-Scheme', 'Bani Park', 'Malviya Nagar', 'Adarsh Nagar', 'Ashok Nagar', 'Bapu Nagar', 'Bhankrota', 'Brahmpuri', 'Civil Lines', 'Durgapura', 'Galta', 'Galtapuri', 'Ghat Gate', 'Govind Marg', 'Hanuman Nagar'],
  'Ahmedabad': ['Satellite', 'Thaltej', 'Vastrapur', 'Bodakdev', 'Ambli', 'Iscon', 'Mithakhali', 'Navrangpura', 'Paldi', 'Rajpur', 'Khanpur', 'Vejalpur', 'Ghatlodia', 'Ramdev Nagar', 'Maninagar'],
  'Surat': ['Adajan', 'Athwa Lines', 'Vesu', 'Magdalla', 'Katargam', 'Urvashi Complex', 'Piplod', 'Mota Varachha', 'Chuna Bhatti', 'Varachha', 'Kiran Nagar', 'Rander', 'Pardi', 'Bardoli', 'Olpad'],
  'Mangalore': ['Balmatta', 'Pandeshwar', 'Hampankatta', 'Falnir', 'Urwa', 'Jyothi Nagar', 'Attavar', 'Kuloor', 'Bejai', 'Deralakatte', 'Konaje', 'Kotekar', 'Thumbay', 'Kavoor', 'Bantwal']
};

const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

data.doctors = data.doctors.map(doc => {
  const cityAreas = realAreas[doc.city];
  if (cityAreas) {
    doc.area = cityAreas[Math.floor(Math.random() * cityAreas.length)];
  }
  return doc;
});

fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
console.log('✅ Fixed area names - replaced generic names with real areas');
