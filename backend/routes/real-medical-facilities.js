import express from 'express';
import { fetchRealMedicalFacilities } from '../services/realMedicalFacilitiesService.js';

const router = express.Router();

/**
 * GET /api/real-medical-facilities/nearby
 * Fetch real medical facilities near user location
 * 
 * Query Parameters:
 * - latitude: User latitude
 * - longitude: User longitude
 * - radius: Search radius in km (default: 5)
 * - type: Facility type - 'all', 'hospital', 'clinic', 'pharmacy' (default: 'all')
 */
router.get('/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5, type = 'all' } = req.query;

    // Validate parameters
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const searchRadius = parseInt(radius) || 5;
    const facilityType = type || 'all';

    console.log(`📍 Fetching real medical facilities for: ${lat}, ${lng}, radius: ${searchRadius}km, type: ${facilityType}`);

    // Fetch real facilities
    const result = await fetchRealMedicalFacilities(lat, lng, searchRadius, facilityType);

    if (result.success) {
      console.log(`✅ Found ${result.count} real medical facilities`);
      return res.json({
        success: true,
        facilities: result.facilities,
        count: result.count,
        location: { latitude: lat, longitude: lng },
        radius: searchRadius,
        type: facilityType
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch medical facilities',
        facilities: result.facilities || []
      });
    }
  } catch (error) {
    console.error('❌ Error in real-medical-facilities route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * GET /api/real-medical-facilities/search
 * Search for specific medical facilities
 */
router.get('/search', async (req, res) => {
  try {
    const { latitude, longitude, query, radius = 5 } = req.query;

    if (!latitude || !longitude || !query) {
      return res.status(400).json({
        success: false,
        error: 'Latitude, longitude, and query are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const searchRadius = parseInt(radius) || 5;

    console.log(`🔍 Searching for: ${query} near ${lat}, ${lng}`);

    // Fetch facilities matching query
    const result = await fetchRealMedicalFacilities(lat, lng, searchRadius, 'all');

    // Filter by query
    const filtered = result.facilities.filter(f =>
      f.name.toLowerCase().includes(query.toLowerCase()) ||
      f.address.toLowerCase().includes(query.toLowerCase())
    );

    res.json({
      success: true,
      facilities: filtered,
      count: filtered.length,
      query: query
    });
  } catch (error) {
    console.error('❌ Error in search route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

/**
 * GET /api/real-medical-facilities/types
 * Get available facility types
 */
router.get('/types', (req, res) => {
  res.json({
    success: true,
    types: [
      { value: 'all', label: 'All Facilities' },
      { value: 'hospital', label: 'Hospitals' },
      { value: 'clinic', label: 'Clinics' },
      { value: 'pharmacy', label: 'Pharmacies' }
    ]
  });
});

/**
 * GET /api/real-medical-facilities/status
 * Check API status
 */
router.get('/status', (req, res) => {
  res.json({
    success: true,
    status: 'Real Medical Facilities API is running',
    features: [
      'Real-time location tracking',
      'Google Places integration',
      'Hospital search',
      'Clinic search',
      'Pharmacy search',
      'Distance calculation',
      'Rating and reviews'
    ],
    timestamp: new Date().toISOString()
  });
});

export default router;
