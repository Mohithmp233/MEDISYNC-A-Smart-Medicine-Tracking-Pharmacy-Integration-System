import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Phone, MapPin, Clock, Star, Search } from 'lucide-react';

interface Doctor {
  _id: string;
  name: string;
  specialization: string;
  qualification: string;
  experience: number;
  state: string;
  city: string;
  area: string;
  latitude: number;
  longitude: number;
  phone: string;
  email: string;
  clinic: string;
  address: string;
  consultationFee: number;
  rating: number;
  reviews: number;
  availableDays: string[];
  availableTime: string;
  languages: string[];
  distance?: number;
}

const RealDoctorsMap: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [searchRadius, setSearchRadius] = useState(50);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          console.log(`📍 User location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        },
        (error) => {
          console.error('❌ Geolocation error:', error);
          // Default to New Delhi
          setUserLocation({ lat: 28.6139, lng: 77.2090 });
        }
      );
    }
  }, []);

  // Load all doctors and metadata
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        setLoading(true);
        
        // Fetch all doctors
        const doctorsResponse = await fetch('http://localhost:5002/api/real-doctors/all');
        const doctorsData = await doctorsResponse.json();
        
        if (doctorsData.success) {
          setDoctors(doctorsData.doctors);
          setFilteredDoctors(doctorsData.doctors);
          console.log(`✅ Loaded ${doctorsData.doctors.length} real doctors`);
        }
        
        // Fetch specializations
        const specsResponse = await fetch('http://localhost:5002/api/real-doctors/specializations');
        const specsData = await specsResponse.json();
        if (specsData.success) {
          setSpecializations(specsData.specializations);
        }
        
        // Fetch states
        const statesResponse = await fetch('http://localhost:5002/api/real-doctors/states');
        const statesData = await statesResponse.json();
        if (statesData.success) {
          setStates(statesData.states);
        }
      } catch (error) {
        console.error('❌ Error loading doctors:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadDoctors();
  }, []);

  // Filter doctors based on search criteria
  useEffect(() => {
    let filtered = doctors;
    
    // Search by name, clinic, or specialization
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(d =>
        d.name.toLowerCase().includes(term) ||
        d.clinic.toLowerCase().includes(term) ||
        d.specialization.toLowerCase().includes(term)
      );
    }
    
    // Filter by specialization
    if (selectedSpecialization) {
      filtered = filtered.filter(d => d.specialization === selectedSpecialization);
    }
    
    // Filter by state
    if (selectedState) {
      filtered = filtered.filter(d => d.state === selectedState);
    }
    
    // Filter by distance from user location
    if (userLocation) {
      filtered = filtered.map(d => ({
        ...d,
        distance: calculateDistance(
          userLocation.lat,
          userLocation.lng,
          d.latitude,
          d.longitude
        )
      })).filter(d => d.distance! <= searchRadius)
        .sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }
    
    setFilteredDoctors(filtered);
  }, [searchTerm, selectedSpecialization, selectedState, searchRadius, doctors, userLocation]);

  // Calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Custom markers
  const userMarker = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const doctorMarker = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading real doctors with exact locations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-lg p-6">
        <h1 className="text-3xl font-bold text-indigo-600 mb-2">🏥 Real Doctors Directory</h1>
        <p className="text-gray-600">Find doctors with exact locations across India</p>
      </div>

      {/* Search and Filter Panel */}
      <div className="bg-white shadow-md p-4 m-4 rounded-lg space-y-4">
        {/* Search Bar */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by doctor name, clinic, or specialization..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Specialization Filter */}
          <select
            value={selectedSpecialization}
            onChange={(e) => setSelectedSpecialization(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Specializations</option>
            {specializations.map(spec => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>

          {/* State Filter */}
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All States</option>
            {states.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>

          {/* Radius Filter */}
          <div>
            <label className="text-sm text-gray-600">Search Radius: {searchRadius}km</label>
            <input
              type="range"
              min="1"
              max="100"
              value={searchRadius}
              onChange={(e) => setSearchRadius(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-center bg-indigo-50 rounded-lg">
            <span className="text-lg font-semibold text-indigo-600">
              {filteredDoctors.length} Doctors Found
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex gap-4 p-4 overflow-hidden">
        {/* Map */}
        <div className="flex-1 rounded-lg shadow-lg overflow-hidden">
          {userLocation && (
            <MapContainer
              center={[userLocation.lat, userLocation.lng]}
              zoom={10}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              
              {/* User Location */}
              <Marker position={[userLocation.lat, userLocation.lng]} icon={userMarker}>
                <Popup>
                  <div className="text-center">
                    <p className="font-semibold">Your Location</p>
                    <p className="text-sm text-gray-600">
                      {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                    </p>
                  </div>
                </Popup>
              </Marker>

              {/* Search Radius Circle */}
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={searchRadius * 1000}
                pathOptions={{ color: 'blue', weight: 2, opacity: 0.3 }}
              />

              {/* Doctor Markers */}
              {filteredDoctors.map(doctor => (
                <Marker
                  key={doctor._id}
                  position={[doctor.latitude, doctor.longitude]}
                  icon={doctorMarker}
                  eventHandlers={{
                    click: () => setSelectedDoctor(doctor)
                  }}
                >
                  <Popup>
                    <div className="w-64">
                      <h3 className="font-bold text-indigo-600">{doctor.name}</h3>
                      <p className="text-sm text-gray-600">{doctor.specialization}</p>
                      <p className="text-sm font-semibold mt-2">{doctor.clinic}</p>
                      <p className="text-xs text-gray-500">{doctor.address}</p>
                      {doctor.distance && (
                        <p className="text-xs text-blue-600 mt-1">
                          📍 {doctor.distance.toFixed(1)}km away
                        </p>
                      )}
                      <div className="flex gap-2 mt-2">
                        <a
                          href={`tel:${doctor.phone}`}
                          className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                        >
                          Call
                        </a>
                        <button
                          onClick={() => window.open(`https://www.google.com/maps?q=${doctor.latitude},${doctor.longitude}`, '_blank')}
                          className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                        >
                          Navigate
                        </button>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </div>

        {/* Doctors List */}
        <div className="w-96 bg-white rounded-lg shadow-lg overflow-y-auto">
          <div className="sticky top-0 bg-indigo-600 text-white p-4">
            <h2 className="text-lg font-bold">Doctors Near You</h2>
          </div>
          
          <div className="p-4 space-y-3">
            {filteredDoctors.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No doctors found matching your criteria</p>
              </div>
            ) : (
              filteredDoctors.map(doctor => (
                <div
                  key={doctor._id}
                  onClick={() => setSelectedDoctor(doctor)}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition ${
                    selectedDoctor?._id === doctor._id
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-gray-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-indigo-600">{doctor.name}</h3>
                      <p className="text-sm text-gray-600">{doctor.specialization}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star size={16} className="text-yellow-500 fill-yellow-500" />
                      <span className="text-sm font-semibold">{doctor.rating}</span>
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-500 mb-2">{doctor.clinic}</p>
                  
                  <div className="space-y-1 text-xs text-gray-600 mb-2">
                    <div className="flex items-center gap-2">
                      <MapPin size={14} />
                      <span>{doctor.area}, {doctor.city}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} />
                      <span>{doctor.availableTime}</span>
                    </div>
                    {doctor.distance && (
                      <div className="flex items-center gap-2 text-blue-600 font-semibold">
                        <MapPin size={14} />
                        <span>{doctor.distance.toFixed(1)}km away</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <a
                      href={`tel:${doctor.phone}`}
                      className="flex-1 text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600 flex items-center justify-center gap-1"
                    >
                      <Phone size={14} />
                      Call
                    </a>
                    <button
                      onClick={() => window.open(`https://www.google.com/maps?q=${doctor.latitude},${doctor.longitude}`, '_blank')}
                      className="flex-1 text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 flex items-center justify-center gap-1"
                    >
                      <MapPin size={14} />
                      Navigate
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealDoctorsMap;
