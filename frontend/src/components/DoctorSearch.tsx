import { useState, useEffect } from 'react';
import { Search, MapPin, Star, Mail, Clock, Users, Loader, Navigation } from 'lucide-react';
import { doctorsAPI, type Doctor } from '../services/api';
import DoctorLocationMap from './DoctorLocationMap';

export default function DoctorSearch() {
  const [searchType, setSearchType] = useState<'specialization' | 'location' | 'global'>('specialization');
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [showLocationMap, setShowLocationMap] = useState(false);
  const [doctorForMap, setDoctorForMap] = useState<Doctor | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const states = doctorsAPI.getAllStates();

  // Track user location on component mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          console.log(`📍 Your Exact Location: ${latitude.toFixed(6)}°N, ${longitude.toFixed(6)}°E`);
        },
        (error) => {
          console.warn('⚠️ Location permission denied:', error);
        }
      );
    }
  }, []);

  // Load cities when state changes
  useEffect(() => {
    if (selectedState) {
      setLoading(true);
      doctorsAPI.getCitiesByState(selectedState).then(data => {
        setCities(Array.isArray(data) ? data : []);
        setSelectedCity('');
        setLoading(false);
      });
    }
  }, [selectedState]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      let doctors: Doctor[] = [];

      console.log(`🔍 Fetching REAL doctors with exact locations...`);
      if (userLocation) {
        console.log(`📍 Your Location: ${userLocation.lat.toFixed(6)}°, ${userLocation.lng.toFixed(6)}°`);
      }

      // Fetch real doctors from database (ALL STATES & CITIES)
      try {
        const backendUrl = 'http://localhost:5002';
        let fetchUrl = `${backendUrl}/api/real-doctors/all`;
        
        // For location search, use the by-state endpoint
        if (searchType === 'location' && selectedState) {
          fetchUrl = `${backendUrl}/api/real-doctors/by-state/${encodeURIComponent(selectedState)}`;
          if (selectedCity) {
            fetchUrl += `?city=${encodeURIComponent(selectedCity)}`;
          }
        }
        
        console.log(`🔗 Fetching from: ${fetchUrl}`);
        const response = await fetch(fetchUrl);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        console.log('📡 API Response:', data);

        let allDoctors = data.doctors || [];
        if (allDoctors.length === 0) {
          console.warn('⚠️ No doctors found in response');
        } else {
          console.log(`✅ Loaded ${allDoctors.length} REAL doctors`);

          // Filter by search type (only for non-location searches since location is already filtered by backend)
          if (searchType === 'specialization' && searchQuery) {
            allDoctors = allDoctors.filter((d: any) =>
              d.specialization.toLowerCase().includes(searchQuery.toLowerCase())
            );
          } else if (searchType === 'global' && searchQuery) {
            allDoctors = allDoctors.filter((d: any) =>
              d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              d.clinic.toLowerCase().includes(searchQuery.toLowerCase()) ||
              d.specialization.toLowerCase().includes(searchQuery.toLowerCase())
            );
          }

          doctors = allDoctors;
          console.log(`✅ Found ${doctors.length} REAL doctors with exact locations`);
        }
      } catch (error) {
        console.error('❌ Error fetching real doctors:', error);
      }

      // Calculate distances and add exact location tracking if user location is available
      if (userLocation && doctors.length > 0) {
        doctors = doctors.map(doctor => ({
          ...doctor,
          distance: calculateDistance(
            userLocation.lat,
            userLocation.lng,
            (doctor as any).latitude || 0,
            (doctor as any).longitude || 0
          ),
        }));

        // Sort by distance
        doctors.sort((a, b) => ((a as any).distance || 0) - ((b as any).distance || 0));

        console.log(`📍 Tracking ${doctors.length} doctors with real locations`);
        doctors.forEach((d: any, i: number) => {
          console.log(`  ${i + 1}. ${d.name} - ${d.distance?.toFixed(1)}km away (Lat: ${d.latitude?.toFixed(6)}°, Lng: ${d.longitude?.toFixed(6)}°)`);
        });
      }

      console.log('Final results count:', doctors.length);
      setResults(doctors);
      console.log(`📊 Final Results: ${doctors.length} doctors set to state`);
      setLoading(false);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
      setLoading(false);
    }
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm shadow-sm border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-500 p-2 rounded-xl">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Doctor Finder
                </h1>
                <p className="text-sm text-gray-600">Find real specialists across India</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Location Tracking Card */}
      {userLocation && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl shadow-md p-6 border-2 border-green-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-green-500 p-3 rounded-full">
                  <MapPin className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">📍 Your Exact Location</h3>
                  <p className="text-sm text-gray-600">Real-time GPS tracking enabled</p>
                  <p className="text-sm font-mono text-green-700 mt-1">
                    Latitude: {userLocation.lat.toFixed(6)}° | Longitude: {userLocation.lng.toFixed(6)}°
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="inline-block bg-green-500 text-white px-4 py-2 rounded-full text-sm font-semibold">
                  ✓ Live Tracking
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!selectedDoctor ? (
          <>
            {/* Search Section */}
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Search for Doctors</h2>

              {/* Search Type Tabs */}
              <div className="flex gap-4 mb-6 flex-wrap">
                <button
                  onClick={() => setSearchType('specialization')}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    searchType === 'specialization'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  By Specialization
                </button>
                <button
                  onClick={() => setSearchType('location')}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    searchType === 'location'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  By Location
                </button>
                <button
                  onClick={() => setSearchType('global')}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    searchType === 'global'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Global Search
                </button>
              </div>

              {/* Search Inputs */}
              <div className="space-y-4">
                {searchType === 'specialization' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Search by Specialization (e.g., Cardiologist, Pediatrician)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter specialization..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={loading}
                      />
                      <button
                        onClick={handleSearch}
                        disabled={loading || !searchQuery}
                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                      >
                        {loading ? <Loader className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        {loading ? 'Searching...' : 'Search'}
                      </button>
                    </div>
                  </div>
                )}

                {searchType === 'location' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select State
                      </label>
                      <select
                        value={selectedState}
                        onChange={(e) => {
                          setSelectedState(e.target.value);
                          setSelectedCity('');
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Choose a state...</option>
                        {states.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedState && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select City (Optional)
                        </label>
                        <select
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">All cities in {selectedState}</option>
                          {cities.map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button
                      onClick={handleSearch}
                      disabled={loading || !selectedState}
                      className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {loading ? <Loader className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      {loading ? 'Searching...' : 'Search Doctors'}
                    </button>
                  </div>
                )}

                {searchType === 'global' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Search Globally
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Search by name, specialization, clinic..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <button
                        onClick={handleSearch}
                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2"
                      >
                        <Search className="h-4 w-4" />
                        Search
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Results */}
            {results.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Found {results.length} Real Doctor{results.length !== 1 ? 's' : ''}
                </h3>
                <div className="grid md:grid-cols-2 gap-6">
                  {results.map((doctor) => (
                    <div
                      key={doctor._id}
                      onClick={() => {
                        setSelectedDoctor(doctor);
                        setDoctorForMap(doctor);
                      }}
                      className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow p-6 cursor-pointer border border-gray-200 hover:border-blue-400"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="text-lg font-bold text-gray-900">{doctor.name}</h4>
                          <p className="text-sm text-blue-600 font-medium">{doctor.specialization}</p>
                          <p className="text-xs text-gray-500 mt-1">{doctor.qualification}</p>
                        </div>
                        <div className="flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded">
                          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-semibold text-gray-900">{doctor.rating}</span>
                        </div>
                      </div>

                      <div className="space-y-2 mb-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span>{doctor.clinic}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span>{doctor.address}</span>
                        </div>
                        {(doctor as any).distance && (
                          <div className="flex items-center gap-2 text-blue-600 font-semibold">
                            <Navigation className="h-4 w-4" />
                            <span>{((doctor as any).distance).toFixed(1)} km away</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span>{doctor.availableTime}</span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <a
                          href={`mailto:${doctor.email}`}
                          className="inline-flex w-full justify-center bg-blue-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-600 transition gap-2"
                        >
                          <Mail className="h-4 w-4" />
                          Email
                        </a>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedDoctor(doctor)}
                          className="flex-1 bg-indigo-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-indigo-600 transition"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => {
                            setSelectedDoctor(doctor);
                            setShowLocationMap(true);
                          }}
                          className="flex-1 bg-purple-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-purple-600 transition"
                        >
                          View on Map
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results.length === 0 && (searchQuery || selectedState) && !loading && (
              <div className="text-center py-12">
                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No doctors found. Try different search criteria.</p>
                <p className="text-sm text-gray-500 mt-2">
                  {searchType === 'location' && selectedState && `No doctors found in ${selectedState}`}
                  {searchType === 'specialization' && searchQuery && `No ${searchQuery} doctors found`}
                  {searchType === 'global' && searchQuery && `No results for "${searchQuery}"`}
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Doctor Detail View */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <button
                onClick={() => setSelectedDoctor(null)}
                className="mb-6 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
              >
                ← Back to Results
              </button>

              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">{selectedDoctor.name}</h2>
                  <p className="text-xl text-blue-600 font-medium mb-4">{selectedDoctor.specialization}</p>

                  <div className="space-y-3 mb-6">
                    <div>
                      <p className="text-sm text-gray-600">Qualification</p>
                      <p className="text-lg font-semibold text-gray-900">{selectedDoctor.qualification}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Experience</p>
                      <p className="text-lg font-semibold text-gray-900">{selectedDoctor.experience} years</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Consultation Fee</p>
                      <p className="text-lg font-semibold text-gray-900">₹{selectedDoctor.consultationFee}</p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <a
                      href={`mailto:${selectedDoctor.email}`}
                      className="inline-flex w-full justify-center bg-blue-500 text-white px-4 py-3 rounded-lg font-medium hover:bg-blue-600 transition gap-2"
                    >
                      <Mail className="h-5 w-5" />
                      Email
                    </a>
                  </div>
                </div>

                <div>
                  {showLocationMap && doctorForMap ? (
                    <DoctorLocationMap doctor={doctorForMap} onClose={() => setShowLocationMap(false)} />
                  ) : (
                    <div className="bg-gray-100 rounded-xl p-8 text-center">
                      <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Click "View on Map" to see location</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-8 border-t border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4">🏥 Hospital/Clinic Details</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Clinic/Hospital Name</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.clinic}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Address</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.address}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">📍 Exact Location</p>
                      <p className="text-gray-900 font-semibold font-mono">
                        Lat: {(selectedDoctor as any).latitude?.toFixed(6) || 'N/A'}°
                      </p>
                      <p className="text-gray-900 font-semibold font-mono">
                        Lng: {(selectedDoctor as any).longitude?.toFixed(6) || 'N/A'}°
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">📞 Phone Number</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">📧 Email</p>
                      <a href={`mailto:${selectedDoctor.email}`} className="text-blue-600 font-semibold hover:underline">
                        {selectedDoctor.email}
                      </a>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">⏰ Doctor Timing</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.availableTime}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-md font-bold text-gray-900 mb-3">📅 Availability</h4>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-gray-600">Available Days</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.availableDays.join(', ')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Consultation Fee</p>
                      <p className="text-gray-900 font-semibold">₹{selectedDoctor.consultationFee}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Languages Spoken</p>
                      <p className="text-gray-900 font-semibold">{selectedDoctor.languages.join(', ')}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-md font-bold text-gray-900 mb-3">⭐ Ratings & Reviews</h4>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-yellow-500">{selectedDoctor.rating}</p>
                      <p className="text-sm text-gray-600">Rating</p>
                    </div>
                    <div className="text-center">
                      <p className="text-4xl font-bold text-blue-600">{selectedDoctor.reviews}</p>
                      <p className="text-sm text-gray-600">Reviews</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <a
                    href={`mailto:${selectedDoctor.email}`}
                    className="flex-1 bg-blue-500 text-white px-4 py-3 rounded-lg font-medium hover:bg-blue-600 transition flex items-center justify-center gap-2"
                  >
                    <Mail className="h-5 w-5" />
                    Email
                  </a>
                  <button
                    onClick={() => setShowLocationMap(true)}
                    className="flex-1 bg-purple-500 text-white px-4 py-3 rounded-lg font-medium hover:bg-purple-600 transition flex items-center justify-center gap-2"
                  >
                    <MapPin className="h-5 w-5" />
                    View Location
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
