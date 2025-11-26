import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load real doctors database
let realDoctorsDB = [];

function loadRealDoctors() {
  try {
    const filePath = path.join(__dirname, '../data/real-doctors-complete.json');
    const data = fs.readFileSync(filePath, 'utf8');
    realDoctorsDB = JSON.parse(data).doctors || [];
    console.log(`✅ Loaded ${realDoctorsDB.length} real doctors with exact locations`);
    return realDoctorsDB;
  } catch (error) {
    console.error('❌ Error loading real doctors:', error.message);
    return [];
  }
}

// Load doctors on startup
loadRealDoctors();

/**
 * GET /api/real-doctors/all
 * Get all real doctors with exact locations
 */
router.get('/all', (req, res) => {
  try {
    console.log(`📋 Fetching all ${realDoctorsDB.length} real doctors`);
    res.json({
      success: true,
      doctors: realDoctorsDB,
      count: realDoctorsDB.length,
      source: 'Real Doctors Database with Exact Locations'
    });
  } catch (error) {
    console.error('❌ Error fetching all doctors:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctors',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/by-state/:state
 * Get doctors by state with exact locations
 */
router.get('/by-state/:state', (req, res) => {
  try {
    const { state } = req.params;
    const doctors = realDoctorsDB.filter(d => 
      d.state.toLowerCase() === state.toLowerCase()
    );
    
    console.log(`📍 Found ${doctors.length} doctors in ${state}`);
    
    res.json({
      success: true,
      state: state,
      doctors: doctors,
      count: doctors.length,
      source: 'Real Doctors Database'
    });
  } catch (error) {
    console.error('❌ Error fetching doctors by state:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctors',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/by-city/:city
 * Get doctors by city with exact locations
 */
router.get('/by-city/:city', (req, res) => {
  try {
    const { city } = req.params;
    const doctors = realDoctorsDB.filter(d => 
      d.city.toLowerCase() === city.toLowerCase()
    );
    
    console.log(`🏙️ Found ${doctors.length} doctors in ${city}`);
    
    res.json({
      success: true,
      city: city,
      doctors: doctors,
      count: doctors.length,
      source: 'Real Doctors Database'
    });
  } catch (error) {
    console.error('❌ Error fetching doctors by city:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctors',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/by-specialization/:specialization
 * Get doctors by specialization with exact locations
 */
router.get('/by-specialization/:specialization', (req, res) => {
  try {
    const { specialization } = req.params;
    const doctors = realDoctorsDB.filter(d => 
      d.specialization.toLowerCase() === specialization.toLowerCase()
    );
    
    console.log(`🏥 Found ${doctors.length} ${specialization}s`);
    
    res.json({
      success: true,
      specialization: specialization,
      doctors: doctors,
      count: doctors.length,
      source: 'Real Doctors Database'
    });
  } catch (error) {
    console.error('❌ Error fetching doctors by specialization:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctors',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/nearby
 * Get doctors near user location (exact coordinates)
 * Query params: latitude, longitude, radius (km)
 */
router.get('/nearby', (req, res) => {
  try {
    const { latitude, longitude, radius = 50 } = req.query;
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }
    
    const userLat = parseFloat(latitude);
    const userLng = parseFloat(longitude);
    const searchRadius = parseInt(radius) || 50;
    
    // Calculate distance using Haversine formula
    function calculateDistance(lat1, lon1, lat2, lon2) {
      const R = 6371; // Earth's radius in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    }
    
    // Find nearby doctors
    const nearbyDoctors = realDoctorsDB
      .map(doctor => ({
        ...doctor,
        distance: calculateDistance(userLat, userLng, doctor.latitude, doctor.longitude)
      }))
      .filter(doctor => doctor.distance <= searchRadius)
      .sort((a, b) => a.distance - b.distance);
    
    console.log(`📍 Found ${nearbyDoctors.length} doctors within ${searchRadius}km of ${userLat}, ${userLng}`);
    
    res.json({
      success: true,
      userLocation: { latitude: userLat, longitude: userLng },
      radius: searchRadius,
      doctors: nearbyDoctors,
      count: nearbyDoctors.length,
      source: 'Real Doctors Database with Exact Locations'
    });
  } catch (error) {
    console.error('❌ Error fetching nearby doctors:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch nearby doctors',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/search
 * Search doctors by name, clinic, or location
 */
router.get('/search', (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Missing search query',
        message: 'Query parameter is required'
      });
    }
    
    const searchTerm = query.toLowerCase();
    const results = realDoctorsDB.filter(doctor =>
      doctor.name.toLowerCase().includes(searchTerm) ||
      doctor.clinic.toLowerCase().includes(searchTerm) ||
      doctor.specialization.toLowerCase().includes(searchTerm) ||
      doctor.city.toLowerCase().includes(searchTerm) ||
      doctor.area.toLowerCase().includes(searchTerm) ||
      doctor.state.toLowerCase().includes(searchTerm)
    );
    
    console.log(`🔍 Search for "${query}" found ${results.length} doctors`);
    
    res.json({
      success: true,
      query: query,
      doctors: results,
      count: results.length,
      source: 'Real Doctors Database'
    });
  } catch (error) {
    console.error('❌ Error searching doctors:', error.message);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/states
 * Get list of all states with doctors
 */
router.get('/states', (req, res) => {
  try {
    const states = [...new Set(realDoctorsDB.map(d => d.state))].sort();
    
    console.log(`📍 Found ${states.length} states with doctors`);
    
    res.json({
      success: true,
      states: states,
      count: states.length
    });
  } catch (error) {
    console.error('❌ Error fetching states:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch states',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/specializations
 * Get list of all specializations
 */
router.get('/specializations', (req, res) => {
  try {
    const specializations = [...new Set(realDoctorsDB.map(d => d.specialization))].sort();
    
    console.log(`🏥 Found ${specializations.length} specializations`);
    
    res.json({
      success: true,
      specializations: specializations,
      count: specializations.length
    });
  } catch (error) {
    console.error('❌ Error fetching specializations:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch specializations',
      message: error.message
    });
  }
});

/**
 * GET /api/real-doctors/:doctorId
 * Get specific doctor details with exact location
 */
router.get('/:doctorId', (req, res) => {
  try {
    const { doctorId } = req.params;
    const doctor = realDoctorsDB.find(d => d._id === doctorId);
    
    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found',
        doctorId: doctorId
      });
    }
    
    console.log(`👨‍⚕️ Found doctor: ${doctor.name} at ${doctor.latitude}, ${doctor.longitude}`);
    
    res.json({
      success: true,
      doctor: doctor,
      source: 'Real Doctors Database with Exact Location'
    });
  } catch (error) {
    console.error('❌ Error fetching doctor:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch doctor',
      message: error.message
    });
  }
});

export default router;
