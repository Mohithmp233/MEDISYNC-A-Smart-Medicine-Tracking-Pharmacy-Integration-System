import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Clock, 
  Heart, 
  Pill, 
  LogOut, 
  Plus,
  Navigation,
  Phone,
  Star,
  Filter,
  Calendar,
  Bell,
  Users
} from 'lucide-react';
import PharmacyMap from './PharmacyMap';
import PharmacyMapDemo from './PharmacyMapDemo';
import PharmacyLocationFinder from './PharmacyLocationFinder';
import NearbyPharmacyFantastic from './NearbyPharmacyFantastic';
import RealTimeGooglePlaces, { FacilitySummary } from './RealTimeGooglePlaces';
import DoctorSearch from './DoctorSearch';
import PatientReminders from './PatientReminders';

interface UserDashboardProps {
  onLogout: () => void;
}

export default function UserDashboard({ onLogout }: UserDashboardProps) {
  const [activeTab, setActiveTab] = useState('pharmacy');
  const [symptoms, setSymptoms] = useState(['']);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [useRealMap, setUseRealMap] = useState(false);
  const [expiryAlerts, setExpiryAlerts] = useState<any[]>([]);
  const [showExpiryNotification, setShowExpiryNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [pendingReminders, setPendingReminders] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [medicineHistory, setMedicineHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [newReminder, setNewReminder] = useState({ medicine: '', time: '', frequency: 'Once daily' });
  const [enabledReminders, setEnabledReminders] = useState<{[key: number]: boolean}>({
    1: true,
    2: true,
    3: true
  });
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number, address: string} | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [nearbyPharmacies, setNearbyPharmacies] = useState<any[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [lastNearbyUpdated, setLastNearbyUpdated] = useState<string | null>(null);
  const [nearbySummary, setNearbySummary] = useState<FacilitySummary | null>(null);

  const commonSymptoms = [
    'Fever', 'Headache', 'Cough', 'Cold', 'Sore throat', 'Body ache',
    'Nausea', 'Stomach pain', 'Diarrhea', 'Dizziness', 'Fatigue', 'Rash'
  ];

  // Fetch customer phone on component mount and refresh every 3 seconds for real-time updates (reduced glitching)
  useEffect(() => {
    fetchCustomerData();
    // Refresh reminders every 3 seconds for real-time updates (stable, no glitching)
    const interval = setInterval(fetchCustomerData, 3000);
    return () => clearInterval(interval);
  }, []);

  const suggestedMedicines = [
    {
      name: 'Paracetamol 500mg',
      indication: 'Fever, Headache, Body ache',
      type: 'Tablet',
      dosage: '1-2 tablets every 6 hours',
      precaution: 'Do not exceed 8 tablets in 24 hours'
    },
    {
      name: 'Cetirizine 10mg',
      indication: 'Cold, Runny nose, Sneezing',
      type: 'Tablet',
      dosage: '1 tablet once daily',
      precaution: 'May cause drowsiness'
    }
  ];

  const fetchMedicineHistory = async (phone: string) => {
    try {
      setLoadingHistory(true);
      setHistoryError(null);
      console.log(`📦 Fetching medicine history for: ${phone}`);
      const response = await fetch(`http://localhost:5002/api/customer-purchases/history/${encodeURIComponent(phone)}`);
      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.purchases)) {
        const formattedPurchases = data.purchases.map((purchase: any, index: number) => ({
          id: purchase.id || purchase._id || `${purchase.name || 'medicine'}-${index}`,
          name: purchase.name || 'Unknown medicine',
          quantity: purchase.quantity || 0,
          price: purchase.price || 0,
          purchaseDate: purchase.purchaseDate || purchase.lastPurchaseDate || new Date().toISOString(),
          pharmacyName: purchase.pharmacyName || purchase.pharmacy || 'MediSync Pharmacy',
          totalPurchases: purchase.totalPurchases || 1,
          billNumber: purchase.billNumber || `BILL-${index + 1}`
        }));

        console.log(`✅ Loaded ${formattedPurchases.length} medicines in history`);
        setMedicineHistory(formattedPurchases);
      } else {
        console.log('ℹ️ No medicine history found');
        setMedicineHistory([]);
        if (data?.message) {
          setHistoryError(data.message);
        }
      }
    } catch (error: any) {
      console.error('❌ Error fetching medicine history:', error);
      setMedicineHistory([]);
      setHistoryError('Failed to load medicine history');
    } finally {
      setLoadingHistory(false);
    }
  };

  // Function to fetch real reminders and expiry alerts
  const fetchCustomerData = async () => {
    try {
      // Get customer phone from localStorage (set during login)
      const phone = localStorage.getItem('customerPhone');
      
      if (!phone) {
        console.log('ℹ️ No customer phone found in localStorage');
        console.log('📱 Available localStorage keys:', Object.keys(localStorage));
        // Try to get from user data
        const userData = localStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          if (user.phone) {
            console.log(`✅ Found phone in user data: ${user.phone}`);
            setCustomerPhone(user.phone);
            localStorage.setItem('customerPhone', user.phone);
            return;
          }
        }
        return;
      }

      setCustomerPhone(phone);
      console.log(`📥 Fetching data for customer: ${phone}`);
      console.log(`📱 Phone from localStorage: "${phone}"`);
      console.log(`📱 Phone length: ${phone.length}`);
      console.log(`📱 Phone type: ${typeof phone}`);

      // Fetch medicine history
      fetchMedicineHistory(phone);

      // Fetch pending reminders with expiry alerts
      try {
        console.log(`📥 Calling API: /api/patient-reminders/pending/${phone}`);
        const pendingResponse = await fetch(`http://localhost:5002/api/patient-reminders/pending/${encodeURIComponent(phone)}`);
        const pendingData = await pendingResponse.json();
        
        console.log(`📊 API Response:`, pendingData);
        
        if (pendingData.success) {
          console.log(`✅ Fetched pending reminders:`, pendingData);
          console.log(`📊 Total reminders: ${pendingData.totalReminders}`);
          console.log(`📊 Expiring count: ${pendingData.expiringCount}`);
          console.log(`📊 Active count: ${pendingData.activeCount}`);
          
          setPendingReminders(pendingData.reminders || []);
          setNotificationCount(pendingData.expiringCount || 0);
          
          // If there are expiring reminders, show notification
          if (pendingData.expiringReminders && pendingData.expiringReminders.length > 0) {
            console.log(`🔔 Showing expiry notification for ${pendingData.expiringReminders.length} medicines`);
            let detailedMessage = `⚠️ EXPIRY ALERT - ${pendingData.expiringReminders.length} MEDICINES EXPIRING SOON\n\n`;
            
            pendingData.expiringReminders.slice(0, 3).forEach((medicine: any, index: number) => {
              const expiryDate = new Date(medicine.expiryDate).toLocaleDateString('en-IN');
              const dosage = medicine.dosagePattern || '1-1-1';
              
              detailedMessage += `${index + 1}. 💊 ${medicine.medicineName}\n`;
              detailedMessage += `   📅 Expires: ${expiryDate} (${medicine.daysUntilExpiry} days left)\n`;
              detailedMessage += `   💉 Dosage: ${dosage}\n`;
              detailedMessage += `   📦 Quantity: ${medicine.quantity}\n\n`;
            });
            
            if (pendingData.expiringReminders.length > 3) {
              detailedMessage += `... and ${pendingData.expiringReminders.length - 3} more medicines\n\n`;
            }
            
            detailedMessage += `⏰ Please refill these medicines before they expire!\n`;
            detailedMessage += `Visit your pharmacy or order online now.`;
            
            setNotificationMessage(detailedMessage);
            // ✅ REMOVED: Auto-popup notification
            // ✅ NEW: Only show when bell icon clicked
            // setShowExpiryNotification(true);
            // setTimeout(() => setShowExpiryNotification(false), 12000);
          } else {
            console.log(`ℹ️ No expiring reminders found`);
          }
        } else {
          console.warn(`⚠️ API returned success: false`, pendingData);
        }
      } catch (pendingError) {
        console.error('❌ Error fetching pending reminders:', pendingError);
      }

      // Fetch real reminders based on customer purchases
      const remindersResponse = await fetch(`http://localhost:5002/api/customer-purchases/reminders/${encodeURIComponent(phone)}`);
      const remindersData = await remindersResponse.json();

      if (remindersData.success && remindersData.reminders && remindersData.reminders.length > 0) {
        console.log(`✅ Loaded ${remindersData.reminders.length} real reminders from purchases`);
        setReminders(remindersData.reminders);
      } else {
        console.log('ℹ️ No reminders found for customer');
      }

      // Fetch expiry alerts for customer's purchased medicines
      const alertsResponse = await fetch(`http://localhost:5002/api/customer-purchases/expiry-alerts/${encodeURIComponent(phone)}`);
      const alertsData = await alertsResponse.json();

      console.log(`📊 API Response for expiry alerts:`, alertsData);

      if (alertsData.success && alertsData.alerts && alertsData.alerts.length > 0) {
        console.log(`✅ Found ${alertsData.alerts.length} expiry alerts for customer`);
        console.log(`📋 Alert details:`, alertsData.alerts);
        setExpiryAlerts(alertsData.alerts);

        // Build detailed notification message with real dose and expiry info
        let detailedMessage = `⚠️ EXPIRY ALERT - ${alertsData.alerts.length} MEDICINES EXPIRING SOON\n\n`;
        
        // Add details for each expiring medicine (max 3 in popup)
        alertsData.alerts.slice(0, 3).forEach((medicine: any, index: number) => {
          console.log(`🔍 Processing medicine ${index + 1}:`, medicine);
          
          const expiryDate = new Date(medicine.expiryDate).toLocaleDateString('en-IN');
          const daysLeft = Math.ceil((new Date(medicine.expiryDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
          const dosage = medicine.dosage || medicine.dose || 'As needed';
          const manufacturer = medicine.manufacturer || 'Unknown';
          const quantity = medicine.quantity || medicine.stock || 1;
          
          console.log(`   Name: ${medicine.name}`);
          console.log(`   Dosage: ${dosage}`);
          console.log(`   Expiry: ${expiryDate}`);
          console.log(`   Manufacturer: ${manufacturer}`);
          console.log(`   Quantity: ${quantity}`);
          
          detailedMessage += `${index + 1}. 💊 ${medicine.name}\n`;
          detailedMessage += `   📅 Expires: ${expiryDate} (${daysLeft} days left)\n`;
          detailedMessage += `   💉 Dose: ${dosage}\n`;
          detailedMessage += `   ⏰ Time: ${medicine.time || 'As needed'}\n`;
          detailedMessage += `   🏭 Manufacturer: ${manufacturer}\n`;
          detailedMessage += `   📦 Quantity: ${quantity}\n\n`;
        });
        
        if (alertsData.alerts.length > 3) {
          detailedMessage += `... and ${alertsData.alerts.length - 3} more medicines\n\n`;
        }
        
        detailedMessage += `⏰ Please refill these medicines before they expire!\n`;
        detailedMessage += `Visit your pharmacy or order online now.`;
        
        console.log(`📋 FINAL Detailed Alert Message:\n${detailedMessage}`);
        
        setNotificationMessage(detailedMessage);
        // ✅ REMOVED: Auto-popup notification
        // ✅ NEW: Only show when bell icon clicked
        // setShowExpiryNotification(true);
        // setTimeout(() => setShowExpiryNotification(false), 12000);
      } else {
        console.log('ℹ️ No expiry alerts found for customer');
        console.log('📊 Response was:', alertsData);
      }
    } catch (error) {
      console.error('❌ Failed to fetch customer data:', error);
    }
  };

  // Fetch on component mount
  useEffect(() => {
    fetchCustomerData();
  }, []);

  // REAL-TIME: Refresh reminders every 5 seconds when on reminders tab
  useEffect(() => {
    if (activeTab === 'reminders') {
      console.log('🔄 Reminders tab active, starting real-time refresh...');
      fetchCustomerData();
      
      // Refresh every 5 seconds for real-time updates
      const interval = setInterval(fetchCustomerData, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  // Attempt to keep user location updated for nearby pharmacy detection
  useEffect(() => {
    const fallbackLocation = {
      lat: 28.6139,
      lng: 77.2090,
      address: 'New Delhi, India'
    };

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser. Using default location.');
      setUserLocation(fallbackLocation);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({
          lat: latitude,
          lng: longitude,
          address: `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`
        });
        setLocationError(null);
      },
      (error) => {
        console.error('❌ Geolocation error:', error);
        setLocationError(error.message);
        setUserLocation(fallbackLocation);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Fetch real-time nearby pharmacies whenever location changes
  useEffect(() => {
    if (!userLocation) return;

    let ignore = false;

    const fetchNearbyPharmacies = async () => {
      setNearbyLoading(true);
      try {
        const response = await fetch(
          `http://localhost:5002/api/google-places/pharmacies?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=5`
        );
        const data = await response.json();

        if (ignore) return;

        if (response.ok && data.success) {
          setNearbyPharmacies(Array.isArray(data.facilities) ? data.facilities : []);
          setNearbyError(null);
          setLastNearbyUpdated(
            new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          );
        } else {
          setNearbyPharmacies([]);
          setNearbyError(data?.message || data?.error || 'Unable to fetch nearby pharmacies.');
        }
      } catch (error: any) {
        if (ignore) return;
        console.error('❌ Failed to fetch nearby pharmacies:', error);
        setNearbyPharmacies([]);
        setNearbyError(error?.message || 'Unable to fetch nearby pharmacies.');
      } finally {
        if (!ignore) {
          setNearbyLoading(false);
        }
      }
    };

    fetchNearbyPharmacies();
    const interval = setInterval(fetchNearbyPharmacies, 60000);

    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, [userLocation?.lat, userLocation?.lng]);

  const addSymptom = () => {
    setSymptoms([...symptoms, '']);
  };

  const updateSymptom = (index: number, value: string) => {
    const newSymptoms = [...symptoms];
    newSymptoms[index] = value;
    setSymptoms(newSymptoms);
  };

  const removeSymptom = (index: number) => {
    if (symptoms.length > 1) {
      const newSymptoms = symptoms.filter((_, i) => i !== index);
      setSymptoms(newSymptoms);
    }
  };

  const searchMedicines = () => {
    const validSymptoms = symptoms.filter(s => s.trim() !== '');
    if (validSymptoms.length > 0) {
      setSearchResults(suggestedMedicines);
      setActiveTab('results');
    }
  };

  const findNearbyPharmacies = () => {
    // Simulate GPS location and search
    setActiveTab('nearby');
  };

  const getMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({
            lat: latitude,
            lng: longitude,
            address: `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`
          });
          setLocationError(null);
          alert(`✅ Location Found!\n\nLatitude: ${latitude.toFixed(4)}\nLongitude: ${longitude.toFixed(4)}\n\nYour location is now active on the map!`);
        },
        (error) => {
          setLocationError(error.message);
          alert(`⚠️ Location Error: ${error.message}\n\nUsing default location: New Delhi`);
          // Use default location
          setUserLocation({
            lat: 28.6139,
            lng: 77.2090,
            address: 'New Delhi, India'
          });
        }
      );
    } else {
      setLocationError('Geolocation not supported');
      alert('⚠️ Geolocation is not supported by your browser.\n\nUsing default location: New Delhi');
      // Use default location
      setUserLocation({
        lat: 28.6139,
        lng: 77.2090,
        address: 'New Delhi, India'
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2 rounded-lg">
                <Heart className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">MediSync Patient</h1>
                <p className="text-sm text-gray-600">Find medicines & pharmacies</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative cursor-pointer hover:scale-110 transition-transform" onClick={() => { 
              console.log(`🔔 Bell clicked, notificationCount: ${notificationCount}`);
              if (pendingReminders.length > 0) {
                // Build notification message with all reminder details
                let message = `📋 YOUR MEDICINE REMINDERS\n\n`;
                message += `Total Active Reminders: ${pendingReminders.length}\n`;
                message += `Expiring Soon: ${notificationCount}\n\n`;
                message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
                
                pendingReminders.forEach((reminder: any, index: number) => {
                  // Format expiry date properly
                  const expiryDate = new Date(reminder.expiryDate);
                  const formattedDate = expiryDate.toLocaleDateString('en-IN', { 
                    year: 'numeric', 
                    month: '2-digit', 
                    day: '2-digit' 
                  });
                  
                  message += `${index + 1}. 💊 ${reminder.medicineName}\n`;
                  message += `   📅 Expiry: ${formattedDate}\n`;
                  message += `   ⏰ Days Left: ${reminder.daysUntilExpiry} days\n`;
                  message += `   💉 Dosage: ${reminder.dosagePattern}\n`;
                  message += `   📦 Quantity: ${reminder.quantity} tablets\n`;
                  message += `   ⏱️ Times: ${reminder.reminderTimes?.map((t: any) => `${t.label} (${t.hour}:${String(t.minute).padStart(2, '0')})`).join(', ') || 'N/A'}\n`;
                  message += `   ✅ Progress: ${reminder.consumedDoses}/${reminder.totalDoses} doses taken\n`;
                  
                  if (reminder.daysUntilExpiry <= 7 && reminder.daysUntilExpiry > 0) {
                    message += `   ⚠️ EXPIRING SOON!\n`;
                  }
                  if (reminder.daysUntilExpiry <= 0) {
                    message += `   🚨 EXPIRED!\n`;
                  }
                  message += `\n`;
                });
                
                setNotificationMessage(message);
                setShowExpiryNotification(true);
              } else {
                setNotificationMessage('✅ No active reminders at the moment!');
                setShowExpiryNotification(true);
              }
            }}>
                <Bell className={`h-6 w-6 transition-colors ${notificationCount > 0 ? 'text-red-600 animate-bounce' : 'text-gray-600'}`} />
                {notificationCount > 0 && (
                  <span className="absolute -top-2 -right-2 h-5 w-5 bg-red-600 rounded-full text-xs text-white flex items-center justify-center font-bold animate-pulse z-10">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </div>
              <button
                onClick={onLogout}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <button 
            onClick={() => setActiveTab('reminders')}
            className={`bg-gradient-to-r ${notificationCount > 0 ? 'from-red-500 to-red-600 animate-pulse' : 'from-blue-500 to-blue-600'} rounded-xl shadow-sm p-6 text-white hover:shadow-lg hover:scale-105 transition-all cursor-pointer text-left`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className={`${notificationCount > 0 ? 'text-red-100' : 'text-blue-100'}`}>Active Reminders</p>
                <p className="text-2xl font-bold">{pendingReminders.length}</p>
                <p className={`text-sm ${notificationCount > 0 ? 'text-red-100 font-semibold' : 'text-blue-100'}`}>
                  {notificationCount > 0 ? `⚠️ ${notificationCount} expiring soon!` : 'Medicine schedules'}
                </p>
              </div>
              <div className="relative">
                <Calendar className={`h-8 w-8 ${notificationCount > 0 ? 'text-red-200 animate-bounce' : 'text-blue-200'}`} />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-yellow-400 rounded-full animate-pulse"></span>
                )}
              </div>
            </div>
          </button>

          <button 
            onClick={() => setActiveTab('pharmacy')}
            className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl shadow-sm p-6 text-white hover:shadow-lg hover:scale-105 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100">Nearby Pharmacies</p>
                <p className="text-2xl font-bold">
                  {nearbyLoading
                    ? '...'
                    : nearbySummary?.filterType === 'pharmacy'
                      ? nearbySummary.filteredCount
                      : nearbySummary?.totalPharmacies ?? nearbyPharmacies.length}
                </p>
                <p className="text-sm text-green-100">
                  {nearbyError
                    ? 'Unable to load nearby pharmacies'
                    : nearbySummary?.selectedBand
                      ? `Within ${nearbySummary.selectedBand.start}-${nearbySummary.selectedBand.end} km`
                      : `Within ${nearbySummary?.radiusKm ?? 5} km radius`}
                </p>
                {!nearbyError && (lastNearbyUpdated || nearbySummary?.lastUpdatedAt) && !nearbyLoading && (
                  <p className="text-xs text-green-100 mt-1">
                    Updated at {lastNearbyUpdated || (nearbySummary && new Date(nearbySummary.lastUpdatedAt!).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))}
                  </p>
                )}
                {nearbyError && (
                  <p className="text-xs text-red-100 mt-1">{nearbyError}</p>
                )}
              </div>
              <MapPin className="h-8 w-8 text-green-200" />
            </div>
          </button>

          <button 
            onClick={() => setActiveTab('mymeds')}
            className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl shadow-sm p-6 text-white hover:shadow-lg hover:scale-105 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100">My Med History</p>
                <p className="text-2xl font-bold">{medicineHistory.length}</p>
                <p className="text-sm text-purple-100">Purchase history</p>
              </div>
              <Pill className="h-8 w-8 text-purple-200" />
            </div>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6 overflow-x-auto" aria-label="Tabs">
              {[
                { id: 'pharmacy', name: 'Find Pharmacies', icon: MapPin },
                { id: 'doctors', name: 'Find Doctors', icon: Users },
                { id: 'reminders', name: 'Reminders', icon: Clock },
                { id: 'mymeds', name: 'My Med History', icon: Pill }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'doctors' && (
              <DoctorSearch />
            )}

            {activeTab === 'pharmacy' && (
              <RealTimeGooglePlaces
                onSummaryChange={(summary) => {
                  setNearbySummary(summary);
                  if (summary.lastUpdatedAt) {
                    setLastNearbyUpdated(
                      new Date(summary.lastUpdatedAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    );
                  }
                  setNearbyError(null);
                }}
              />
            )}

            {activeTab === 'results' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Suggested Medicines</h3>
                  <div className="flex items-center space-x-2">
                    <Filter className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-600">Based on your symptoms</span>
                  </div>
                </div>

                {searchResults.length > 0 ? (
                  <div className="space-y-4">
                    {searchResults.map((medicine, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h4 className="text-lg font-medium text-gray-900">{medicine.name}</h4>
                            <p className="text-sm text-blue-600">{medicine.type}</p>
                          </div>
                          <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
                            OTC Available
                          </span>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Treats:</p>
                            <p className="text-gray-600">{medicine.indication}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Dosage:</p>
                            <p className="text-gray-600">{medicine.dosage}</p>
                          </div>
                        </div>
                        
                        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                          <p className="text-sm text-amber-800">
                            <strong>Precaution:</strong> {medicine.precaution}
                          </p>
                        </div>
                        
                        <div className="mt-4 flex space-x-3">
                          <button onClick={() => setActiveTab('pharmacy')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2">
                            <MapPin className="h-4 w-4" />
                            <span>Find in Nearby Pharmacies</span>
                          </button>
                          <button className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                            Save to List
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Enter symptoms in the search tab to see medicine suggestions</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'nearby' && (
              <div className="space-y-4">
                {/* Map Info */}
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">🗺️ Real Pharmacy Finder</h3>
                      <p className="text-sm text-gray-600">Find nearby medical stores with real-time location tracking</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-green-600">✅ Real Maps Active</p>
                      <p className="text-xs text-gray-500">Live location enabled</p>
                    </div>
                  </div>
                </div>

                {/* Map Component - Real Map Only */}
                <div className="h-[600px]">
                  <PharmacyMap 
                    onPharmacySelect={(pharmacy) => {
                      console.log('Selected pharmacy:', pharmacy);
                      alert(`📍 Selected Pharmacy:\n\n${pharmacy.name}\n${pharmacy.address}\n\nPhone: ${pharmacy.phone}\nRating: ⭐ ${pharmacy.rating}`);
                    }}
                  />
                </div>
              </div>
            )}

            {activeTab === 'reminders' && (
              <div>
                {customerPhone ? (
                  <PatientReminders customerPhone={customerPhone} />
                ) : (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
                    <Bell className="h-12 w-12 text-blue-400 mx-auto mb-3" />
                    <p className="text-gray-600">Loading your reminders...</p>
                    <p className="text-sm text-gray-500 mt-2">Please wait while we fetch your medicine reminders</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reminders_old' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Medicine Reminders</h3>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => {
                        console.log('🔄 Manual refresh clicked');
                        fetchCustomerData();
                      }}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center space-x-2"
                    >
                      <span>🔄 Refresh</span>
                    </button>
                    <button 
                      onClick={() => setShowAddReminder(!showAddReminder)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Reminder</span>
                    </button>
                  </div>
                </div>

                {reminders.length > 0 ? (
                  <div className="grid gap-4">
                    {reminders.map(reminder => (
                      <div key={reminder.id} className={`border rounded-lg p-4 hover:shadow-md transition-all ${
                        reminder.status === 'EXPIRED' ? 'border-red-300 bg-red-50' :
                        reminder.status === 'EXPIRING' ? 'border-yellow-300 bg-yellow-50' :
                        enabledReminders[reminder.id] ? 'border-gray-200 bg-white' : 'border-gray-300 bg-gray-50 opacity-60'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3">
                              <h4 className="font-bold text-gray-900 text-lg">{reminder.medicine}</h4>
                              <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                reminder.status === 'EXPIRED' ? 'bg-red-200 text-red-800' :
                                reminder.status === 'EXPIRING' ? 'bg-yellow-200 text-yellow-800' :
                                enabledReminders[reminder.id] ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
                              }`}>
                                {reminder.status === 'EXPIRED' ? '⚠️ EXPIRED' :
                                 reminder.status === 'EXPIRING' ? '⏰ EXPIRING' :
                                 enabledReminders[reminder.id] ? '🔔 Enabled' : '🔕 Disabled'}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4 mb-3">
                              <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">Dose Time</p>
                                <p className="text-sm font-medium text-blue-600">🕐 {reminder.time}</p>
                                <p className="text-xs text-gray-600">Frequency: {reminder.frequency}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase font-semibold">Expiry Date</p>
                                <p className="text-sm font-medium text-red-600">📅 {new Date(reminder.expiryDate).toLocaleDateString('en-IN')}</p>
                                <p className="text-xs text-gray-600">{reminder.daysLeft} days left</p>
                              </div>
                            </div>

                            {reminder.manufacturer && (
                              <p className="text-xs text-gray-500">Manufacturer: {reminder.manufacturer}</p>
                            )}
                          </div>
                          
                          <div className="text-right space-y-2 ml-4">
                            <div className="text-center">
                              <p className="text-2xl font-bold text-blue-600">{reminder.daysLeft}</p>
                              <p className="text-xs text-gray-600">days left</p>
                            </div>
                            <button 
                              onClick={() => setEnabledReminders({...enabledReminders, [reminder.id]: !enabledReminders[reminder.id]})}
                              className={`block w-full text-sm font-medium px-3 py-1 rounded transition-colors ${
                                enabledReminders[reminder.id] 
                                  ? 'text-red-600 hover:text-red-700 hover:bg-red-50' 
                                  : 'text-green-600 hover:text-green-700 hover:bg-green-50'
                              }`}
                            >
                              {enabledReminders[reminder.id] ? '❌ Disable' : '✅ Enable'}
                            </button>
                            <button className="block w-full text-sm text-green-600 hover:text-green-700 font-medium">✓ Mark taken</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No active reminders</p>
                    <p className="text-sm text-gray-500 mt-2">Set up medication reminders to never miss a dose</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'mymeds' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">💊 My Med History</h3>
                    <p className="text-sm text-gray-500">Real purchases synced from MediSync pharmacies</p>
                  </div>
                  <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold">
                    {medicineHistory.length} medicines
                  </span>
                </div>

                <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
                  <p className="text-sm text-purple-800">
                    Track every medicine you’ve purchased, including pharmacy details, dates, and pricing. This list updates automatically whenever a pharmacy bills you through MediSync.
                  </p>
                </div>

                {loadingHistory ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-purple-200 border-t-purple-600"></div>
                  </div>
                ) : medicineHistory.length > 0 ? (
                  <div className="space-y-4">
                    {medicineHistory.map((med) => (
                      <div key={med.id} className="border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-lg font-semibold text-gray-900">{med.name}</h4>
                            <p className="text-sm text-gray-500">Bill: {med.billNumber}</p>
                          </div>
                          <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">
                            Qty {med.quantity}
                          </span>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4 mt-4 text-sm">
                          <div>
                            <p className="text-gray-500 uppercase text-xs">Purchase Date</p>
                            <p className="font-medium text-gray-900">
                              {med.purchaseDate ? new Date(med.purchaseDate).toLocaleDateString('en-IN') : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 uppercase text-xs">Pharmacy</p>
                            <p className="font-medium text-gray-900">{med.pharmacyName || 'MediSync Pharmacy'}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 uppercase text-xs">Price</p>
                            <p className="font-medium text-gray-900">₹{Number(med.price || 0).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                    <Pill className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-700 font-medium">No medicine purchases yet</p>
                    <p className="text-sm text-gray-500 mt-2">Buy from any MediSync pharmacy to see your medicines here</p>
                    {historyError && (
                      <p className="text-xs text-gray-400 mt-3">{historyError}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notification Drawer - avoids overlapping map */}
      {showExpiryNotification && notificationMessage && (
        <div className="fixed top-24 right-4 z-50 w-full max-w-md pointer-events-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-red-100 p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-red-600 flex items-center space-x-2">
                  <span>🔔</span>
                  <span>Expiry Alert</span>
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Tip: Click Reminders tab to review all medicines & expiry dates
                </p>
              </div>
              <button
                onClick={() => setShowExpiryNotification(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
                aria-label="Close expiry alert"
              >
                ✕
              </button>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
              <p className="text-red-800 whitespace-pre-wrap text-sm leading-relaxed">
                {notificationMessage}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}