import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Phone, Mail, Clock, Navigation, X } from 'lucide-react';
import type { Doctor } from '../services/api';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icon for doctor
const doctorMarkerIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface MapUpdaterProps {
  center: [number, number];
}

function MapUpdater({ center }: MapUpdaterProps) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

interface DoctorLocationMapProps {
  doctor: Doctor;
  onClose: () => void;
}

// Generate approximate coordinates based on city/area
const getCityCoordinates: Record<string, [number, number]> = {
  'New Delhi': [28.6139, 77.2090],
  'Gurgaon': [28.4595, 77.0266],
  'South Delhi': [28.5244, 77.1855],
  'Mumbai': [19.0760, 72.8777],
  'Pune': [18.5204, 73.8567],
  'Bangalore': [12.9716, 77.5946],
  'Hyderabad': [17.3850, 78.4867],
  'Chennai': [13.0827, 80.2707],
  'Kolkata': [22.5726, 88.3639],
  'Jaipur': [26.9124, 75.7873],
  'Chandigarh': [30.7333, 76.7794],
  'Ahmedabad': [23.0225, 72.5714],
  'Vadodara': [22.3072, 73.1812],
  'Surat': [21.1458, 72.8336],
  'Lucknow': [26.8467, 80.9462],
  'Kochi': [9.9312, 76.2673],
  'Mangalore': [12.8628, 74.8455],
  'Mysore': [12.2958, 76.6394],
};

export default function DoctorLocationMap({ doctor, onClose }: DoctorLocationMapProps) {
  const [mapCenter, setMapCenter] = useState<[number, number]>([28.6139, 77.2090]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    // Get doctor's city coordinates
    const cityKey = Object.keys(getCityCoordinates).find(city => 
      doctor.city.toLowerCase().includes(city.toLowerCase()) || 
      city.toLowerCase().includes(doctor.city.toLowerCase())
    );
    
    if (cityKey) {
      setMapCenter(getCityCoordinates[cityKey]);
    }

    // Get user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.log('Could not get user location:', error);
        }
      );
    }
  }, [doctor]);

  // Calculate distance between two coordinates (Haversine formula)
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

  const distance = userLocation 
    ? calculateDistance(userLocation[0], userLocation[1], mapCenter[0], mapCenter[1])
    : null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin className="h-6 w-6" />
            <div>
              <h2 className="text-2xl font-bold">{doctor.name}</h2>
              <p className="text-blue-100">{doctor.clinic}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto flex flex-col md:flex-row gap-6 p-6">
          {/* Map */}
          <div className="flex-1 min-h-[400px] rounded-xl overflow-hidden border-2 border-gray-200">
            <MapContainer center={mapCenter} zoom={15} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              
              {/* Doctor's location marker */}
              <Marker position={mapCenter} icon={doctorMarkerIcon}>
                <Popup>
                  <div className="text-sm">
                    <p className="font-bold">{doctor.name}</p>
                    <p className="text-gray-600">{doctor.clinic}</p>
                    <p className="text-gray-600">{doctor.address}</p>
                  </div>
                </Popup>
              </Marker>

              {/* User's location marker */}
              {userLocation && (
                <Marker position={userLocation}>
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold">Your Location</p>
                      <p className="text-gray-600">Distance: {distance?.toFixed(1)} km</p>
                    </div>
                  </Popup>
                </Marker>
              )}

              <MapUpdater center={mapCenter} />
            </MapContainer>
          </div>

          {/* Doctor Details */}
          <div className="md:w-80 space-y-6">
            {/* Location Info */}
            <div className="bg-blue-50 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-600" />
                Location Details
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-gray-600">Clinic Name</p>
                  <p className="font-semibold text-gray-900">{doctor.clinic}</p>
                </div>
                <div>
                  <p className="text-gray-600">Address</p>
                  <p className="font-semibold text-gray-900">{doctor.address}</p>
                </div>
                <div>
                  <p className="text-gray-600">City</p>
                  <p className="font-semibold text-gray-900">{doctor.city}, {doctor.state}</p>
                </div>
                <div>
                  <p className="text-gray-600">Area</p>
                  <p className="font-semibold text-gray-900">{doctor.area}</p>
                </div>
              </div>
            </div>

            {/* Distance Info */}
            {distance !== null && (
              <div className="bg-green-50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Navigation className="h-5 w-5 text-green-600" />
                  <h3 className="font-bold text-gray-900">Distance</h3>
                </div>
                <p className="text-2xl font-bold text-green-600">{distance.toFixed(1)} km</p>
                <p className="text-sm text-gray-600 mt-1">from your location</p>
              </div>
            )}

            {/* Contact Info */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-gray-900">Contact</h3>
              <div className="space-y-2">
                <a href={`tel:${doctor.phone}`} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg transition">
                  <Phone className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-600">Phone</p>
                    <p className="font-semibold text-blue-600">{doctor.phone}</p>
                  </div>
                </a>
                <a href={`mailto:${doctor.email}`} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg transition">
                  <Mail className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-600">Email</p>
                    <p className="font-semibold text-blue-600 text-sm break-all">{doctor.email}</p>
                  </div>
                </a>
              </div>
            </div>

            {/* Timing Info */}
            <div className="bg-purple-50 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-purple-600" />
                Availability
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-gray-600">Days</p>
                  <p className="font-semibold text-gray-900">{doctor.availableDays.join(', ')}</p>
                </div>
                <div>
                  <p className="text-gray-600">Timing</p>
                  <p className="font-semibold text-gray-900">{doctor.availableTime}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <a 
                href={`tel:${doctor.phone}`}
                className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold text-center"
              >
                Call Doctor
              </a>
              <button
                onClick={onClose}
                className="w-full px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
