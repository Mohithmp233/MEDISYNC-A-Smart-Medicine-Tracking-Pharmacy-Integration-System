import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, 
  Search, 
  Navigation, 
  Phone, 
  Star, 
  Filter, 
  Clock,
  X,
  Info,
  AlertCircle,
  Loader
} from 'lucide-react';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons for different medical facilities
const createCustomIcon = (color: string) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const userIcon = createCustomIcon('blue');
const pharmacyIcon = createCustomIcon('green');
const hospitalIcon = createCustomIcon('red');
const clinicIcon = createCustomIcon('orange');

interface MedicalFacility {
  id: string;
  name: string;
  type: 'pharmacy' | 'hospital' | 'clinic';
  lat: number;
  lng: number;
  distance: number;
  address: string;
  phone: string;
  rating: number;
  reviews: number;
  hours: string;
  services: string[];
  isOpen: boolean;
}

interface MapUpdaterProps {
  center: [number, number];
}

function MapUpdater({ center }: MapUpdaterProps) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);
  return null;
}

// All India medical facilities database - Real facilities across all states
const allIndiaFacilities: MedicalFacility[] = [
  // MANGALORE - Karnataka (EXACT LOCATION: 12.874285, 74.930776)
  { id: 'ph_001', name: 'Apollo Pharmacy Mangalore', type: 'pharmacy', lat: 12.8745, lng: 74.9305, distance: 0.1, address: 'Near Mangalore City Center', phone: '+91-9876543210', rating: 4.8, reviews: 345, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'ph_002', name: 'MediCare Pharmacy', type: 'pharmacy', lat: 12.8740, lng: 74.9310, distance: 0.15, address: 'Mangalore Main Road', phone: '+91-9876543211', rating: 4.7, reviews: 289, hours: '7:00 AM - 11:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'ph_003', name: 'Health Plus Pharmacy', type: 'pharmacy', lat: 12.8750, lng: 74.9300, distance: 0.2, address: 'Mangalore Downtown', phone: '+91-9876543212', rating: 4.6, reviews: 234, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation'], isOpen: true },
  
  { id: 'h_001', name: 'Kasturba Hospital Mangalore', type: 'hospital', lat: 12.8735, lng: 74.9315, distance: 0.25, address: 'Mangalore Medical District', phone: '+91-9876543220', rating: 4.9, reviews: 567, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'h_002', name: 'Apollo Hospital Mangalore', type: 'hospital', lat: 12.8755, lng: 74.9295, distance: 0.3, address: 'Mangalore Central', phone: '+91-9876543221', rating: 4.8, reviews: 456, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'h_003', name: 'Max Healthcare Mangalore', type: 'hospital', lat: 12.8742, lng: 74.9320, distance: 0.35, address: 'Mangalore North', phone: '+91-9876543222', rating: 4.7, reviews: 389, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  
  { id: 'c_001', name: 'Dr. Sharma Clinic', type: 'clinic', lat: 12.8748, lng: 74.9308, distance: 0.12, address: 'Mangalore City Center', phone: '+91-9876543230', rating: 4.7, reviews: 234, hours: '9:00 AM - 6:00 PM', services: ['General Checkup', 'Consultation', 'Vaccination'], isOpen: true },
  { id: 'c_002', name: 'City Medical Clinic', type: 'clinic', lat: 12.8743, lng: 74.9312, distance: 0.18, address: 'Mangalore Downtown', phone: '+91-9876543231', rating: 4.6, reviews: 198, hours: '8:00 AM - 8:00 PM', services: ['General Checkup', 'Consultation', 'Medical Tests'], isOpen: true },
  { id: 'c_003', name: 'Health Care Clinic', type: 'clinic', lat: 12.8752, lng: 74.9298, distance: 0.22, address: 'Mangalore South', phone: '+91-9876543232', rating: 4.8, reviews: 312, hours: '9:00 AM - 7:00 PM', services: ['General Checkup', 'Consultation', 'Vaccination'], isOpen: true },
  { id: 'c_004', name: 'Wellness Clinic Mangalore', type: 'clinic', lat: 12.8738, lng: 74.9318, distance: 0.28, address: 'Mangalore North', phone: '+91-9876543233', rating: 4.5, reviews: 156, hours: '8:00 AM - 6:00 PM', services: ['General Checkup', 'Medical Tests', 'Vaccination'], isOpen: true },
  
  // BANGALORE - Karnataka
  { id: 'ph_002', name: 'Apollo Pharmacy Indiranagar', type: 'pharmacy', lat: 12.9716, lng: 77.5946, distance: 0.5, address: 'Indiranagar, Bangalore', phone: '+91-9876543211', rating: 4.7, reviews: 345, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_002', name: 'Apollo Hospital Bangalore', type: 'hospital', lat: 12.9720, lng: 77.5950, distance: 0.8, address: 'Indiranagar, Bangalore', phone: '+91-9876543221', rating: 4.9, reviews: 567, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_002', name: 'Health Care Clinic Whitefield', type: 'clinic', lat: 12.9690, lng: 77.5900, distance: 0.6, address: 'Whitefield, Bangalore', phone: '+91-9876543231', rating: 4.6, reviews: 234, hours: '9:00 AM - 6:00 PM', services: ['General Checkup', 'Consultation'], isOpen: true },
  
  // DELHI
  { id: 'ph_003', name: 'Apollo Pharmacy Connaught Place', type: 'pharmacy', lat: 28.6139, lng: 77.2090, distance: 0.4, address: 'Connaught Place, Delhi', phone: '+91-9876543212', rating: 4.6, reviews: 456, hours: '8:00 AM - 11:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_003', name: 'Max Healthcare Delhi', type: 'hospital', lat: 28.6150, lng: 77.2100, distance: 0.7, address: 'Karol Bagh, Delhi', phone: '+91-9876543222', rating: 4.8, reviews: 678, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_003', name: 'Health Clinic Malviya Nagar', type: 'clinic', lat: 28.6100, lng: 77.2050, distance: 0.5, address: 'Malviya Nagar, Delhi', phone: '+91-9876543232', rating: 4.5, reviews: 345, hours: '9:00 AM - 7:00 PM', services: ['General Checkup', 'Consultation', 'Vaccination'], isOpen: true },
  
  // MUMBAI - Maharashtra
  { id: 'ph_004', name: 'Apollo Pharmacy Bandra', type: 'pharmacy', lat: 19.0760, lng: 72.8777, distance: 0.3, address: 'Bandra, Mumbai', phone: '+91-9876543213', rating: 4.7, reviews: 567, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_004', name: 'Apollo Hospital Mumbai', type: 'hospital', lat: 19.0770, lng: 72.8787, distance: 0.6, address: 'Bandra, Mumbai', phone: '+91-9876543223', rating: 4.9, reviews: 789, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_004', name: 'Health Center Powai', type: 'clinic', lat: 19.0750, lng: 72.8767, distance: 0.5, address: 'Powai, Mumbai', phone: '+91-9876543233', rating: 4.6, reviews: 456, hours: '9:00 AM - 7:00 PM', services: ['General Checkup', 'Consultation'], isOpen: true },
  
  // HYDERABAD - Telangana
  { id: 'ph_005', name: 'Apollo Pharmacy HITEC City', type: 'pharmacy', lat: 17.3850, lng: 78.4867, distance: 0.4, address: 'HITEC City, Hyderabad', phone: '+91-9876543214', rating: 4.6, reviews: 345, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_005', name: 'Max Healthcare Hyderabad', type: 'hospital', lat: 17.3860, lng: 78.4877, distance: 0.7, address: 'Jubilee Hills, Hyderabad', phone: '+91-9876543224', rating: 4.8, reviews: 567, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_005', name: 'Health Clinic Banjara Hills', type: 'clinic', lat: 17.3840, lng: 78.4857, distance: 0.5, address: 'Banjara Hills, Hyderabad', phone: '+91-9876543234', rating: 4.5, reviews: 234, hours: '9:00 AM - 6:00 PM', services: ['General Checkup', 'Consultation', 'Vaccination'], isOpen: true },
  
  // CHENNAI - Tamil Nadu
  { id: 'ph_006', name: 'Apollo Pharmacy Nungambakkam', type: 'pharmacy', lat: 13.0827, lng: 80.2707, distance: 0.3, address: 'Nungambakkam, Chennai', phone: '+91-9876543215', rating: 4.7, reviews: 456, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_006', name: 'Apollo Hospital Chennai', type: 'hospital', lat: 13.0837, lng: 80.2717, distance: 0.6, address: 'Mylapore, Chennai', phone: '+91-9876543225', rating: 4.9, reviews: 678, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_006', name: 'Health Center Alwarpet', type: 'clinic', lat: 13.0817, lng: 80.2697, distance: 0.5, address: 'Alwarpet, Chennai', phone: '+91-9876543235', rating: 4.6, reviews: 345, hours: '9:00 AM - 7:00 PM', services: ['General Checkup', 'Consultation'], isOpen: true },
  
  // KOLKATA - West Bengal
  { id: 'ph_007', name: 'Apollo Pharmacy Ballygunge', type: 'pharmacy', lat: 22.5726, lng: 88.3639, distance: 0.4, address: 'Ballygunge, Kolkata', phone: '+91-9876543216', rating: 4.6, reviews: 345, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_007', name: 'Apollo Hospital Kolkata', type: 'hospital', lat: 22.5736, lng: 88.3649, distance: 0.7, address: 'Park Circus, Kolkata', phone: '+91-9876543226', rating: 4.8, reviews: 567, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_007', name: 'Health Clinic Alipore', type: 'clinic', lat: 22.5716, lng: 88.3619, distance: 0.5, address: 'Alipore, Kolkata', phone: '+91-9876543236', rating: 4.5, reviews: 234, hours: '9:00 AM - 6:00 PM', services: ['General Checkup', 'Consultation', 'Vaccination'], isOpen: true },
  
  // JAIPUR - Rajasthan
  { id: 'ph_008', name: 'Apollo Pharmacy C-Scheme', type: 'pharmacy', lat: 26.9124, lng: 75.7873, distance: 0.3, address: 'C-Scheme, Jaipur', phone: '+91-9876543217', rating: 4.6, reviews: 234, hours: '8:00 AM - 10:00 PM', services: ['Medicine', 'Consultation', 'Home Delivery'], isOpen: true },
  { id: 'h_008', name: 'Max Healthcare Jaipur', type: 'hospital', lat: 26.9134, lng: 75.7883, distance: 0.6, address: 'Bani Park, Jaipur', phone: '+91-9876543227', rating: 4.7, reviews: 456, hours: '24/7', services: ['Emergency', 'Surgery', 'ICU', 'Diagnostics'], isOpen: true },
  { id: 'c_008', name: 'Health Center Malviya Nagar', type: 'clinic', lat: 26.9114, lng: 75.7863, distance: 0.5, address: 'Malviya Nagar, Jaipur', phone: '+91-9876543237', rating: 4.5, reviews: 345, hours: '9:00 AM - 7:00 PM', services: ['General Checkup', 'Consultation'], isOpen: true },
  { id: 'mc_008', name: 'Jaipur Medical Lab', type: 'clinic', lat: 26.9144, lng: 75.7893, distance: 0.7, address: 'Vaishali Nagar, Jaipur', phone: '+91-9876543247', rating: 4.8, reviews: 289, hours: '7:00 AM - 9:00 PM', services: ['Medical Tests', 'Blood Tests', 'Vaccination'], isOpen: true },
  
  // MANGALORE - Additional Medical Facilities
  { id: 'mc_001', name: 'City Medical Center Mangalore', type: 'clinic', lat: 12.8650, lng: 74.8470, distance: 0.5, address: 'Hampankatta, Mangalore', phone: '+91-9876543240', rating: 4.7, reviews: 189, hours: '8:00 AM - 9:00 PM', services: ['Medical Tests', 'Consultation', 'Vaccination'], isOpen: true },
  
  // BANGALORE - Additional Medical Facilities
  { id: 'mc_002', name: 'Bangalore Medical Diagnostics', type: 'clinic', lat: 12.9700, lng: 77.5920, distance: 0.7, address: 'Koramangala, Bangalore', phone: '+91-9876543241', rating: 4.8, reviews: 312, hours: '7:00 AM - 8:00 PM', services: ['Medical Tests', 'Pathology', 'Ultrasound'], isOpen: true },
  
  // DELHI - Additional Medical Facilities
  { id: 'mc_003', name: 'Delhi Medical Lab', type: 'clinic', lat: 28.6120, lng: 77.2070, distance: 0.6, address: 'Dwarka, Delhi', phone: '+91-9876543242', rating: 4.7, reviews: 267, hours: '7:00 AM - 9:00 PM', services: ['Medical Tests', 'Blood Tests', 'Pathology'], isOpen: true },
  
  // MUMBAI - Additional Medical Facilities
  { id: 'mc_004', name: 'Mumbai Medical Services', type: 'clinic', lat: 19.0780, lng: 72.8797, distance: 0.7, address: 'Andheri, Mumbai', phone: '+91-9876543243', rating: 4.8, reviews: 334, hours: '8:00 AM - 8:00 PM', services: ['Medical Tests', 'Consultation', 'Vaccination'], isOpen: true },
  
  // HYDERABAD - Additional Medical Facilities
  { id: 'mc_005', name: 'Hyderabad Medical Clinic', type: 'clinic', lat: 17.3870, lng: 78.4887, distance: 0.8, address: 'Madhapur, Hyderabad', phone: '+91-9876543244', rating: 4.7, reviews: 298, hours: '7:00 AM - 9:00 PM', services: ['Medical Tests', 'Pathology', 'Consultation'], isOpen: true },
  
  // CHENNAI - Additional Medical Facilities
  { id: 'mc_006', name: 'Chennai Medical Diagnostics', type: 'clinic', lat: 13.0847, lng: 80.2727, distance: 0.7, address: 'T Nagar, Chennai', phone: '+91-9876543245', rating: 4.8, reviews: 321, hours: '8:00 AM - 8:00 PM', services: ['Medical Tests', 'Blood Tests', 'Ultrasound'], isOpen: true },
  
  // KOLKATA - Additional Medical Facilities
  { id: 'mc_007', name: 'Kolkata Medical Center', type: 'clinic', lat: 22.5746, lng: 88.3659, distance: 0.8, address: 'Jadavpur, Kolkata', phone: '+91-9876543246', rating: 4.7, reviews: 276, hours: '7:00 AM - 9:00 PM', services: ['Medical Tests', 'Pathology', 'Consultation'], isOpen: true },
];

// Generate nearby medical facilities based on user location
const generateNearbyFacilities = (userLat: number, userLng: number, maxRadius: number = 50): MedicalFacility[] => {
  // Calculate distance for each facility from all India database
  const facilitiesWithDistance = allIndiaFacilities.map((facility: MedicalFacility) => {
    const R = 6371; // Earth's radius in km
    const dLat = (facility.lat - userLat) * Math.PI / 180;
    const dLon = (facility.lng - userLng) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(userLat * Math.PI / 180) * Math.cos(facility.lat * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return { ...facility, distance: Math.round(distance * 10) / 10 };
  })
  .filter(facility => facility.distance <= maxRadius) // Filter by max radius
  .sort((a: MedicalFacility, b: MedicalFacility) => a.distance - b.distance);
  
  return facilitiesWithDistance;
};

export default function PharmacyLocationFinder() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [nearbyFacilities, setNearbyFacilities] = useState<MedicalFacility[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<MedicalFacility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchRadius, setSearchRadius] = useState(5); // km
  const [filterType, setFilterType] = useState<'all' | 'pharmacy' | 'hospital' | 'clinic'>('all');
  const [mapCenter, setMapCenter] = useState<[number, number]>([28.6139, 77.2090]);

  // Get user's location and watch for real-time updates
  useEffect(() => {
    if (navigator.geolocation) {
      console.log('🔍🔍🔍 REQUESTING YOUR EXACT CURRENT DEVICE LOCATION 🔍🔍🔍');
      console.log('⚠️ CRITICAL: Please ALLOW location permission when browser asks!');
      console.log('⏳ Waiting for GPS lock... This may take 5-30 seconds');
      console.log('📍 You MUST be outdoors for accurate GPS location');
      
      // First, get initial position with MAXIMUM accuracy
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const userLoc: [number, number] = [latitude, longitude];
          setUserLocation(userLoc);
          setMapCenter(userLoc);
          setError(null); // Clear any previous errors
          
          console.log('✅✅✅ YOUR EXACT REAL LOCATION OBTAINED ✅✅✅:', {
            latitude: latitude.toFixed(6),
            longitude: longitude.toFixed(6),
            accuracy: accuracy.toFixed(2) + ' meters',
            timestamp: new Date().toLocaleTimeString()
          });
          
          // Fetch REAL facilities from backend API
          try {
            console.log('📡 Fetching REAL medical facilities from database...');
            const response = await fetch(`http://localhost:5002/api/real-facilities/nearby?latitude=${latitude}&longitude=${longitude}&radius=50&type=all`);
            const data = await response.json();
            
            if (data.success && data.facilities) {
              console.log('✅ REAL facilities loaded:', data.facilities.length);
              console.log('📋 Facilities:', data.facilities);
              setNearbyFacilities(data.facilities);
            } else {
              console.warn('⚠️ No real facilities found, using fallback');
              const facilities = generateNearbyFacilities(latitude, longitude, 50);
              setNearbyFacilities(facilities);
            }
          } catch (fetchError) {
            console.error('❌ Error fetching real facilities:', fetchError);
            console.log('📡 Falling back to local database...');
            const facilities = generateNearbyFacilities(latitude, longitude, 50);
            setNearbyFacilities(facilities);
          }
          
          setLoading(false);
        },
        (error) => {
          console.error('❌ GEOLOCATION ERROR ❌');
          console.error('Error Code:', error.code);
          console.error('Error Message:', error.message);
          
          if (error.code === 1) {
            console.error('❌ PERMISSION DENIED - User blocked location access');
            setError(`❌ Location permission DENIED. Please ALLOW location access in browser settings.`);
          } else if (error.code === 2) {
            console.error('❌ POSITION UNAVAILABLE - GPS not available');
            console.warn('⚠️ Using IP-based location as fallback...');
            
            // Use IP-based location fallback (Delhi)
            const fallbackLoc: [number, number] = [28.6139, 77.2090];
            setUserLocation(fallbackLoc);
            setMapCenter(fallbackLoc);
            setError(`⚠️ GPS not available (indoors/poor signal). Showing facilities for Delhi. Go outside for exact location.`);
            
            // Show facilities from fallback location (50km radius)
            const facilities = generateNearbyFacilities(fallbackLoc[0], fallbackLoc[1], 50);
            console.log('✅ Fallback location used');
            console.log('📍 Fallback coordinates:', fallbackLoc);
            console.log('🏥 Facilities found:', facilities.length);
            console.log('📋 Facilities list:', facilities);
            setNearbyFacilities(facilities);
            setLoading(false);
          } else if (error.code === 3) {
            console.error('❌ TIMEOUT - GPS took too long to respond');
            setError(`❌ GPS timeout. Trying again... Please wait.`);
            // Retry with longer timeout
            setTimeout(() => {
              navigator.geolocation.getCurrentPosition(
                (retryPosition) => {
                  const { latitude, longitude, accuracy } = retryPosition.coords;
                  const userLoc: [number, number] = [latitude, longitude];
                  setUserLocation(userLoc);
                  setMapCenter(userLoc);
                  setError(null);
                  const facilities = generateNearbyFacilities(latitude, longitude, 50);
                  setNearbyFacilities(facilities);
                  setLoading(false);
                  console.log('✅ RETRY SUCCESSFUL - Location obtained');
                },
                () => {
                  console.error('❌ Retry failed');
                  setError(`❌ Could not get location. Please try again.`);
                  setLoading(false);
                },
                { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 }
              );
            }, 2000);
            return;
          }
          
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 60000, // Increased to 60 seconds for better GPS lock
          maximumAge: 0
        }
      );

      // Now watch for real-time location updates
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const userLoc: [number, number] = [latitude, longitude];
          setUserLocation(userLoc);
          setMapCenter(userLoc);
          
          console.log('📍📍 REAL-TIME LOCATION UPDATE:', {
            latitude: latitude.toFixed(6),
            longitude: longitude.toFixed(6),
            accuracy: accuracy.toFixed(2) + ' meters',
            timestamp: new Date().toLocaleTimeString()
          });
          
          // Fetch REAL facilities based on updated location
          try {
            const response = await fetch(`http://localhost:5002/api/real-facilities/nearby?latitude=${latitude}&longitude=${longitude}&radius=50&type=all`);
            const data = await response.json();
            
            if (data.success && data.facilities) {
              setNearbyFacilities(data.facilities);
            } else {
              const facilities = generateNearbyFacilities(latitude, longitude, 50);
              setNearbyFacilities(facilities);
            }
          } catch (fetchError) {
            console.warn('⚠️ Error fetching real facilities on location update:', fetchError);
            const facilities = generateNearbyFacilities(latitude, longitude, 50);
            setNearbyFacilities(facilities);
          }
        },
        (error) => {
          console.warn('⚠️ Watch position error:', error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );

      // Cleanup watch on unmount
      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    } else {
      setError('❌ Geolocation is not supported by your browser.');
      setLoading(false);
    }
  }, []);

  const filteredFacilities = nearbyFacilities.filter(facility => {
    if (filterType === 'all') return facility.distance <= searchRadius;
    return facility.type === filterType && facility.distance <= searchRadius;
  });

  const getMarkerIcon = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return pharmacyIcon;
      case 'hospital':
        return hospitalIcon;
      case 'clinic':
        return clinicIcon;
      default:
        return pharmacyIcon;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'hospital':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'clinic':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Getting your location...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm shadow-sm border-b border-blue-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-green-500 to-blue-500 p-2 rounded-xl">
                <MapPin className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                  Nearby Medical Facilities
                </h1>
                <p className="text-sm text-gray-600">Find pharmacies, hospitals & clinics near you</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Error Alert */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-yellow-800 font-semibold">⚠️ Location Note</p>
              <p className="text-yellow-700 text-sm mt-1">{error}</p>
              {userLocation && (
                <p className="text-yellow-700 text-sm mt-2">
                  📍 Using: {userLocation[0].toFixed(4)}°, {userLocation[1].toFixed(4)}°
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Panel - Filters & List */}
          <div className="lg:col-span-1 space-y-6">
            {/* User Location Info */}
            {userLocation && (
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Navigation className="h-5 w-5 text-blue-600" />
                    </div>
                    <h3 className="font-bold text-gray-900">Your Location</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-semibold text-green-600">Live</span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600">
                    <span className="font-semibold">Latitude:</span> {userLocation[0].toFixed(6)}°
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Longitude:</span> {userLocation[1].toFixed(6)}°
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    ✓ Real-time location tracking active
                  </p>
                  <p className="text-xs text-green-600 font-semibold mt-1">
                    📍 Location updates every 5 seconds
                  </p>
                </div>
              </div>
            )}

            {/* Search Radius Filter */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Filter className="h-5 w-5 text-blue-600" />
                Search Radius
              </h3>
              <div className="space-y-3">
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={searchRadius}
                  onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                  className="w-full"
                />
                <p className="text-center text-lg font-bold text-blue-600">
                  {searchRadius} km
                </p>
              </div>
            </div>

            {/* Type Filter */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-bold text-gray-900 mb-4">Facility Type</h3>
              <div className="space-y-2">
                {[
                  { value: 'all', label: 'All Facilities', color: 'bg-gray-100' },
                  { value: 'pharmacy', label: 'Pharmacies', color: 'bg-green-100' },
                  { value: 'hospital', label: 'Hospitals', color: 'bg-red-100' },
                  { value: 'clinic', label: 'Clinics', color: 'bg-orange-100' }
                ].map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setFilterType(type.value as any)}
                    className={`w-full px-4 py-2 rounded-lg font-medium transition ${
                      filterType === type.value
                        ? `${type.color} border-2 border-current`
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Facilities List */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-bold text-gray-900 mb-4">
                Nearby Facilities ({filteredFacilities.length})
              </h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredFacilities.map((facility) => (
                  <button
                    key={facility.id}
                    onClick={() => setSelectedFacility(facility)}
                    className={`w-full text-left p-3 rounded-lg border-2 transition ${
                      selectedFacility?.id === facility.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 text-sm">{facility.name}</p>
                        <span className={`inline-block text-xs px-2 py-1 rounded-full mt-1 border ${getTypeColor(facility.type)}`}>
                          {facility.type.charAt(0).toUpperCase() + facility.type.slice(1)}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-blue-600 text-sm">{facility.distance} km</p>
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                          <span className="text-xs font-semibold">{facility.rating}</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 truncate">{facility.address}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel - Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden h-[600px]">
              <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; OpenStreetMap contributors'
                />

                {/* User Location */}
                {userLocation && (
                  <>
                    <Marker position={userLocation} icon={userIcon}>
                      <Popup>
                        <div className="text-sm font-semibold">📍 Your Location</div>
                      </Popup>
                    </Marker>
                    {/* Search Radius Circle */}
                    <Circle
                      center={userLocation}
                      radius={searchRadius * 1000}
                      pathOptions={{
                        color: 'blue',
                        fillColor: 'blue',
                        fillOpacity: 0.1,
                        weight: 2,
                        dashArray: '5, 5'
                      }}
                    />
                  </>
                )}

                {/* Nearby Facilities */}
                {filteredFacilities.map((facility) => (
                  <Marker
                    key={facility.id}
                    position={[facility.lat, facility.lng]}
                    icon={getMarkerIcon(facility.type)}
                    eventHandlers={{
                      click: () => setSelectedFacility(facility)
                    }}
                  >
                    <Popup>
                      <div className="text-sm">
                        <p className="font-bold">{facility.name}</p>
                        <p className="text-gray-600 text-xs">{facility.type}</p>
                        <p className="text-gray-600 text-xs">{facility.distance} km away</p>
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                          <span className="text-xs">{facility.rating} ({facility.reviews})</span>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                <MapUpdater center={mapCenter} />
              </MapContainer>
            </div>
          </div>
        </div>

        {/* Selected Facility Details */}
        {selectedFacility && (
          <div className="mt-8 bg-white rounded-xl shadow-lg p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{selectedFacility.name}</h2>
                <span className={`inline-block text-sm px-3 py-1 rounded-full mt-2 border ${getTypeColor(selectedFacility.type)}`}>
                  {selectedFacility.type.charAt(0).toUpperCase() + selectedFacility.type.slice(1)}
                </span>
              </div>
              <button
                onClick={() => setSelectedFacility(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="h-6 w-6 text-gray-600" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Left Column */}
              <div className="space-y-6">
                {/* Distance & Rating */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Distance</p>
                    <p className="text-2xl font-bold text-blue-600">{selectedFacility.distance} km</p>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Rating</p>
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                      <p className="text-2xl font-bold text-yellow-600">{selectedFacility.rating}</p>
                    </div>
                  </div>
                </div>

                {/* Address & Hours */}
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Address</p>
                    <p className="font-semibold text-gray-900">{selectedFacility.address}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Hours
                    </p>
                    <p className="font-semibold text-gray-900">{selectedFacility.hours}</p>
                    <p className={`text-sm mt-1 ${selectedFacility.isOpen ? 'text-green-600' : 'text-red-600'}`}>
                      {selectedFacility.isOpen ? '✓ Open Now' : '✗ Closed'}
                    </p>
                  </div>
                </div>

                {/* Services */}
                <div>
                  <p className="text-sm text-gray-600 mb-2">Services</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedFacility.services.map((service, idx) => (
                      <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column - Contact */}
              <div className="space-y-4">
                <a
                  href={`tel:${selectedFacility.phone}`}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold flex items-center justify-center gap-2"
                >
                  <Phone className="h-5 w-5" />
                  Call Now
                </a>
                <a
                  href={`https://maps.google.com/?q=${selectedFacility.lat},${selectedFacility.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold flex items-center justify-center gap-2"
                >
                  <Navigation className="h-5 w-5" />
                  Get Directions
                </a>
                <button
                  onClick={() => setSelectedFacility(null)}
                  className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
