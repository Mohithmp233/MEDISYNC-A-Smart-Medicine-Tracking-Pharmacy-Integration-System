import express from 'express';
import {
  fetchRealTimeNearbyFacilities,
  getPlaceDetails,
  searchMedicalFacilities
} from '../services/googlePlacesService.js';

const router = express.Router();

/**
 * GET /api/google-places/nearby
 * Fetch real-time nearby medical facilities
 * 
 * Query Parameters:
 * - latitude: User latitude (required)
 * - longitude: User longitude (required)
 * - radius: Search radius in km (default: 5)
 * - type: Facility type - 'all', 'pharmacy', 'hospital', 'clinic' (default: 'all')
 */
router.get('/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5, type = 'all' } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const searchRadius = parseInt(radius) || 5;
    const facilityType = type || 'all';

    console.log(`📍 Google Places API: Fetching nearby facilities for ${lat}, ${lng}, radius: ${searchRadius}km, type: ${facilityType}`);

    const result = await fetchRealTimeNearbyFacilities(lat, lng, searchRadius, facilityType);

    res.json({
      success: result.success,
      facilities: result.facilities || [],
      count: result.count || 0,
      location: { latitude: lat, longitude: lng },
      radius: searchRadius,
      type: facilityType,
      source: result.source,
      timestamp: result.timestamp
    });
  } catch (error) {
    console.error('❌ Error in /nearby route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch nearby facilities',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/search
 * Search for specific medical facilities
 * 
 * Query Parameters:
 * - latitude: User latitude (required)
 * - longitude: User longitude (required)
 * - query: Search query (required)
 * - radius: Search radius in km (default: 5)
 */
router.get('/search', async (req, res) => {
  try {
    const { latitude, longitude, query, radius = 5 } = req.query;

    if (!latitude || !longitude || !query) {
      return res.status(400).json({
        success: false,
        error: 'Missing parameters',
        message: 'Latitude, longitude, and query are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const searchRadius = parseInt(radius) || 5;

    console.log(`🔍 Google Places API: Searching for "${query}" near ${lat}, ${lng}`);

    const result = await searchMedicalFacilities(lat, lng, query, searchRadius);

    res.json({
      success: result.success,
      facilities: result.facilities || [],
      count: result.count || 0,
      query: query,
      location: { latitude: lat, longitude: lng },
      radius: searchRadius
    });
  } catch (error) {
    console.error('❌ Error in /search route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/details/:placeId
 * Get detailed information about a specific place
 * 
 * Path Parameters:
 * - placeId: Google Place ID
 */
router.get('/details/:placeId', async (req, res) => {
  try {
    const { placeId } = req.params;

    if (!placeId) {
      return res.status(400).json({
        success: false,
        error: 'Missing place ID',
        message: 'Place ID is required'
      });
    }

    console.log(`📋 Google Places API: Fetching details for place ${placeId}`);

    const result = await getPlaceDetails(placeId);

    if (result.success) {
      res.json({
        success: true,
        details: result.details
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Place not found',
        message: result.error
      });
    }
  } catch (error) {
    console.error('❌ Error in /details route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch place details',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/pharmacies
 * Get nearby pharmacies
 */
router.get('/pharmacies', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }

    const result = await fetchRealTimeNearbyFacilities(
      parseFloat(latitude),
      parseFloat(longitude),
      parseInt(radius) || 5,
      'pharmacy'
    );

    res.json({
      success: result.success,
      facilities: result.facilities || [],
      count: result.count || 0,
      type: 'pharmacy'
    });
  } catch (error) {
    console.error('❌ Error in /pharmacies route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pharmacies',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/hospitals
 * Get nearby hospitals
 */
router.get('/hospitals', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }

    const result = await fetchRealTimeNearbyFacilities(
      parseFloat(latitude),
      parseFloat(longitude),
      parseInt(radius) || 5,
      'hospital'
    );

    res.json({
      success: result.success,
      facilities: result.facilities || [],
      count: result.count || 0,
      type: 'hospital'
    });
  } catch (error) {
    console.error('❌ Error in /hospitals route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospitals',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/clinics
 * Get nearby clinics
 */
router.get('/clinics', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Missing coordinates',
        message: 'Latitude and longitude are required'
      });
    }

    const result = await fetchRealTimeNearbyFacilities(
      parseFloat(latitude),
      parseFloat(longitude),
      parseInt(radius) || 5,
      'clinic'
    );

    res.json({
      success: result.success,
      facilities: result.facilities || [],
      count: result.count || 0,
      type: 'clinic'
    });
  } catch (error) {
    console.error('❌ Error in /clinics route:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch clinics',
      message: error.message
    });
  }
});

/**
 * GET /api/google-places/status
 * Check API status
 */
router.get('/status', (req, res) => {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const isConfigured = !!apiKey && apiKey !== 'YOUR_API_KEY_HERE';

  res.json({
    success: true,
    status: 'Google Places API Service',
    apiConfigured: isConfigured,
    features: [
      'Real-time nearby facilities',
      'Pharmacy search',
      'Hospital search',
      'Clinic search',
      'Place details',
      'Distance calculation',
      'Rating and reviews',
      'Opening hours',
      'Website and phone'
    ],
    timestamp: new Date().toISOString()
  });
});

export default router;
