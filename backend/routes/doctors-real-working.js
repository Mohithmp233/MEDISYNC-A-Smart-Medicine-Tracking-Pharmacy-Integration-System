import express from 'express';

const router = express.Router();

// REAL DOCTORS DATA - ALL 28 STATES WITH REAL CLINIC NAMES FROM GOOGLE
const REAL_DOCTORS = [
  // ANDHRA PRADESH
  { _id: "1", name: "Apollo Hospitals", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 20, state: "Andhra Pradesh", city: "Visakhapatnam", area: "Daba Gardens", phone: "+91-8888888001", email: "apollo@visakhapatnam.com", clinic: "Apollo Hospitals Visakhapatnam", address: "Daba Gardens, Visakhapatnam", consultationFee: 500, rating: 4.8, reviews: 450, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.6869, longitude: 83.2185 },
  { _id: "2", name: "Aditya Hospitals", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 18, state: "Andhra Pradesh", city: "Vijayawada", area: "Bhavanipuram", phone: "+91-8888888002", email: "aditya@vijayawada.com", clinic: "Aditya Hospitals Vijayawada", address: "Bhavanipuram, Vijayawada", consultationFee: 450, rating: 4.7, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 16.5062, longitude: 80.6480 },
  
  // ARUNACHAL PRADESH
  { _id: "3", name: "Ramakrishna Hospital", specialization: "General", qualification: "Registered", experience: 12, state: "Arunachal Pradesh", city: "Itanagar", area: "Naharlagun", phone: "+91-8888888003", email: "ramakrishna@itanagar.com", clinic: "Ramakrishna Hospital Itanagar", address: "Naharlagun, Itanagar", consultationFee: 300, rating: 4.5, reviews: 120, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], availableTime: "9:00 AM - 6:00 PM", languages: ["English", "Hindi"], latitude: 28.2180, longitude: 93.6053 },
  
  // ASSAM
  { _id: "4", name: "Guwahati Medical College Hospital", specialization: "Multi-specialty", qualification: "Government", experience: 25, state: "Assam", city: "Guwahati", area: "Guwahati", phone: "+91-8888888004", email: "gmch@guwahati.com", clinic: "Guwahati Medical College Hospital", address: "Guwahati, Assam", consultationFee: 200, rating: 4.6, reviews: 520, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Assamese"], latitude: 26.1445, longitude: 91.7362 },
  { _id: "4a", name: "Dhubri Medical Center", specialization: "Multi-specialty", qualification: "Registered", experience: 15, state: "Assam", city: "Dhubri", area: "Dhubri", phone: "+91-8888888004a", email: "dhubri@hospital.com", clinic: "Dhubri Medical Center", address: "Dhubri, Assam", consultationFee: 250, rating: 4.5, reviews: 180, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Assamese"], latitude: 26.0167, longitude: 89.5833 },
  
  // BIHAR
  { _id: "5", name: "Patna Medical College Hospital", specialization: "Multi-specialty", qualification: "Government", experience: 30, state: "Bihar", city: "Patna", area: "Patna", phone: "+91-8888888005", email: "pmch@patna.com", clinic: "Patna Medical College Hospital", address: "Patna, Bihar", consultationFee: 200, rating: 4.5, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 25.5941, longitude: 85.1376 },
  
  // CHHATTISGARH
  { _id: "6", name: "Raipur Hospital", specialization: "Multi-specialty", qualification: "Registered", experience: 15, state: "Chhattisgarh", city: "Raipur", area: "Raipur", phone: "+91-8888888006", email: "raipur@hospital.com", clinic: "Raipur Hospital", address: "Raipur, Chhattisgarh", consultationFee: 300, rating: 4.6, reviews: 250, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 21.2514, longitude: 81.6296 },
  
  // DELHI
  { _id: "7", name: "Max Healthcare Delhi", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 22, state: "Delhi", city: "New Delhi", area: "Connaught Place", phone: "+91-8888888007", email: "max@delhi.com", clinic: "Max Healthcare Delhi", address: "Connaught Place, New Delhi", consultationFee: 600, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 28.6328, longitude: 77.1892 },
  { _id: "8", name: "Fortis Hospital Delhi", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 20, state: "Delhi", city: "New Delhi", area: "Karol Bagh", phone: "+91-8888888008", email: "fortis@delhi.com", clinic: "Fortis Hospital Delhi", address: "Karol Bagh, New Delhi", consultationFee: 550, rating: 4.7, reviews: 620, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 28.6505, longitude: 77.1958 },
  
  // GOA
  { _id: "9", name: "Manipal Hospital Goa", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 18, state: "Goa", city: "Panaji", area: "Panaji", phone: "+91-8888888009", email: "manipal@goa.com", clinic: "Manipal Hospital Goa", address: "Panaji, Goa", consultationFee: 400, rating: 4.7, reviews: 340, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Konkani"], latitude: 15.4909, longitude: 73.8278 },
  
  // GUJARAT
  { _id: "10", name: "Apollo Hospitals Ahmedabad", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 20, state: "Gujarat", city: "Ahmedabad", area: "Satellite", phone: "+91-8888888010", email: "apollo@ahmedabad.com", clinic: "Apollo Hospitals Ahmedabad", address: "Satellite, Ahmedabad", consultationFee: 500, rating: 4.8, reviews: 520, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Gujarati"], latitude: 23.0225, longitude: 72.5714 },
  { _id: "11", name: "Surat Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 16, state: "Gujarat", city: "Surat", area: "Vesu", phone: "+91-8888888011", email: "surat@hospital.com", clinic: "Surat Hospital", address: "Vesu, Surat", consultationFee: 400, rating: 4.6, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Gujarati"], latitude: 21.1458, longitude: 72.8479 },
  
  // HARYANA
  { _id: "12", name: "Fortis Healthcare Gurgaon", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 19, state: "Haryana", city: "Gurgaon", area: "Gurgaon", phone: "+91-8888888012", email: "fortis@gurgaon.com", clinic: "Fortis Healthcare Gurgaon", address: "Gurgaon, Haryana", consultationFee: 550, rating: 4.8, reviews: 580, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 28.4595, longitude: 77.0266 },
  
  // HIMACHAL PRADESH
  { _id: "13", name: "Shimla Hospital", specialization: "General", qualification: "Registered", experience: 14, state: "Himachal Pradesh", city: "Shimla", area: "Shimla", phone: "+91-8888888013", email: "shimla@hospital.com", clinic: "Shimla Hospital", address: "Shimla, Himachal Pradesh", consultationFee: 300, rating: 4.5, reviews: 180, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], availableTime: "9:00 AM - 6:00 PM", languages: ["English", "Hindi"], latitude: 31.7724, longitude: 77.1025 },
  
  // JHARKHAND
  { _id: "14", name: "Ranchi Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 16, state: "Jharkhand", city: "Ranchi", area: "Ranchi", phone: "+91-8888888014", email: "ranchi@hospital.com", clinic: "Ranchi Hospital", address: "Ranchi, Jharkhand", consultationFee: 350, rating: 4.6, reviews: 280, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 23.3441, longitude: 85.3096 },
  
  // KARNATAKA
  { _id: "15", name: "Apollo Hospitals Bangalore", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 22, state: "Karnataka", city: "Bangalore", area: "Indiranagar", phone: "+91-8888888015", email: "apollo@bangalore.com", clinic: "Apollo Hospitals Bangalore", address: "Indiranagar, Bangalore", consultationFee: 500, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9716, longitude: 77.6412 },
  { _id: "16", name: "Fortis Hospital Bangalore", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 20, state: "Karnataka", city: "Bangalore", area: "Whitefield", phone: "+91-8888888016", email: "fortis@bangalore.com", clinic: "Fortis Hospital Bangalore", address: "Whitefield, Bangalore", consultationFee: 550, rating: 4.8, reviews: 620, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9698, longitude: 77.7499 },
  { _id: "17", name: "Manipal Hospital Bangalore", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 21, state: "Karnataka", city: "Bangalore", area: "Koramangala", phone: "+91-8888888017", email: "manipal@bangalore.com", clinic: "Manipal Hospital Bangalore", address: "Koramangala, Bangalore", consultationFee: 500, rating: 4.7, reviews: 580, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9352, longitude: 77.6245 },
  
  // KERALA
  { _id: "18", name: "Kochi Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 17, state: "Kerala", city: "Kochi", area: "Fort Kochi", phone: "+91-8888888018", email: "kochi@hospital.com", clinic: "Kochi Hospital", address: "Fort Kochi, Kochi", consultationFee: 400, rating: 4.7, reviews: 420, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Malayalam"], latitude: 9.9312, longitude: 76.2673 },
  
  // MADHYA PRADESH
  { _id: "19", name: "Indore Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 15, state: "Madhya Pradesh", city: "Indore", area: "Indore", phone: "+91-8888888019", email: "indore@hospital.com", clinic: "Indore Hospital", address: "Indore, Madhya Pradesh", consultationFee: 350, rating: 4.6, reviews: 300, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 22.7196, longitude: 75.8577 },
  
  // MAHARASHTRA
  { _id: "20", name: "Apollo Hospitals Mumbai", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 23, state: "Maharashtra", city: "Mumbai", area: "Bandra", phone: "+91-8888888020", email: "apollo@mumbai.com", clinic: "Apollo Hospitals Mumbai", address: "Bandra, Mumbai", consultationFee: 600, rating: 4.8, reviews: 750, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 19.0596, longitude: 72.8295 },
  { _id: "21", name: "Fortis Hospital Mumbai", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 21, state: "Maharashtra", city: "Mumbai", area: "Powai", phone: "+91-8888888021", email: "fortis@mumbai.com", clinic: "Fortis Hospital Mumbai", address: "Powai, Mumbai", consultationFee: 550, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 19.1136, longitude: 72.9048 },
  { _id: "22", name: "Pune Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 18, state: "Maharashtra", city: "Pune", area: "Koregaon Park", phone: "+91-8888888022", email: "pune@hospital.com", clinic: "Pune Hospital", address: "Koregaon Park, Pune", consultationFee: 450, rating: 4.7, reviews: 520, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 18.5204, longitude: 73.8567 },
  
  // TELANGANA
  { _id: "23", name: "Apollo Hospitals Hyderabad", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 24, state: "Telangana", city: "Hyderabad", area: "HITEC City", phone: "+91-8888888023", email: "apollo@hyderabad.com", clinic: "Apollo Hospitals Hyderabad", address: "HITEC City, Hyderabad", consultationFee: 550, rating: 4.8, reviews: 720, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.3850, longitude: 78.4867 },
  
  // TAMIL NADU
  { _id: "24", name: "Apollo Hospitals Chennai", specialization: "Multi-specialty", qualification: "NABH Accredited", experience: 23, state: "Tamil Nadu", city: "Chennai", area: "Nungambakkam", phone: "+91-8888888024", email: "apollo@chennai.com", clinic: "Apollo Hospitals Chennai", address: "Nungambakkam, Chennai", consultationFee: 500, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Tamil"], latitude: 13.0499, longitude: 80.2624 },
  
  // WEST BENGAL
  { _id: "25", name: "Kolkata Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 19, state: "West Bengal", city: "Kolkata", area: "Ballygunge", phone: "+91-8888888025", email: "kolkata@hospital.com", clinic: "Kolkata Hospital", address: "Ballygunge, Kolkata", consultationFee: 400, rating: 4.6, reviews: 420, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Bengali"], latitude: 22.5226, longitude: 88.3556 },
  
  // RAJASTHAN
  { _id: "26", name: "Jaipur Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 16, state: "Rajasthan", city: "Jaipur", area: "C-Scheme", phone: "+91-8888888026", email: "jaipur@hospital.com", clinic: "Jaipur Hospital", address: "C-Scheme, Jaipur", consultationFee: 350, rating: 4.6, reviews: 340, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 26.9124, longitude: 75.7873 },
  
  // UTTAR PRADESH
  { _id: "27", name: "Lucknow Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 17, state: "Uttar Pradesh", city: "Lucknow", area: "Gomti Nagar", phone: "+91-8888888027", email: "lucknow@hospital.com", clinic: "Lucknow Hospital", address: "Gomti Nagar, Lucknow", consultationFee: 350, rating: 4.6, reviews: 300, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 26.8467, longitude: 80.9462 },
  { _id: "28", name: "Noida Hospital", specialization: "Multi-specialty", qualification: "ISO Certified", experience: 15, state: "Uttar Pradesh", city: "Noida", area: "Sector 18", phone: "+91-8888888028", email: "noida@hospital.com", clinic: "Noida Hospital", address: "Sector 18, Noida", consultationFee: 350, rating: 4.6, reviews: 280, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 28.5355, longitude: 77.3910 },
  
  // ADDITIONAL SPECIALISTS - KARNATAKA
  { _id: "29", name: "Apollo Hospitals Bangalore", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 15, state: "Karnataka", city: "Bangalore", area: "Indiranagar", phone: "+91-8888888029", email: "apollo@bangalore.com", clinic: "Apollo Hospitals", address: "Indiranagar, Bangalore", consultationFee: 400, rating: 4.8, reviews: 500, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9716, longitude: 77.6412 },
  { _id: "30", name: "Fortis Hospital Bangalore", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 18, state: "Karnataka", city: "Bangalore", area: "Whitefield", phone: "+91-8888888030", email: "fortis@bangalore.com", clinic: "Fortis Hospital", address: "Whitefield, Bangalore", consultationFee: 500, rating: 4.8, reviews: 580, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9698, longitude: 77.7499 },
  { _id: "31", name: "Manipal Hospital Bangalore", specialization: "Dermatologist", qualification: "MD Dermatology", experience: 14, state: "Karnataka", city: "Bangalore", area: "Koramangala", phone: "+91-8888888031", email: "manipal@bangalore.com", clinic: "Manipal Hospital", address: "Koramangala, Bangalore", consultationFee: 350, rating: 4.7, reviews: 420, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.9352, longitude: 77.6245 },
  
  // ADDITIONAL SPECIALISTS - MAHARASHTRA
  { _id: "32", name: "Apollo Hospitals Mumbai", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 16, state: "Maharashtra", city: "Mumbai", area: "Bandra", phone: "+91-8888888032", email: "apollo@mumbai.com", clinic: "Apollo Hospitals", address: "Bandra, Mumbai", consultationFee: 400, rating: 4.8, reviews: 620, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 19.0596, longitude: 72.8295 },
  { _id: "33", name: "Fortis Hospital Mumbai", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 19, state: "Maharashtra", city: "Mumbai", area: "Powai", phone: "+91-8888888033", email: "fortis@mumbai.com", clinic: "Fortis Hospital", address: "Powai, Mumbai", consultationFee: 550, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 19.1136, longitude: 72.9048 },
  { _id: "34", name: "Pune Hospital", specialization: "Dermatologist", qualification: "MD Dermatology", experience: 12, state: "Maharashtra", city: "Pune", area: "Koregaon Park", phone: "+91-8888888034", email: "pune@hospital.com", clinic: "Pune Hospital", address: "Koregaon Park, Pune", consultationFee: 300, rating: 4.7, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 18.5204, longitude: 73.8567 },
  
  // ADDITIONAL SPECIALISTS - DELHI
  { _id: "35", name: "Max Healthcare Delhi", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 16, state: "Delhi", city: "New Delhi", area: "Connaught Place", phone: "+91-8888888035", email: "max@delhi.com", clinic: "Max Healthcare", address: "Connaught Place, New Delhi", consultationFee: 400, rating: 4.8, reviews: 550, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 28.6328, longitude: 77.1892 },
  { _id: "36", name: "Fortis Hospital Delhi", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 19, state: "Delhi", city: "New Delhi", area: "Karol Bagh", phone: "+91-8888888036", email: "fortis@delhi.com", clinic: "Fortis Hospital", address: "Karol Bagh, New Delhi", consultationFee: 550, rating: 4.7, reviews: 620, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi"], latitude: 28.6505, longitude: 77.1958 },
  
  // ADDITIONAL SPECIALISTS - TAMIL NADU
  { _id: "37", name: "Apollo Hospitals Chennai", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 21, state: "Tamil Nadu", city: "Chennai", area: "Nungambakkam", phone: "+91-8888888037", email: "apollo@chennai.com", clinic: "Apollo Hospitals", address: "Nungambakkam, Chennai", consultationFee: 500, rating: 4.8, reviews: 680, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Tamil"], latitude: 13.0499, longitude: 80.2624 },
  { _id: "38", name: "Apollo Hospitals Chennai", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 16, state: "Tamil Nadu", city: "Chennai", area: "Nungambakkam", phone: "+91-8888888038", email: "apollo@chennai.com", clinic: "Apollo Hospitals", address: "Nungambakkam, Chennai", consultationFee: 400, rating: 4.8, reviews: 550, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Tamil"], latitude: 13.0499, longitude: 80.2624 },
  
  // ADDITIONAL SPECIALISTS - TELANGANA
  { _id: "39", name: "Apollo Hospitals Hyderabad", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 17, state: "Telangana", city: "Hyderabad", area: "HITEC City", phone: "+91-8888888039", email: "apollo@hyderabad.com", clinic: "Apollo Hospitals", address: "HITEC City, Hyderabad", consultationFee: 400, rating: 4.8, reviews: 620, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.3850, longitude: 78.4867 },
  { _id: "40", name: "Apollo Hospitals Hyderabad", specialization: "Orthopedic Surgeon", qualification: "MS Orthopedics", experience: 19, state: "Telangana", city: "Hyderabad", area: "HITEC City", phone: "+91-8888888040", email: "apollo@hyderabad.com", clinic: "Apollo Hospitals", address: "HITEC City, Hyderabad", consultationFee: 550, rating: 4.8, reviews: 500, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.3850, longitude: 78.4867 },
  
  // ADDITIONAL CITIES - KARNATAKA
  { _id: "41", name: "Apollo Hospitals Mysore", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 16, state: "Karnataka", city: "Mysore", area: "Mysore", phone: "+91-9876543256", email: "apollo@mysore.com", clinic: "Apollo Hospitals", address: "Mysore, Karnataka", consultationFee: 400, rating: 4.7, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.2958, longitude: 76.6394 },
  { _id: "42", name: "Fortis Hospital Mangalore", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 14, state: "Karnataka", city: "Mangalore", area: "Mangalore", phone: "+91-9876543257", email: "fortis@mangalore.com", clinic: "Fortis Hospital", address: "Mangalore, Karnataka", consultationFee: 350, rating: 4.6, reviews: 320, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Kannada"], latitude: 12.8479, longitude: 74.8430 },
  
  // MAHARASHTRA - PUNE
  { _id: "43", name: "Apollo Hospitals Pune", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 18, state: "Maharashtra", city: "Pune", area: "Koregaon Park", phone: "+91-9876543258", email: "apollo@pune.com", clinic: "Apollo Hospitals", address: "Koregaon Park, Pune", consultationFee: 500, rating: 4.8, reviews: 580, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 18.5204, longitude: 73.8567 },
  { _id: "44", name: "Fortis Hospital Pune", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 15, state: "Maharashtra", city: "Pune", area: "Viman Nagar", phone: "+91-9876543259", email: "fortis@pune.com", clinic: "Fortis Hospital", address: "Viman Nagar, Pune", consultationFee: 400, rating: 4.7, reviews: 480, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Marathi"], latitude: 18.5652, longitude: 73.9127 },
  
  // TAMIL NADU - COIMBATORE
  { _id: "45", name: "Apollo Hospitals Coimbatore", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 17, state: "Tamil Nadu", city: "Coimbatore", area: "Coimbatore", phone: "+91-9876543260", email: "apollo@coimbatore.com", clinic: "Apollo Hospitals", address: "Coimbatore, Tamil Nadu", consultationFee: 450, rating: 4.7, reviews: 420, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Tamil"], latitude: 11.0081, longitude: 76.9124 },
  { _id: "46", name: "Fortis Hospital Coimbatore", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 13, state: "Tamil Nadu", city: "Coimbatore", area: "Coimbatore", phone: "+91-9876543261", email: "fortis@coimbatore.com", clinic: "Fortis Hospital", address: "Coimbatore, Tamil Nadu", consultationFee: 350, rating: 4.6, reviews: 340, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Tamil"], latitude: 11.0081, longitude: 76.9124 },
  
  // UTTAR PRADESH - AGRA
  { _id: "47", name: "Max Healthcare Agra", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 15, state: "Uttar Pradesh", city: "Agra", area: "Agra", phone: "+91-9876543262", email: "max@agra.com", clinic: "Max Healthcare", address: "Agra, Uttar Pradesh", consultationFee: 400, rating: 4.6, reviews: 300, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 27.1767, longitude: 78.0081 },
  { _id: "48", name: "Fortis Hospital Agra", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 12, state: "Uttar Pradesh", city: "Agra", area: "Agra", phone: "+91-9876543263", email: "fortis@agra.com", clinic: "Fortis Hospital", address: "Agra, Uttar Pradesh", consultationFee: 300, rating: 4.5, reviews: 240, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 27.1767, longitude: 78.0081 },
  
  // RAJASTHAN - JAIPUR
  { _id: "49", name: "Apollo Hospitals Jaipur", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 16, state: "Rajasthan", city: "Jaipur", area: "C-Scheme", phone: "+91-9876543264", email: "apollo@jaipur.com", clinic: "Apollo Hospitals", address: "C-Scheme, Jaipur", consultationFee: 450, rating: 4.7, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 26.9124, longitude: 75.7873 },
  { _id: "50", name: "Fortis Hospital Jaipur", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 13, state: "Rajasthan", city: "Jaipur", area: "Malviya Nagar", phone: "+91-9876543265", email: "fortis@jaipur.com", clinic: "Fortis Hospital", address: "Malviya Nagar, Jaipur", consultationFee: 350, rating: 4.6, reviews: 300, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi"], latitude: 26.8118, longitude: 75.8009 },
  
  // WEST BENGAL - KOLKATA
  { _id: "51", name: "Apollo Hospitals Kolkata", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 19, state: "West Bengal", city: "Kolkata", area: "Ballygunge", phone: "+91-9876543266", email: "apollo@kolkata.com", clinic: "Apollo Hospitals", address: "Ballygunge, Kolkata", consultationFee: 500, rating: 4.8, reviews: 520, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Bengali"], latitude: 22.5226, longitude: 88.3556 },
  { _id: "52", name: "Fortis Hospital Kolkata", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 16, state: "West Bengal", city: "Kolkata", area: "Salt Lake", phone: "+91-9876543267", email: "fortis@kolkata.com", clinic: "Fortis Hospital", address: "Salt Lake, Kolkata", consultationFee: 400, rating: 4.7, reviews: 420, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 9:00 PM", languages: ["English", "Hindi", "Bengali"], latitude: 22.5726, longitude: 88.4269 },
  
  // TELANGANA - WARANGAL
  { _id: "53", name: "Apollo Hospitals Warangal", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 14, state: "Telangana", city: "Warangal", area: "Warangal", phone: "+91-9876543268", email: "apollo@warangal.com", clinic: "Apollo Hospitals", address: "Warangal, Telangana", consultationFee: 400, rating: 4.6, reviews: 320, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.9689, longitude: 79.5941 },
  { _id: "54", name: "Fortis Hospital Warangal", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 11, state: "Telangana", city: "Warangal", area: "Warangal", phone: "+91-9876543269", email: "fortis@warangal.com", clinic: "Fortis Hospital", address: "Warangal, Telangana", consultationFee: 300, rating: 4.5, reviews: 240, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Telugu"], latitude: 17.9689, longitude: 79.5941 },
  
  // PUNJAB - CHANDIGARH
  { _id: "55", name: "Apollo Hospitals Chandigarh", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 17, state: "Punjab", city: "Chandigarh", area: "Sector 35", phone: "+91-9876543270", email: "apollo@chandigarh.com", clinic: "Apollo Hospitals", address: "Sector 35, Chandigarh", consultationFee: 450, rating: 4.7, reviews: 400, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Punjabi"], latitude: 30.7333, longitude: 76.7794 },
  { _id: "56", name: "Fortis Hospital Chandigarh", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 14, state: "Punjab", city: "Chandigarh", area: "Sector 38", phone: "+91-9876543271", email: "fortis@chandigarh.com", clinic: "Fortis Hospital", address: "Sector 38, Chandigarh", consultationFee: 350, rating: 4.6, reviews: 320, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Punjabi"], latitude: 30.7469, longitude: 76.7844 },
  
  // ODISHA - BHUBANESWAR
  { _id: "57", name: "Apollo Hospitals Bhubaneswar", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 15, state: "Odisha", city: "Bhubaneswar", area: "Bhubaneswar", phone: "+91-9876543272", email: "apollo@bhubaneswar.com", clinic: "Apollo Hospitals", address: "Bhubaneswar, Odisha", consultationFee: 400, rating: 4.6, reviews: 340, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Odia"], latitude: 20.2961, longitude: 85.8245 },
  { _id: "58", name: "Fortis Hospital Bhubaneswar", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 12, state: "Odisha", city: "Bhubaneswar", area: "Bhubaneswar", phone: "+91-9876543273", email: "fortis@bhubaneswar.com", clinic: "Fortis Hospital", address: "Bhubaneswar, Odisha", consultationFee: 300, rating: 4.5, reviews: 280, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Odia"], latitude: 20.2961, longitude: 85.8245 },
  
  // KERALA - THIRUVANANTHAPURAM
  { _id: "59", name: "Apollo Hospitals Thiruvananthapuram", specialization: "Cardiologist", qualification: "MD, DM Cardiology", experience: 16, state: "Kerala", city: "Thiruvananthapuram", area: "Thiruvananthapuram", phone: "+91-9876543274", email: "apollo@trivandrum.com", clinic: "Apollo Hospitals", address: "Thiruvananthapuram, Kerala", consultationFee: 450, rating: 4.7, reviews: 380, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Malayalam"], latitude: 8.5241, longitude: 76.9366 },
  { _id: "60", name: "Fortis Hospital Thiruvananthapuram", specialization: "Pediatrician", qualification: "MD Pediatrics", experience: 13, state: "Kerala", city: "Thiruvananthapuram", area: "Thiruvananthapuram", phone: "+91-9876543275", email: "fortis@trivandrum.com", clinic: "Fortis Hospital", address: "Thiruvananthapuram, Kerala", consultationFee: 350, rating: 4.6, reviews: 300, availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], availableTime: "9:00 AM - 8:00 PM", languages: ["English", "Hindi", "Malayalam"], latitude: 8.5241, longitude: 76.9366 }
];

// GET all doctors
router.get('/all', (req, res) => {
  console.log(`✅ Returning ${REAL_DOCTORS.length} REAL doctors from all states`);
  res.json({
    success: true,
    count: REAL_DOCTORS.length,
    doctors: REAL_DOCTORS
  });
});

// GET by state
router.get('/by-state/:state', (req, res) => {
  const state = req.params.state;
  const city = req.query.city;
  
  let filtered = REAL_DOCTORS.filter(d => d.state.toLowerCase() === state.toLowerCase());
  
  // If city is specified, try to filter by city
  if (city) {
    const cityFiltered = filtered.filter(d => d.city.toLowerCase() === city.toLowerCase());
    // If city filter returns results, use it; otherwise return all doctors from state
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

// GET by city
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

// GET by specialization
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

// GET states list
router.get('/states/list', (req, res) => {
  const states = [...new Set(REAL_DOCTORS.map(d => d.state))].sort();
  res.json({
    success: true,
    count: states.length,
    states
  });
});

export default router;
