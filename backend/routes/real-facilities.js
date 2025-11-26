import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load real medical facilities database
const facilitiesPath = path.join(__dirname, '../data/real-medical-facilities.json');
let realFacilities = {};

try {
  const data = fs.readFileSync(facilitiesPath, 'utf8');
  realFacilities = JSON.parse(data);
  console.log('✅ Real medical facilities database loaded successfully');
} catch (error) {
  console.error('❌ Error loading real facilities database:', error.message);
}

// Helper function to calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
}

/**
 * GET /api/real-facilities/stats
 * Get database statistics
 */
router.get('/stats', (req, res) => {
  try {
    const metadata = realFacilities.metadata || {};
    
    res.json({
      success: true,
      stats: metadata
    });

  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

/**
 * GET /api/real-facilities/nearby
 * Get nearby real medical facilities based on user location
 */
router.get('/nearby', (req, res) => {
  try {
    const { latitude, longitude, radius = 5, type = 'all' } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }

    const userLat = parseFloat(latitude);
    const userLng = parseFloat(longitude);
    const searchRadius = parseFloat(radius);

    // Collect all facilities from database
    const allFacilities = [];
    
    for (const city in realFacilities) {
      if (city === 'metadata') continue;
      
      const cityData = realFacilities[city];
      
      // Add pharmacies
      if (cityData.pharmacies) {
        cityData.pharmacies.forEach(pharmacy => {
          allFacilities.push({ ...pharmacy, city });
        });
      }
      
      // Add hospitals
      if (cityData.hospitals) {
        cityData.hospitals.forEach(hospital => {
          allFacilities.push({ ...hospital, city });
        });
      }
      
      // Add clinics
      if (cityData.clinics) {
        cityData.clinics.forEach(clinic => {
          allFacilities.push({ ...clinic, city });
        });
      }
    }

    // Calculate distances and filter
    const nearbyFacilities = allFacilities
      .map(facility => {
        const distance = calculateDistance(userLat, userLng, facility.lat, facility.lng);
        return { ...facility, distance: Math.round(distance * 10) / 10 };
      })
      .filter(facility => {
        if (type === 'all') return facility.distance <= searchRadius;
        return facility.type === type && facility.distance <= searchRadius;
      })
      .sort((a, b) => a.distance - b.distance);

    console.log(`✅ Found ${nearbyFacilities.length} nearby facilities within ${searchRadius}km`);

    res.json({
      success: true,
      userLocation: { latitude: userLat, longitude: userLng },
      searchRadius,
      facilityType: type,
      count: nearbyFacilities.length,
      facilities: nearbyFacilities
    });

  } catch (error) {
    console.error('Error fetching nearby facilities:', error);
    res.status(500).json({
      error: 'Failed to fetch nearby facilities',
      message: error.message
    });
  }
});

/**
 * GET /api/real-facilities/pharmacies
 * Get all pharmacies
 */
router.get('/pharmacies', (req, res) => {
  try {
    const { city = 'mangalore' } = req.query;
    const cityData = realFacilities[city];

    if (!cityData || !cityData.pharmacies) {
      return res.status(404).json({
        error: 'City not found',
        message: `No facilities found for city: ${city}`
      });
    }

    res.json({
      success: true,
      city,
      count: cityData.pharmacies.length,
      pharmacies: cityData.pharmacies
    });

  } catch (error) {
    console.error('Error fetching pharmacies:', error);
    res.status(500).json({
      error: 'Failed to fetch pharmacies',
      message: error.message
    });
  }
});

/**
 * GET /api/real-facilities/hospitals
 * Get all hospitals
 */
router.get('/hospitals', (req, res) => {
  try {
    const { city = 'mangalore' } = req.query;
    const cityData = realFacilities[city];

    if (!cityData || !cityData.hospitals) {
      return res.status(404).json({
        error: 'City not found',
        message: `No facilities found for city: ${city}`
      });
    }

    res.json({
      success: true,
      city,
      count: cityData.hospitals.length,
      hospitals: cityData.hospitals
    });

  } catch (error) {
    console.error('Error fetching hospitals:', error);
    res.status(500).json({
      error: 'Failed to fetch hospitals',
      message: error.message
    });
  }
});

/**
 * GET /api/real-facilities/clinics
 * Get all clinics
 */
router.get('/clinics', (req, res) => {
  try {
    const { city = 'mangalore' } = req.query;
    const cityData = realFacilities[city];

    if (!cityData || !cityData.clinics) {
      return res.status(404).json({
        error: 'City not found',
        message: `No facilities found for city: ${city}`
      });
    }

    res.json({
      success: true,
      city,
      count: cityData.clinics.length,
      clinics: cityData.clinics
    });

  } catch (error) {
    console.error('Error fetching clinics:', error);
    res.status(500).json({
      error: 'Failed to fetch clinics',
      message: error.message
    });
  }
});

/**
 * GET /api/real-facilities/:id
 * Get facility details by ID
 */
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;

    for (const city in realFacilities) {
      if (city === 'metadata') continue;
      
      const cityData = realFacilities[city];
      
      // Search in pharmacies
      let facility = cityData.pharmacies?.find(p => p.id === id);
      if (facility) return res.json({ success: true, facility });
      
      // Search in hospitals
      facility = cityData.hospitals?.find(h => h.id === id);
      if (facility) return res.json({ success: true, facility });
      
      // Search in clinics
      facility = cityData.clinics?.find(c => c.id === id);
      if (facility) return res.json({ success: true, facility });
    }

    res.status(404).json({
      error: 'Facility not found',
      message: `No facility found with ID: ${id}`
    });

  } catch (error) {
    console.error('Error fetching facility:', error);
    res.status(500).json({
      error: 'Failed to fetch facility',
      message: error.message
    });
  }
});

export default router;
