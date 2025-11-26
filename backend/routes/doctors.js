import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load doctors data
let doctorsData = [];
try {
  const dataPath = path.join(__dirname, '../data/doctors.json');
  const rawData = fs.readFileSync(dataPath, 'utf8');
  const parsed = JSON.parse(rawData);
  doctorsData = parsed.doctors || [];
  console.log(`Loaded ${doctorsData.length} doctors from database`);
} catch (error) {
  console.error('Error loading doctors data:', error.message);
  doctorsData = [];
}

// Get all doctors
router.get('/', (req, res) => {
  try {
    const { state, city, specialization, limit = 50, page = 1 } = req.query;
    
    let filtered = [...doctorsData];

    if (state) {
      filtered = filtered.filter(doc => 
        doc.state.toLowerCase() === state.toLowerCase()
      );
    }

    if (city) {
      filtered = filtered.filter(doc => 
        doc.city.toLowerCase() === city.toLowerCase()
      );
    }

    if (specialization) {
      filtered = filtered.filter(doc => 
        doc.specialization.toLowerCase().includes(specialization.toLowerCase())
      );
    }

    // Pagination
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;

    const paginatedDoctors = filtered.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: paginatedDoctors,
      pagination: {
        total: filtered.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(filtered.length / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({ error: 'Failed to fetch doctors', message: error.message });
  }
});

// Search by specialization
router.get('/search/specialization', (req, res) => {
  try {
    const { q, limit = 50 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const results = doctorsData.filter(doc =>
      doc.specialization.toLowerCase().includes(q.toLowerCase()) ||
      doc.name.toLowerCase().includes(q.toLowerCase())
    ).slice(0, parseInt(limit));

    res.json({
      success: true,
      data: results,
      count: results.length
    });
  } catch (error) {
    console.error('Error searching doctors:', error);
    res.status(500).json({ error: 'Search failed', message: error.message });
  }
});

// Search by location
router.get('/search/location', (req, res) => {
  try {
    const { state, city, limit = 50 } = req.query;
    
    if (!state) {
      return res.status(400).json({ error: 'State is required' });
    }

    let results = doctorsData.filter(doc =>
      doc.state.toLowerCase() === state.toLowerCase()
    );

    if (city) {
      results = results.filter(doc =>
        doc.city.toLowerCase() === city.toLowerCase()
      );
    }

    results = results.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: results,
      count: results.length
    });
  } catch (error) {
    console.error('Error searching by location:', error);
    res.status(500).json({ error: 'Location search failed', message: error.message });
  }
});

// Global search
router.get('/search/global', (req, res) => {
  try {
    const { q, limit = 50 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const lowerQuery = q.toLowerCase();
    const results = doctorsData.filter(doc =>
      doc.name.toLowerCase().includes(lowerQuery) ||
      doc.specialization.toLowerCase().includes(lowerQuery) ||
      doc.clinic.toLowerCase().includes(lowerQuery) ||
      doc.city.toLowerCase().includes(lowerQuery)
    ).slice(0, parseInt(limit));

    res.json({
      success: true,
      data: results,
      count: results.length
    });
  } catch (error) {
    console.error('Error in global search:', error);
    res.status(500).json({ error: 'Global search failed', message: error.message });
  }
});

// Get doctor by ID
router.get('/:id', (req, res) => {
  try {
    const doctor = doctorsData.find(doc => doc._id === req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json({
      success: true,
      data: doctor
    });
  } catch (error) {
    console.error('Error fetching doctor:', error);
    res.status(500).json({ error: 'Failed to fetch doctor', message: error.message });
  }
});

// Get all states
router.get('/meta/states', (req, res) => {
  try {
    const states = [...new Set(doctorsData.map(doc => doc.state))].sort();
    res.json({
      success: true,
      data: states,
      count: states.length
    });
  } catch (error) {
    console.error('Error fetching states:', error);
    res.status(500).json({ error: 'Failed to fetch states', message: error.message });
  }
});

// Get cities by state
router.get('/meta/cities/:state', (req, res) => {
  try {
    const { state } = req.params;
    const cities = [...new Set(
      doctorsData
        .filter(doc => doc.state.toLowerCase() === state.toLowerCase())
        .map(doc => doc.city)
    )].sort();

    res.json({
      success: true,
      data: cities,
      count: cities.length
    });
  } catch (error) {
    console.error('Error fetching cities:', error);
    res.status(500).json({ error: 'Failed to fetch cities', message: error.message });
  }
});

// Get all specializations
router.get('/meta/specializations', (req, res) => {
  try {
    const specializations = [...new Set(doctorsData.map(doc => doc.specialization))].sort();
    res.json({
      success: true,
      data: specializations,
      count: specializations.length
    });
  } catch (error) {
    console.error('Error fetching specializations:', error);
    res.status(500).json({ error: 'Failed to fetch specializations', message: error.message });
  }
});

export default router;
