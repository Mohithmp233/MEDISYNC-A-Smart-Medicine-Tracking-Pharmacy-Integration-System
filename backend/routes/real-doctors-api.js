import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load real doctors data
const doctorsPath = path.join(__dirname, '../data/real-doctors-all-india.json');
let doctorsData = [];

try {
  const data = fs.readFileSync(doctorsPath, 'utf8');
  doctorsData = JSON.parse(data).doctors || [];
  console.log(`✅ Loaded ${doctorsData.length} real doctors from database`);
} catch (error) {
  console.error('❌ Error loading doctors data:', error);
}

// GET all real doctors
router.get('/all', (req, res) => {
  try {
    console.log(`📍 Fetching all ${doctorsData.length} real doctors`);
    res.json({
      success: true,
      count: doctorsData.length,
      doctors: doctorsData
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET doctors by state
router.get('/by-state/:state', (req, res) => {
  try {
    const state = req.params.state;
    const filtered = doctorsData.filter(d => d.state.toLowerCase() === state.toLowerCase());
    console.log(`📍 Found ${filtered.length} doctors in ${state}`);
    res.json({
      success: true,
      state: state,
      count: filtered.length,
      doctors: filtered
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET doctors by city
router.get('/by-city/:city', (req, res) => {
  try {
    const city = req.params.city;
    const filtered = doctorsData.filter(d => d.city.toLowerCase() === city.toLowerCase());
    console.log(`📍 Found ${filtered.length} doctors in ${city}`);
    res.json({
      success: true,
      city: city,
      count: filtered.length,
      doctors: filtered
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET doctors by specialization
router.get('/by-specialization/:specialization', (req, res) => {
  try {
    const specialization = req.params.specialization;
    const filtered = doctorsData.filter(d => 
      d.specialization.toLowerCase().includes(specialization.toLowerCase())
    );
    console.log(`📍 Found ${filtered.length} ${specialization} doctors`);
    res.json({
      success: true,
      specialization: specialization,
      count: filtered.length,
      doctors: filtered
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET all states
router.get('/states/list', (req, res) => {
  try {
    const states = [...new Set(doctorsData.map(d => d.state))].sort();
    console.log(`📍 Found ${states.length} states with doctors`);
    res.json({
      success: true,
      count: states.length,
      states: states
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET all specializations
router.get('/specializations/list', (req, res) => {
  try {
    const specs = [...new Set(doctorsData.map(d => d.specialization))].sort();
    console.log(`📍 Found ${specs.length} specializations`);
    res.json({
      success: true,
      count: specs.length,
      specializations: specs
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET specific doctor by ID
router.get('/:doctorId', (req, res) => {
  try {
    const doctor = doctorsData.find(d => d._id === req.params.doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }
    res.json({
      success: true,
      doctor: doctor
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
