import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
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
  Info
} from 'lucide-react';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Pharmacy {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distance: string;
  rating: number;
  phone: string;
  medicines: string[];
  isOpen: boolean;
  hours: string;
  services: string[];
}

interface PharmacyMapProps {
  onPharmacySelect?: (pharmacy: Pharmacy) => void;
}

// Component to handle map center updates
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

export default function PharmacyMap({ onPharmacySelect }: PharmacyMapProps) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    rating: 0,
    maxDistance: 10,
    openNow: false,
    hasDelivery: false
  });

  // Sample pharmacy data with coordinates
  const pharmacies: Pharmacy[] = [
    {
      id: 1,
      name: 'MediCare Pharmacy',
      address: '123 Main Street, City Center',
      lat: 28.6139,
      lng: 77.2090,
      distance: '0.5 km',
      rating: 4.5,
      phone: '+91 98765 43210',
      medicines: ['Paracetamol', 'Crocin', 'Amoxicillin', 'Vitamin D3'],
      isOpen: true,
      hours: '8:00 AM - 10:00 PM',
      services: ['Home Delivery', '24/7 Emergency', 'Prescription Filling']
    },
    {
      id: 2,
      name: 'HealthPlus Medical Store',
      address: '456 Oak Avenue, Downtown',
      lat: 28.6140,
      lng: 77.2095,
      distance: '1.2 km',
      rating: 4.2,
      phone: '+91 87654 32109',
      medicines: ['Cetirizine', 'Dolo 650', 'Azithromycin', 'Omeprazole'],
      isOpen: true,
      hours: '7:00 AM - 11:00 PM',
      services: ['Home Delivery', 'Medicine Consultation']
    },
    {
      id: 3,
      name: 'Apollo Pharmacy',
      address: '789 Pine Road, Suburb Area',
      lat: 28.6145,
      lng: 77.2100,
      distance: '2.1 km',
      rating: 4.8,
      phone: '+91 76543 21098',
      medicines: ['Paracetamol', 'Vitamin D3', 'Omeprazole', 'Metformin'],
      isOpen: false,
      hours: '9:00 AM - 9:00 PM',
      services: ['Home Delivery', 'Health Checkup', 'Vaccination']
    },
    {
      id: 4,
      name: 'City Medical Center',
      address: '321 Park Street, Central District',
      lat: 28.6135,
      lng: 77.2085,
      distance: '0.8 km',
      rating: 4.0,
      phone: '+91 65432 10987',
      medicines: ['Ibuprofen', 'Aspirin', 'Antacids', 'Cough Syrup'],
      isOpen: true,
      hours: '8:30 AM - 10:30 PM',
      services: ['Home Delivery', 'Medicine Consultation']
    },
    {
      id: 5,
      name: 'Wellness Pharmacy',
      address: '654 Health Boulevard, Medical District',
      lat: 28.6150,
      lng: 77.2105,
      distance: '2.5 km',
      rating: 4.6,
      phone: '+91 54321 09876',
      medicines: ['Multivitamins', 'Omega-3', 'Probiotics', 'Herbal Supplements'],
      isOpen: true,
      hours: '7:30 AM - 11:30 PM',
      services: ['Home Delivery', 'Nutrition Consultation', 'Health Supplements']
    }
  ];

  useEffect(() => {
    // Get user location with timeout
    if (navigator.geolocation) {
      const timeoutId = setTimeout(() => {
        console.log('Location request timed out');
      }, 5000);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId);
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          console.log(`✅ Location Found: ${latitude}, ${longitude}`);
          setLocationError(null);
          setLoadingLocation(false);
        },
        (error) => {
          clearTimeout(timeoutId);
          console.log('Location error:', error.message);
          setLocationError(error.message);
          setLoadingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    } else {
      // Geolocation not supported, show error instead of default map
      setLocationError('Geolocation is not supported by this browser.');
      setLoadingLocation(false);
    }
  }, []);

  const handlePharmacySelect = (pharmacy: Pharmacy) => {
    setSelectedPharmacy(pharmacy);
    if (onPharmacySelect) {
      onPharmacySelect(pharmacy);
    }
  };

  const filteredPharmacies = pharmacies.filter(pharmacy => {
    if (filters.rating > 0 && pharmacy.rating < filters.rating) return false;
    if (filters.openNow && !pharmacy.isOpen) return false;
    if (filters.hasDelivery && !pharmacy.services.includes('Home Delivery')) return false;
    if (searchQuery && !pharmacy.name.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !pharmacy.address.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const getDistanceFromUser = (pharmacy: Pharmacy) => {
    if (!userLocation) return pharmacy.distance;
    
    const R = 6371; // Earth's radius in km
    const dLat = (pharmacy.lat - userLocation[0]) * Math.PI / 180;
    const dLng = (pharmacy.lng - userLocation[1]) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(userLocation[0] * Math.PI / 180) * Math.cos(pharmacy.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return distance < 1 ? `${(distance * 1000).toFixed(0)} m` : `${distance.toFixed(1)} km`;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search and Filter Bar */}
      <div className="bg-white p-4 border-b border-gray-200">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search pharmacies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Filter className="w-5 h-5" />
            <span>Filters</span>
          </button>
          
          <button
            onClick={() => {
              if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    const { latitude, longitude, accuracy } = position.coords;
                    setUserLocation([latitude, longitude]);
                    alert(`✅ Location Found!\n\n📍 Your Location:\nLatitude: ${latitude.toFixed(4)}\nLongitude: ${longitude.toFixed(4)}\nAccuracy: ${accuracy.toFixed(0)}m\n\nNearby medical stores marked on map!`);
                  },
                  (error) => {
                    console.log('Error getting location:', error);
                    alert(`⚠️ Location Error: ${error.message}\n\nUsing default location: New Delhi`);
                  }
                );
              } else {
                alert('⚠️ Geolocation not supported.\nUsing default location: New Delhi');
              }
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            <Navigation className="w-5 h-5" />
            <span>My Location</span>
          </button>
        </div>

        {/* Filters */}
        {filterOpen && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Rating</label>
                <select
                  value={filters.rating}
                  onChange={(e) => setFilters({...filters, rating: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={0}>Any Rating</option>
                  <option value={3}>3+ Stars</option>
                  <option value={4}>4+ Stars</option>
                  <option value={4.5}>4.5+ Stars</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Distance</label>
                <select
                  value={filters.maxDistance}
                  onChange={(e) => setFilters({...filters, maxDistance: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={5}>5 km</option>
                  <option value={10}>10 km</option>
                  <option value={20}>20 km</option>
                  <option value={50}>50 km</option>
                </select>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="openNow"
                  checked={filters.openNow}
                  onChange={(e) => setFilters({...filters, openNow: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="openNow" className="text-sm font-medium text-gray-700">Open Now</label>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="hasDelivery"
                  checked={filters.hasDelivery}
                  onChange={(e) => setFilters({...filters, hasDelivery: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="hasDelivery" className="text-sm font-medium text-gray-700">Has Delivery</label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Container */}
      <div className="flex-1 relative">
        {!userLocation && loadingLocation && (
          <div className="flex items-center justify-center h-full text-gray-600 text-sm">
            Getting your location...
          </div>
        )}

        {!userLocation && !loadingLocation && locationError && (
          <div className="flex items-center justify-center h-full text-red-600 text-sm text-center px-4">
            {locationError}
          </div>
        )}

        {userLocation && (
          <MapContainer
            center={userLocation}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            {/* User Location Marker */}
            <Marker position={userLocation}>
              <Popup>
                <div className="text-center">
                  <div className="font-semibold text-blue-600">Your Location</div>
                  <div className="text-sm text-gray-600">Lat: {userLocation[0].toFixed(4)}</div>
                  <div className="text-sm text-gray-600">Lng: {userLocation[1].toFixed(4)}</div>
                </div>
              </Popup>
            </Marker>

            {/* Pharmacy Markers */}
            {filteredPharmacies.map((pharmacy) => (
              <Marker
                key={pharmacy.id}
                position={[pharmacy.lat, pharmacy.lng]}
                eventHandlers={{
                  click: () => handlePharmacySelect(pharmacy)
                }}
              >
                <Popup>
                  <div className="p-2 max-w-xs">
                    <h3 className="font-semibold text-gray-800 text-lg mb-2">{pharmacy.name}</h3>
                    <p className="text-gray-600 text-sm mb-2">{pharmacy.address}</p>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <Star className="w-4 h-4 text-yellow-500 mr-1" />
                        <span className="text-sm font-medium">{pharmacy.rating}</span>
                      </div>
                      <span className="text-sm text-gray-500">{getDistanceFromUser(pharmacy)}</span>
                    </div>
                    <div className="mb-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        pharmacy.isOpen ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {pharmacy.isOpen ? '● Open' : '● Closed'}
                      </span>
                    </div>
                    <button
                      onClick={() => handlePharmacySelect(pharmacy)}
                      className="w-full bg-blue-600 text-white py-2 px-3 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
            
            <MapUpdater center={userLocation} />
          </MapContainer>
        )}
      </div>

      {/* Pharmacy Details Sidebar */}
      {selectedPharmacy && (
        <div className="absolute top-4 right-4 w-80 bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-y-auto">
          <div className="p-4">
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">{selectedPharmacy.name}</h2>
              <button
                onClick={() => setSelectedPharmacy(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-600 text-sm">{selectedPharmacy.address}</p>
                  <p className="text-gray-500 text-xs">{getDistanceFromUser(selectedPharmacy)} away</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Star className="w-5 h-5 text-yellow-500" />
                <span className="text-gray-700 font-medium">{selectedPharmacy.rating} / 5</span>
              </div>

              <div className="flex items-center space-x-3">
                <Clock className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600 text-sm">{selectedPharmacy.hours}</span>
              </div>

              <div className="flex items-center space-x-3">
                <Phone className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600 text-sm">{selectedPharmacy.phone}</span>
              </div>

              <div className="flex items-center space-x-3">
                <Info className="w-5 h-5 text-gray-400" />
                <span className={`text-sm font-medium ${
                  selectedPharmacy.isOpen ? 'text-green-600' : 'text-red-600'
                }`}>
                  {selectedPharmacy.isOpen ? 'Currently Open' : 'Currently Closed'}
                </span>
              </div>

              <div>
                <h4 className="font-medium text-gray-700 mb-2">Available Medicines:</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedPharmacy.medicines.map((medicine, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                    >
                      {medicine}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-700 mb-2">Services:</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedPharmacy.services.map((service, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full"
                    >
                      {service}
                    </span>
                  ))}
                </div>
              </div>

              <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                Get Directions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
