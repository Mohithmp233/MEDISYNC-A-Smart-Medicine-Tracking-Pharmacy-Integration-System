import React, { useState, useEffect, useRef } from 'react';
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
  ChevronUp,
  Globe,
  RefreshCw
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

export interface FacilitySummary {
  totalPharmacies: number;
  activePharmacies: number;
  radiusKm: number;
  selectedBand?: {
    start: number;
    end: number;
    count: number;
  };
  filterType: 'all' | 'pharmacy' | 'hospital' | 'clinic';
  filteredCount: number;
  lastUpdatedAt?: string;
}

interface RealTimeGooglePlacesProps {
  onSummaryChange?: (summary: FacilitySummary) => void;
}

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
  isOpen: boolean;
  website?: string;
  businessStatus?: string;
}

interface UserLocation {
  latitude: number;
  longitude: number;
}

const RealTimeGooglePlaces: React.FC<RealTimeGooglePlacesProps> = ({ onSummaryChange }) => {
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
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const hasRealLocationRef = useRef(false);
  const lastUserLocationRef = useRef<UserLocation | null>(null);
  const [selectedBand, setSelectedBand] = useState<number | null>(null); // km band index (0 => 0-1km)

  // Haversine distance in KM
  const distanceKm = (a: {lat: number, lng: number}, b: {lat: number, lng: number}) => {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371; // km
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat/2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon/2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  const perKmCounts = React.useMemo(() => {
    if (!userLocation) return [] as number[];
    const items = nearbyFacilities.filter(f => f.type === 'pharmacy');
    const maxKms = Math.max(1, searchRadius);
    const arr = Array.from({ length: maxKms }, () => 0);
    for (const f of items) {
      const d = Number.isFinite(f.distance)
        ? Number(f.distance)
        : distanceKm({ lat: userLocation.latitude, lng: userLocation.longitude }, { lat: f.lat, lng: f.lng });
      if (d <= searchRadius) {
        const bucket = Math.min(maxKms - 1, Math.max(0, Math.floor(d)));
        arr[bucket] += 1;
      }
    }
    return arr;
  }, [nearbyFacilities, searchRadius, userLocation]);

  const computeDistance = (f: MedicalFacility) => {
    if (Number.isFinite(f.distance)) return Number(f.distance);
    if (!userLocation) return Infinity;
    return distanceKm({ lat: userLocation.latitude, lng: userLocation.longitude }, { lat: f.lat, lng: f.lng });
  };

  const filteredFacilities = React.useMemo(() => {
    let list = nearbyFacilities;

    if (filterType !== 'all') {
      list = list.filter(f => f.type === filterType);
    }

    if (selectedBand !== null) {
      const start = selectedBand;
      const end = selectedBand + 1;
      list = list.filter(f => {
        const d = computeDistance(f);
        return d >= start && d < end && d <= searchRadius;
      });
    }

    return list;
  }, [nearbyFacilities, filterType, selectedBand, searchRadius, userLocation]);

  useEffect(() => {
    if (filterType !== 'pharmacy' && selectedBand !== null) {
      setSelectedBand(null);
      if (userLocation) {
        setSelectedFacility(null);
        setMapCenter([userLocation.latitude, userLocation.longitude]);
      }
    }
  }, [filterType, selectedBand, userLocation]);

  const handleBandSelection = (bandIndex: number) => {
    const nextBand = selectedBand === bandIndex ? null : bandIndex;

    setFilterType('pharmacy');
    setSelectedBand(nextBand);

    if (nextBand !== null) {
      const start = nextBand;
      const end = nextBand + 1;
      const bandFacilities = nearbyFacilities.filter((facility) => {
        if (facility.type !== 'pharmacy') return false;
        const d = computeDistance(facility);
        return d >= start && d < end && d <= searchRadius;
      });

      if (bandFacilities.length > 0) {
        const first = bandFacilities[0];
        setSelectedFacility(first);
        setMapCenter([first.lat, first.lng]);
        fetchFacilities(first.lat, first.lng);
      }
    } else if (userLocation) {
      setSelectedFacility(null);
      setMapCenter([userLocation.latitude, userLocation.longitude]);
      fetchFacilities(userLocation.latitude, userLocation.longitude);
    }
  };

  // Fetch real-time facilities from Google Places API
  const fetchFacilities = async (latitude: number, longitude: number) => {
    try {
      setIsRefreshing(true);
      console.log('📡 Fetching REAL-TIME facilities from Google Places API...');
      
      const response = await fetch(
        `http://localhost:5002/api/google-places/nearby?latitude=${latitude}&longitude=${longitude}&radius=${searchRadius}&type=${filterType}`
      );
      const data = await response.json();

      if (data.success && data.facilities) {
        console.log(`✅ Found ${data.facilities.length} real-time facilities`);
        console.log(`📍 Source: ${data.source}`);
        
        let facilities = data.facilities;
        
        // Sort facilities
        if (sortBy === 'rating') {
          facilities.sort((a: MedicalFacility, b: MedicalFacility) => b.rating - a.rating);
        } else {
          facilities.sort((a: MedicalFacility, b: MedicalFacility) => a.distance - b.distance);
        }
        
        setNearbyFacilities(facilities);
        setError(null);
        setLastUpdate(new Date());
      } else {
        setError(data.error || 'Failed to fetch facilities');
        setNearbyFacilities([]);
      }
    } catch (err) {
      console.error('❌ Error fetching facilities:', err);
      setError('Failed to fetch nearby facilities. Please try again.');
      setNearbyFacilities([]);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  // Get user location
  useEffect(() => {
    const getLocation = () => {
      if (navigator.geolocation) {
        console.log('📍 Getting user location...');
        
        // Watch position for real-time updates
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            console.log(`✅ Location updated: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
            
            setUserLocation({ latitude, longitude });
            setMapCenter([latitude, longitude]);
            hasRealLocationRef.current = true;
            lastUserLocationRef.current = { latitude, longitude };
            setError(null);
            setLoading(false);
            
            // Fetch facilities for new location
            fetchFacilities(latitude, longitude);
          },
          (error) => {
            console.error('❌ Geolocation error:', error);

            // 1 = PERMISSION_DENIED, 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT
            if (error.code === 1) {
              if (hasRealLocationRef.current) {
                setError('Location permission denied for further updates. Using your last known location.');
              } else {
                setError('Location permission denied. Please allow location access in your browser settings and reload this page.');
              }
              setLoading(false);
              return;
            }

            if (error.code === 2 || error.code === 3) {
              if (hasRealLocationRef.current && lastUserLocationRef.current) {
                setError('GPS temporarily unavailable. Showing pharmacies around your last known location.');
                setLoading(false);
                return;
              }

              setError('GPS not available. Showing pharmacies near a fallback location (New Delhi).');
              const defaultLat = 28.6139;
              const defaultLng = 77.2090;
              const fallbackLocation: UserLocation = { latitude: defaultLat, longitude: defaultLng };
              setUserLocation(fallbackLocation);
              lastUserLocationRef.current = fallbackLocation;
              setMapCenter([defaultLat, defaultLng]);
              fetchFacilities(defaultLat, defaultLng);
              return;
            }

            setError('Unable to get your location. Please try again.');
            setLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 30000,
            maximumAge: 0
          }
        );
      } else {
        setError('Geolocation is not supported by your browser.');
        setLoading(false);
      }
    };

    getLocation();

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Refetch when filters change
  useEffect(() => {
    if (userLocation) {
      fetchFacilities(userLocation.latitude, userLocation.longitude);
    }
  }, [filterType, searchRadius, sortBy]);

  // Notify parent about summary changes
  useEffect(() => {
    if (!onSummaryChange) return;

    const allPharmacies = nearbyFacilities.filter(f => f.type === 'pharmacy');
    let activePharmacies = allPharmacies.length;

    if (selectedBand !== null) {
      const start = selectedBand;
      const end = selectedBand + 1;
      activePharmacies = allPharmacies.filter(f => {
        const d = computeDistance(f);
        return d >= start && d < end && d <= searchRadius;
      }).length;
    } else if (filterType === 'pharmacy') {
      activePharmacies = filteredFacilities.filter(f => f.type === 'pharmacy').length;
    }

    onSummaryChange({
      totalPharmacies: allPharmacies.length,
      activePharmacies,
      radiusKm: searchRadius,
      selectedBand:
        selectedBand !== null
          ? {
              start: selectedBand,
              end: selectedBand + 1,
              count: allPharmacies.filter(f => {
                const d = computeDistance(f);
                return d >= selectedBand && d < selectedBand + 1 && d <= searchRadius;
              }).length,
            }
          : undefined,
      filterType,
      filteredCount: filteredFacilities.length,
      lastUpdatedAt: (lastUpdate || new Date()).toISOString(),
    });
  }, [
    onSummaryChange,
    nearbyFacilities,
    filterType,
    searchRadius,
    selectedBand,
    filteredFacilities,
    lastUpdate,
  ]);

  // Manual refresh
  const handleRefresh = () => {
    if (userLocation) {
      fetchFacilities(userLocation.latitude, userLocation.longitude);
    }
  };

  // Get icon based on facility type
  const getIcon = (type: string) => {
    switch (type) {
      case 'pharmacy':
        return <Pill className="w-4 h-4" />;
      case 'hospital':
        return <Stethoscope className="w-4 h-4" />;
      case 'clinic':
        return <Zap className="w-4 h-4" />;
      default:
        return <MapPin className="w-4 h-4" />;
    }
  };

  // Get marker icon based on facility type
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
  const toggleFavorite = (facilityId: string) => {
    setFavorites(prev =>
      prev.includes(facilityId)
        ? prev.filter(id => id !== facilityId)
        : [...prev, facilityId]
    );
  };

  // Get facility count by type
  const getTypeCount = (type: string) => {
    if (type === 'all') return nearbyFacilities.length;
    return nearbyFacilities.filter(f => f.type === type).length;
  };

  if (loading && !userLocation) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-lg font-semibold text-gray-700">Getting your location...</p>
          <p className="text-sm text-gray-500 mt-2">Fetching real-time medical facilities</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin className="w-6 h-6" />
            <div>
              <h1 className="text-2xl font-bold">Real-Time Medical Facilities</h1>
              <p className="text-sm text-indigo-100">Powered by Google Places API</p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="bg-white text-indigo-600 p-2 rounded-full hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <div className="w-96 bg-white shadow-lg flex flex-col overflow-hidden">
          {/* Location Info */}
          {userLocation && (
            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-500 mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-700">Your Location</p>
                  <p className="text-xs text-gray-600 font-mono">
                    {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
                  </p>
                  {lastUpdate && (
                    <p className="text-xs text-gray-500 mt-1">
                      Updated: {lastUpdate.toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="p-4 border-b">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="w-full flex items-center justify-between bg-indigo-50 hover:bg-indigo-100 p-3 rounded-lg transition"
            >
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-gray-700">Filters</span>
              </div>
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showFilters && (
              <div className="mt-4 space-y-4">
                {/* Type Filter */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Facility Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'all', label: 'All', icon: MapPin },
                      { value: 'pharmacy', label: 'Pharmacies', icon: Pill },
                      { value: 'hospital', label: 'Hospitals', icon: Stethoscope },
                      { value: 'clinic', label: 'Clinics', icon: Zap }
                    ].map(type => (
                      <button
                        key={type.value}
                        onClick={() => setFilterType(type.value as any)}
                        className={`p-2 rounded-lg text-sm font-medium transition flex items-center justify-center gap-1 ${
                          filterType === type.value
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {React.createElement(type.icon, { className: 'w-4 h-4' })}
                        <span className="hidden sm:inline">{type.label}</span>
                        <span className="text-xs">({getTypeCount(type.value)})</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Radius */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Search Radius: {searchRadius} km
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={searchRadius}
                    onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="text-sm font-semibold text-gray-700 mb-2">Pharmacies per kilometer</div>
                  <p className="text-xs text-gray-500 mb-2">Total within {searchRadius} km: <span className="font-semibold text-indigo-700">{perKmCounts.reduce((a,b)=>a+b,0)}</span></p>
                  <div className="grid grid-cols-2 gap-2">
                    {perKmCounts.map((c, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => handleBandSelection(i)}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm border transition ${selectedBand === i ? 'border-indigo-600 bg-indigo-50 text-indigo-800' : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-300'}`}
                        aria-pressed={selectedBand === i}
                      >
                        <span>{i}-{i+1} km</span>
                        <span className={`font-semibold ${selectedBand === i ? 'text-indigo-700' : 'text-indigo-700'}`}>{c}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBand(null);
                        if (userLocation) {
                          setSelectedFacility(null);
                          setMapCenter([userLocation.latitude, userLocation.longitude]);
                        }
                      }}
                      className="col-span-2 rounded-lg px-3 py-2 text-sm border border-gray-300 bg-gray-50 text-gray-700 hover:bg-gray-100"
                    >
                      Reset filter
                    </button>
                  </div>
                </div>

                {/* Sort By */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Sort By</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSortBy('distance')}
                      className={`flex-1 p-2 rounded-lg text-sm font-medium transition ${
                        sortBy === 'distance'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <Navigation className="w-4 h-4 mx-auto" />
                      Distance
                    </button>
                    <button
                      onClick={() => setSortBy('rating')}
                      className={`flex-1 p-2 rounded-lg text-sm font-medium transition ${
                        sortBy === 'rating'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <Star className="w-4 h-4 mx-auto" />
                      Rating
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border-b border-red-200">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Facilities List */}
          <div className="flex-1 overflow-y-auto">
            {nearbyFacilities.length === 0 ? (
              <div className="p-8 text-center">
                <MapPinOff className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No facilities found</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your search radius</p>
              </div>
            ) : (
              <div className="space-y-2 p-4">
                {nearbyFacilities.map(facility => (
                  <div
                    key={facility.id}
                    onClick={() => setSelectedFacility(facility)}
                    className={`p-3 rounded-lg cursor-pointer transition border-2 ${
                      selectedFacility?.id === facility.id
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-gray-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {getIcon(facility.type)}
                          <h3 className="font-semibold text-gray-800 truncate">{facility.name}</h3>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 truncate">{facility.address}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            <span className="text-xs font-semibold text-gray-700">
                              {facility.rating.toFixed(1)}
                            </span>
                            <span className="text-xs text-gray-500">({facility.reviews})</span>
                          </div>
                          <span className="text-xs text-gray-600">
                            {computeDistance(facility).toFixed(1)} km
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(facility.id);
                        }}
                        className="flex-shrink-0"
                      >
                        <Heart
                          className={`w-5 h-5 ${
                            favorites.includes(facility.id)
                              ? 'fill-red-500 text-red-500'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Expanded Details */}
                    {expandedFacility === facility.id && (
                      <div className="mt-3 pt-3 border-t space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="w-4 h-4 text-indigo-600" />
                          <a href={`tel:${facility.phone}`} className="text-indigo-600 hover:underline">
                            {facility.phone}
                          </a>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-4 h-4 text-indigo-600" />
                          <span className="text-gray-700">{facility.hours}</span>
                        </div>
                        {facility.isOpen ? (
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-green-600 font-semibold">Open Now</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm">
                            <AlertCircle className="w-4 h-4 text-red-600" />
                            <span className="text-red-600 font-semibold">Closed</span>
                          </div>
                        )}
                        {facility.website && (
                          <div className="flex items-center gap-2 text-sm">
                            <Globe className="w-4 h-4 text-indigo-600" />
                            <a href={facility.website} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline truncate">
                              Visit Website
                            </a>
                          </div>
                        )}
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`tel:${facility.phone}`);
                            }}
                            className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-2"
                          >
                            <Phone className="w-4 h-4" />
                            Call
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(
                                `https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}`,
                                '_blank'
                              );
                            }}
                            className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                          >
                            <Navigation2 className="w-4 h-4" />
                            Directions
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedFacility(expandedFacility === facility.id ? null : facility.id);
                      }}
                      className="w-full mt-2 text-indigo-600 text-sm font-medium hover:text-indigo-700 transition"
                    >
                      {expandedFacility === facility.id ? 'Show Less' : 'Show More'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 bg-gray-50 border-t text-xs text-gray-600 text-center">
            <p>Found {filteredFacilities.length} facilities</p>
            <p className="mt-1">Real-time data from Google Places API</p>
          </div>
        </div>

        {/* Map */}
        {userLocation && (
          <div className="flex-1">
            <MapContainer
              key={`${mapCenter[0]}-${mapCenter[1]}`}
              center={mapCenter as [number, number]}
              zoom={14}
              className="w-full h-full"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />

              {/* User Location */}
              <Marker position={mapCenter} icon={userIcon}>
                <Popup>
                  <div className="text-center">
                    <p className="font-semibold">Your Location</p>
                    <p className="text-xs text-gray-600">
                      {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
                    </p>
                  </div>
                </Popup>
              </Marker>

              {/* Search Radius Circle */}
              <Circle center={mapCenter} radius={searchRadius * 1000} color="blue" fill={false} />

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
                      <h3 className="font-semibold text-gray-800">{facility.name}</h3>
                      <p className="text-xs text-gray-600 mt-1">{facility.address}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        <span className="text-xs font-semibold">{facility.rating.toFixed(1)}</span>
                        <span className="text-xs text-gray-500">({facility.reviews})</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{facility.distance.toFixed(1)} km away</p>
                      <button
                        onClick={() => window.open(`tel:${facility.phone}`)}
                        className="w-full mt-2 bg-indigo-600 text-white py-1 rounded text-xs font-medium hover:bg-indigo-700"
                      >
                        Call Now
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default RealTimeGooglePlaces;
