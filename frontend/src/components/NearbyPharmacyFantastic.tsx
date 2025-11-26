import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Navigation,
  Phone,
  Star,
  Filter,
  Clock,
  AlertCircle,
  Loader,
  Heart,
  Navigation2,
  CheckCircle,
  MapPinOff,
  Pill,
  Stethoscope,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons for different medical facilities
const createCustomIcon = (color: string, size: number = 32) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [size, size + 9],
    iconAnchor: [size / 2, size + 9],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const userIcon = createCustomIcon('blue', 32);
const pharmacyIcon = createCustomIcon('green', 28);
const hospitalIcon = createCustomIcon('red', 28);
const clinicIcon = createCustomIcon('orange', 28);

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
  website?: string;
  beds?: number;
  doctors?: number;
}

interface UserLocation {
  latitude: number;
  longitude: number;
}

const NearbyPharmacyFantastic: React.FC = () => {
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [nearbyFacilities, setNearbyFacilities] = useState<MedicalFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'pharmacy' | 'hospital' | 'clinic'>('all');
  const [searchRadius, setSearchRadius] = useState(5);
  const [selectedFacility, setSelectedFacility] = useState<MedicalFacility | null>(null);
  const [expandedFacility, setExpandedFacility] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([28.6139, 77.2090]);
  const [sortBy, setSortBy] = useState<'distance' | 'rating'>('distance');
  const [showFilters, setShowFilters] = useState(false);

  // Fetch facilities from backend
  const fetchFacilities = async (latitude: number, longitude: number) => {
    try {
      console.log('📡 Fetching real facilities...');
      const response = await fetch(
        `http://localhost:5002/api/real-facilities/nearby?latitude=${latitude}&longitude=${longitude}&radius=${searchRadius}&type=all`
      );
      const data = await response.json();

      if (data.success && data.facilities) {
        console.log('✅ Facilities loaded:', data.facilities.length);
        setNearbyFacilities(data.facilities);
        setError(null);
      } else {
        setError('No facilities found in your area');
      }
    } catch (fetchError) {
      console.error('Error fetching facilities:', fetchError);
      setError('Failed to fetch nearby facilities');
    }
  };

  // Get user's location and setup real-time tracking
  useEffect(() => {
    if (navigator.geolocation) {
      console.log('📍 Requesting location with real-time tracking...');
      
      // Watch position for real-time updates
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          console.log(`📍 Location updated: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          
          setUserLocation({ latitude, longitude });
          setMapCenter([latitude, longitude]);
          
          // Fetch facilities for current location
          await fetchFacilities(latitude, longitude);
          setLoading(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setError('Please enable location permission to find nearby clinics and hospitals');
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );

      // Cleanup watch on unmount
      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    }
  }, [searchRadius]);

  // Filter facilities based on type and sort
  const filteredFacilities = nearbyFacilities
    .filter(f => filterType === 'all' || f.type === filterType)
    .sort((a, b) => sortBy === 'distance' ? a.distance - b.distance : b.rating - a.rating);

  // Get icon based on facility type
  const getIcon = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return <Pill className="w-5 h-5" />;
      case 'hospital':
        return <Zap className="w-5 h-5" />;
      case 'clinic':
        return <Stethoscope className="w-5 h-5" />;
      default:
        return <MapPin className="w-5 h-5" />;
    }
  };

  // Get color based on facility type
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return 'from-green-500 to-green-600';
      case 'hospital':
        return 'from-red-500 to-red-600';
      case 'clinic':
        return 'from-orange-500 to-orange-600';
      default:
        return 'from-blue-500 to-blue-600';
    }
  };

  // Get marker icon based on type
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

  // Toggle favorite
  const toggleFavorite = (id: string) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  // Call facility
  const callFacility = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  // Get directions
  const getDirections = (lat: number, lng: number, name: string) => {
    window.open(`https://www.google.com/maps/search/${name}/@${lat},${lng},15z`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-xl font-semibold text-gray-700">Finding nearby pharmacies...</p>
          <p className="text-gray-500 mt-2">Please allow location access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white shadow-lg border-b-4 border-blue-500">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-3 rounded-lg">
                <Pill className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">Nearby Pharmacies</h1>
                <p className="text-sm text-gray-500">Real-time medical facility finder</p>
              </div>
            </div>
            {userLocation && (
              <div className="text-right">
                <p className="text-sm font-semibold text-blue-600">📍 Live Location</p>
                <p className="text-xs text-gray-500">{userLocation.latitude.toFixed(4)}°, {userLocation.longitude.toFixed(4)}°</p>
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-gradient-to-br from-green-100 to-green-50 p-3 rounded-lg border border-green-200">
              <p className="text-xs text-gray-600">Pharmacies</p>
              <p className="text-2xl font-bold text-green-600">{filteredFacilities.filter(f => f.type === 'pharmacy').length}</p>
            </div>
            <div className="bg-gradient-to-br from-red-100 to-red-50 p-3 rounded-lg border border-red-200">
              <p className="text-xs text-gray-600">Hospitals</p>
              <p className="text-2xl font-bold text-red-600">{filteredFacilities.filter(f => f.type === 'hospital').length}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-100 to-orange-50 p-3 rounded-lg border border-orange-200">
              <p className="text-xs text-gray-600">Clinics</p>
              <p className="text-2xl font-bold text-orange-600">{filteredFacilities.filter(f => f.type === 'clinic').length}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-100 to-blue-50 p-3 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-600">Total</p>
              <p className="text-2xl font-bold text-blue-600">{filteredFacilities.length}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap gap-3 items-center">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Filter className="w-4 h-4" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {/* Radius Slider */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-700">Radius:</span>
              <input
                type="range"
                min="1"
                max="10"
                value={searchRadius}
                onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                className="w-24 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-sm font-bold text-blue-600 min-w-12">{searchRadius} km</span>
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'distance' | 'rating')}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="distance">Sort by Distance</option>
              <option value="rating">Sort by Rating</option>
            </select>
          </div>

          {/* Filter Buttons */}
          {showFilters && (
            <div className="mt-4 flex flex-wrap gap-2">
              {(['all', 'pharmacy', 'hospital', 'clinic'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-4 py-2 rounded-lg font-semibold transition ${
                    filterType === type
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800">{error}</p>
              <p className="text-sm text-red-700 mt-1">Make sure location permission is enabled</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border-2 border-blue-200">
              <MapContainer
                center={mapCenter}
                zoom={14}
                style={{ height: '500px', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; OpenStreetMap contributors'
                />

                {/* User Location */}
                {userLocation && (
                  <>
                    <Marker
                      position={[userLocation.latitude, userLocation.longitude]}
                      icon={userIcon}
                    >
                      <Popup>
                        <div className="text-center">
                          <p className="font-bold text-blue-600">📍 Your Location</p>
                          <p className="text-xs text-gray-600">{userLocation.latitude.toFixed(6)}°, {userLocation.longitude.toFixed(6)}°</p>
                        </div>
                      </Popup>
                    </Marker>
                    <Circle
                      center={[userLocation.latitude, userLocation.longitude]}
                      radius={searchRadius * 1000}
                      pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.1 }}
                    />
                  </>
                )}

                {/* Facilities */}
                {filteredFacilities.map(facility => (
                  <Marker
                    key={facility.id}
                    position={[facility.lat, facility.lng]}
                    icon={getMarkerIcon(facility.type)}
                    eventHandlers={{
                      click: () => setSelectedFacility(facility)
                    }}
                  >
                    <Popup>
                      <div className="w-48">
                        <p className="font-bold text-gray-800">{facility.name}</p>
                        <p className="text-sm text-gray-600">{facility.address}</p>
                        <div className="flex items-center gap-1 mt-2">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-semibold text-gray-700">{facility.rating}</span>
                          <span className="text-xs text-gray-500">({facility.reviews})</span>
                        </div>
                        <p className="text-sm font-semibold text-blue-600 mt-2">{facility.distance.toFixed(1)} km away</p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>

          {/* Facilities List */}
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {filteredFacilities.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-lg">
                <MapPinOff className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600 font-semibold">No facilities found</p>
                <p className="text-sm text-gray-500 mt-1">Try increasing the search radius</p>
              </div>
            ) : (
              filteredFacilities.map(facility => (
                <div
                  key={facility.id}
                  className={`bg-white rounded-xl shadow-lg overflow-hidden transition-all cursor-pointer border-2 ${
                    selectedFacility?.id === facility.id
                      ? 'border-blue-500 ring-2 ring-blue-300'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                  onClick={() => setSelectedFacility(facility)}
                >
                  {/* Card Header */}
                  <div className={`bg-gradient-to-r ${getTypeColor(facility.type)} p-4 text-white`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getIcon(facility.type)}
                        <div>
                          <p className="font-bold text-sm">{facility.name}</p>
                          <p className="text-xs opacity-90">{facility.type.toUpperCase()}</p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(facility.id);
                        }}
                        className="p-1 hover:bg-white hover:bg-opacity-20 rounded-lg transition"
                      >
                        <Heart
                          className={`w-5 h-5 ${
                            favorites.includes(facility.id)
                              ? 'fill-red-400 text-red-400'
                              : 'text-white'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4">
                    {/* Distance & Status */}
                    <div className="flex items-center justify-between mb-3 pb-3 border-b">
                      <div className="flex items-center gap-2">
                        <Navigation className="w-4 h-4 text-blue-600" />
                        <span className="font-bold text-blue-600">{facility.distance.toFixed(1)} km</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {facility.isOpen ? (
                          <>
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-xs font-semibold text-green-600">Open</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-4 h-4 text-red-600" />
                            <span className="text-xs font-semibold text-red-600">Closed</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center gap-1">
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
                      </div>
                      <span className="font-bold text-gray-800">{facility.rating}</span>
                      <span className="text-xs text-gray-500">({facility.reviews} reviews)</span>
                    </div>

                    {/* Hours */}
                    <div className="flex items-center gap-2 mb-3 text-sm">
                      <Clock className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-700">{facility.hours}</span>
                    </div>

                    {/* Expandable Details */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedFacility(expandedFacility === facility.id ? null : facility.id);
                      }}
                      className="w-full text-left text-sm font-semibold text-blue-600 hover:text-blue-700 mb-3 flex items-center justify-between"
                    >
                      More Details
                      {expandedFacility === facility.id ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {expandedFacility === facility.id && (
                      <div className="bg-gray-50 p-3 rounded-lg mb-3 space-y-2 text-sm">
                        <p className="text-gray-700"><strong>Address:</strong> {facility.address}</p>
                        <p className="text-gray-700"><strong>Services:</strong> {facility.services.join(', ')}</p>
                        {facility.beds && <p className="text-gray-700"><strong>Beds:</strong> {facility.beds}</p>}
                        {facility.doctors && <p className="text-gray-700"><strong>Doctors:</strong> {facility.doctors}</p>}
                        {facility.website && (
                          <p className="text-gray-700"><strong>Website:</strong> <a href={`https://${facility.website}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{facility.website}</a></p>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          callFacility(facility.phone);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold transition"
                      >
                        <Phone className="w-4 h-4" />
                        Call
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          getDirections(facility.lat, facility.lng, facility.name);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition"
                      >
                        <Navigation2 className="w-4 h-4" />
                        Navigate
                      </button>
                    </div>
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

export default NearbyPharmacyFantastic;
