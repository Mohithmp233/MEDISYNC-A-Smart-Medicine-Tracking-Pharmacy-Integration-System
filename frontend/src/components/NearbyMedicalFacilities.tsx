import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Phone,
  Star,
  Clock,
  Navigation,
  Heart,
  AlertCircle,
  Loader
} from 'lucide-react';

// Fix for default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons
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
  hours: string;
  isOpen: boolean;
}

const NearbyMedicalFacilities: React.FC = () => {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [facilities, setFacilities] = useState<MedicalFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchRadius, setSearchRadius] = useState(5);
  const [filterType, setFilterType] = useState<'all' | 'pharmacy' | 'hospital' | 'clinic'>('all');
  const [mapCenter, setMapCenter] = useState<[number, number]>([12.9716, 74.9260]); // Mangalore
  const [favorites, setFavorites] = useState<string[]>([]);

  // Real-time location tracking with real medical facilities
  useEffect(() => {
    if (navigator.geolocation) {
      console.log('📍 Starting real-time location tracking...');
      
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          console.log(`📍 Real Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          
          setUserLocation({ lat: latitude, lng: longitude });
          setMapCenter([latitude, longitude]);

          // Fetch REAL facilities from backend (which uses Google Places API)
          try {
            console.log('🔍 Fetching REAL medical facilities from Google Places...');
            const response = await fetch(
              `http://localhost:5002/api/real-medical-facilities/nearby?latitude=${latitude}&longitude=${longitude}&radius=${searchRadius}&type=${filterType}`,
              {
                headers: {
                  'Content-Type': 'application/json'
                }
              }
            );
            const data = await response.json();

            if (data.success && data.facilities && data.facilities.length > 0) {
              console.log(`✅ Found ${data.facilities.length} REAL facilities`);
              setFacilities(data.facilities);
              setError(null);
            } else {
              console.warn('⚠️ No facilities found - checking if API is configured');
              setError('No medical facilities found nearby. Make sure location permission is enabled.');
            }
          } catch (err) {
            console.error('❌ Error fetching facilities:', err);
            setError('Failed to fetch medical facilities. Check backend connection.');
          }
          
          setLoading(false);
        },
        (err) => {
          console.error('❌ Geolocation error:', err);
          if (err.code === 1) {
            setError('❌ Location permission denied. Please enable location access in browser settings.');
          } else if (err.code === 2) {
            setError('⚠️ GPS signal not available. Please try again in an open area.');
          } else {
            setError('❌ Unable to get your location. Please enable location services.');
          }
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [searchRadius, filterType]);

  // Filter facilities
  const filteredFacilities = facilities
    .filter(f => filterType === 'all' || f.type === filterType)
    .sort((a, b) => a.distance - b.distance);

  // Get marker icon
  const getMarkerIcon = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return pharmacyIcon;
      case 'hospital':
        return hospitalIcon;
      case 'clinic':
        return clinicIcon;
      default:
        return userIcon;
    }
  };

  // Get type badge color
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return 'bg-green-100 text-green-800';
      case 'hospital':
        return 'bg-red-100 text-red-800';
      case 'clinic':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  // Toggle favorite
  const toggleFavorite = (id: string) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  // Count by type
  const counts = {
    all: filteredFacilities.length,
    pharmacy: filteredFacilities.filter(f => f.type === 'pharmacy').length,
    hospital: filteredFacilities.filter(f => f.type === 'hospital').length,
    clinic: filteredFacilities.filter(f => f.type === 'clinic').length,
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar */}
      <div className="w-96 bg-white shadow-lg overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-green-500 p-2 rounded-lg">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Nearby Medical Facilities</h1>
              <p className="text-sm text-gray-600">Find pharmacies, hospitals & clinics near you</p>
            </div>
          </div>

          {/* Location Update Info */}
          <div className="flex items-center space-x-2 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-sm text-red-700">📍 Location updates every 5 seconds</p>
          </div>
        </div>

        {/* Search Radius */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2 mb-3">
            <MapPin className="w-5 h-5 text-gray-700" />
            <h2 className="text-lg font-semibold text-gray-900">Search Radius</h2>
          </div>
          <div className="space-y-4">
            <input
              type="range"
              min="1"
              max="10"
              value={searchRadius}
              onChange={(e) => setSearchRadius(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="text-center">
              <span className="text-3xl font-bold text-green-600">{searchRadius} km</span>
            </div>
          </div>
        </div>

        {/* Facility Type Filter */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Facility Type</h2>
          <div className="space-y-2">
            {[
              { value: 'all', label: 'All Facilities', count: counts.all },
              { value: 'pharmacy', label: 'Pharmacies', count: counts.pharmacy },
              { value: 'hospital', label: 'Hospitals', count: counts.hospital },
              { value: 'clinic', label: 'Clinics', count: counts.clinic },
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setFilterType(option.value as any)}
                className={`w-full px-4 py-3 rounded-lg font-medium transition-all ${
                  filterType === option.value
                    ? 'bg-orange-400 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span>{option.label}</span>
                  <span className="text-sm opacity-75">({option.count})</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Facilities List */}
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Nearby Facilities ({filteredFacilities.length})
          </h2>

          {loading ? (
            <div className="flex justify-center items-center py-8">
              <Loader className="w-6 h-6 text-green-600 animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          ) : filteredFacilities.length === 0 ? (
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <p className="text-gray-600 text-sm">No facilities found in this radius</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFacilities.map(facility => (
                <div
                  key={facility.id}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${getTypeColor(facility.type)}`}>
                        {facility.type.charAt(0).toUpperCase() + facility.type.slice(1)}
                      </span>
                      <h3 className="font-semibold text-gray-900">{facility.name}</h3>
                    </div>
                    <button
                      onClick={() => toggleFavorite(facility.id)}
                      className={`p-1 rounded-full transition-colors ${
                        favorites.includes(facility.id)
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-100 text-gray-400 hover:text-red-600'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>

                  {/* Distance */}
                  <div className="flex items-center space-x-1 text-green-600 font-semibold mb-2">
                    <Navigation className="w-4 h-4" />
                    <span>{facility.distance.toFixed(1)} km</span>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center space-x-1 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(facility.rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="text-sm text-gray-600 ml-1">{facility.rating.toFixed(1)}</span>
                  </div>

                  {/* Address */}
                  <div className="flex items-start space-x-2 text-sm text-gray-600 mb-2">
                    <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{facility.address}</span>
                  </div>

                  {/* Hours */}
                  <div className="flex items-center space-x-2 text-sm text-gray-600 mb-3">
                    <Clock className="w-4 h-4" />
                    <span>{facility.hours}</span>
                    <span className={`ml-auto px-2 py-0.5 rounded text-xs font-semibold ${
                      facility.isOpen
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {facility.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2">
                    <a
                      href={`tel:${facility.phone}`}
                      className="flex-1 flex items-center justify-center space-x-2 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span className="text-sm font-semibold">Call</span>
                    </a>
                    <a
                      href={`https://maps.google.com/?q=${facility.lat},${facility.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Navigation className="w-4 h-4" />
                      <span className="text-sm font-semibold">Navigate</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Map */}
      <div className="flex-1">
        {userLocation && (
          <MapContainer
            center={mapCenter}
            zoom={14}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />

            {/* User Location */}
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
              <Popup>Your Location</Popup>
            </Marker>

            {/* Search Radius Circle */}
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={searchRadius * 1000}
              pathOptions={{ color: 'blue', fillOpacity: 0.1 }}
            />

            {/* Facilities */}
            {filteredFacilities.map(facility => (
              <Marker
                key={facility.id}
                position={[facility.lat, facility.lng]}
                icon={getMarkerIcon(facility.type)}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-bold">{facility.name}</h3>
                    <p className="text-sm text-gray-600">{facility.address}</p>
                    <p className="text-sm font-semibold text-green-600">{facility.distance.toFixed(1)} km</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
};

export default NearbyMedicalFacilities;
