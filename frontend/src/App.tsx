import { useState } from 'react';
import { Pill, Users, UserCheck, MapPin, Bell, Calendar, Heart } from 'lucide-react';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import PharmacyDashboard from './components/PharmacyDashboard';
import UserDashboard from './components/UserDashboard';

export type UserType = 'pharmacy' | 'user' | null;

function App() {
  console.log('App component rendering');
  const [currentView, setCurrentView] = useState<'login' | 'register' | 'dashboard'>('login');
  const [userType, setUserType] = useState<UserType>(null);
  const [selectedUserType, setSelectedUserType] = useState<UserType>(null);
  const [activeFeature, setActiveFeature] = useState<string | null>(null);

  const handleLogin = (type: UserType) => {
    setUserType(type);
    setCurrentView('dashboard');
  };

  const handleRegister = (type: UserType) => {
    setSelectedUserType(type);
    setCurrentView('register');
  };

  const handleRegisterSuccess = () => {
    setCurrentView('login');
  };

  const handleBackToLogin = () => {
    setCurrentView('login');
  };

  const handleLogout = () => {
    setUserType(null);
    setSelectedUserType(null);
    setCurrentView('login');
  };

  const handleUserTypeSelect = (type: UserType) => {
    setSelectedUserType(type);
  };

  const dashboardContent = userType
    ? userType === 'pharmacy'
      ? <PharmacyDashboard onLogout={handleLogout} />
      : <UserDashboard onLogout={handleLogout} />
    : null;

  const features = [
    {
      id: 'notifications',
      title: 'Smart Notifications',
      description: 'Automated reminders and real-time updates',
      icon: Bell,
      iconColor: 'text-amber-500',
      details: [
        'Customize reminder timings for each medication schedule',
        'Receive real-time pickup alerts across devices',
      ],
    },
    {
      id: 'location',
      title: 'Location Services',
      description: 'GPS integration for nearby pharmacy search',
      icon: MapPin,
      iconColor: 'text-green-500',
      details: [
        'Filter pharmacies by availability, distance, and services',
        'Get step-by-step directions through integrated maps',
      ],
    },
    {
      id: 'expiry',
      title: 'Expiry Tracking',
      description: 'Comprehensive medicine expiry management',
      icon: Calendar,
      iconColor: 'text-purple-500',
      details: [
        'Track stock expiry across batches automatically',
        'Receive consolidated weekly reports for at-risk items',
      ],
    },
  ] as const;

  if (currentView === 'dashboard' && dashboardContent) {
    return dashboardContent;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-cyan-50" style={{ display: 'block' }}>
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm shadow-sm border-b border-teal-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-teal-500 to-blue-500 p-2 rounded-xl">
                <Pill className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  MediSync
                </h1>
                <p className="text-sm text-gray-600">Smart Medicine Tracking System</p>
              </div>
            </div>
            <div className="hidden md:flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <Heart className="h-4 w-4 text-teal-500" />
                <span>Healthcare Solutions</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!selectedUserType ? (
          /* User Type Selection */
          <div className="text-center">
            <div className="mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Welcome to MediSync
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Your comprehensive medicine tracking and pharmacy integration platform
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Pharmacy Staff Card */}
              <div 
                onClick={() => handleUserTypeSelect('pharmacy')}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-gray-100 overflow-hidden group"
              >
                <div className="bg-gradient-to-r from-teal-500 to-teal-600 p-6 text-white">
                  <Users className="h-12 w-12 mb-4 mx-auto" />
                  <h3 className="text-2xl font-bold mb-2">Pharmacy Staff</h3>
                  <p className="text-teal-100">Manage inventory, billing, and customer notifications</p>
                </div>
                <div className="p-6">
                  <ul className="space-y-3 text-left">
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-gray-700">Customer billing with mobile lookup</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-gray-700">Automatic expiry reminders</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-gray-700">Medicine inventory management</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-gray-700">Real-time billing notifications</span>
                    </li>
                  </ul>
                  <div className="mt-6 text-center">
                    <span className="inline-flex items-center text-teal-600 font-medium group-hover:text-teal-700">
                      Access Pharmacy Portal
                      <UserCheck className="ml-2 h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>

              {/* User/Patient Card */}
              <div 
                onClick={() => handleUserTypeSelect('user')}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-gray-100 overflow-hidden group"
              >
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 text-white">
                  <Heart className="h-12 w-12 mb-4 mx-auto" />
                  <h3 className="text-2xl font-bold mb-2">Patients</h3>
                  <p className="text-blue-100">Find medicines and locate nearby pharmacies</p>
                </div>
                <div className="p-6">
                  <ul className="space-y-3 text-left">
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">Symptom-based medicine search</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">Find nearby pharmacies</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">Real-time medicine availability</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">Medication reminders</span>
                    </li>
                  </ul>
                  <div className="mt-6 text-center">
                    <span className="inline-flex items-center text-blue-600 font-medium group-hover:text-blue-700">
                      Access Patient Portal
                      <MapPin className="ml-2 h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Features Section */}
            <div className="mt-16">
              <h3 className="text-2xl font-bold text-gray-900 mb-8">Platform Features</h3>
              <div className="grid md:grid-cols-3 gap-6">
                {features.map((feature) => {
                  const Icon = feature.icon;
                  const isActive = activeFeature === feature.id;

                  return (
                    <div
                      key={feature.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveFeature(isActive ? null : feature.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setActiveFeature(isActive ? null : feature.id);
                        }
                      }}
                      className={`bg-white/70 backdrop-blur-sm rounded-xl p-6 border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-500 ${isActive ? 'shadow-xl border-teal-200 bg-white' : 'border-white/20 hover:shadow-lg'}`}
                    >
                      <Icon className={`h-8 w-8 mx-auto mb-4 ${feature.iconColor}`} />
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h4>
                      <p className="text-gray-600">{feature.description}</p>
                      <span className="mt-4 inline-block text-sm font-medium text-teal-600">
                        {isActive ? 'Hide details' : 'View details'}
                      </span>
                      {isActive && (
                        <div className="mt-4 space-y-2 text-left text-sm text-gray-600">
                          {feature.details.map((detail) => (
                            <div key={detail} className="flex gap-2">
                              <span className="text-teal-500">•</span>
                              <span>{detail}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : currentView === 'register' ? (
          /* Registration Form */
          <div className="max-w-md mx-auto">
            <div className="mb-6 text-center">
              <button 
                onClick={handleBackToLogin}
                className="text-teal-600 hover:text-teal-700 font-medium flex items-center mx-auto mb-4"
              >
                ← Back to login
              </button>
              <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20 mb-6">
                <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-lg ${
                  selectedUserType === 'pharmacy' 
                    ? 'bg-teal-100 text-teal-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {selectedUserType === 'pharmacy' ? <Users className="h-5 w-5" /> : <Heart className="h-5 w-5" />}
                  <span className="font-medium">
                    {selectedUserType === 'pharmacy' ? 'Pharmacy Staff Registration' : 'Patient Registration'}
                  </span>
                </div>
              </div>
            </div>
            <RegisterForm 
              userType={selectedUserType} 
              onBack={handleBackToLogin}
              onSuccess={handleRegisterSuccess}
            />
          </div>
        ) : (
          /* Login Form */
          <div className="max-w-md mx-auto">
            <div className="mb-6 text-center">
              <button 
                onClick={() => setSelectedUserType(null)}
                className="text-teal-600 hover:text-teal-700 font-medium flex items-center mx-auto mb-4"
              >
                ← Back to selection
              </button>
              <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/20 mb-6">
                <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-lg ${
                  selectedUserType === 'pharmacy' 
                    ? 'bg-teal-100 text-teal-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {selectedUserType === 'pharmacy' ? <Users className="h-5 w-5" /> : <Heart className="h-5 w-5" />}
                  <span className="font-medium">
                    {selectedUserType === 'pharmacy' ? 'Pharmacy Staff Login' : 'Patient Login'}
                  </span>
                </div>
              </div>
            </div>
            <LoginForm 
              userType={selectedUserType} 
              onLogin={handleLogin}
              onRegister={() => handleRegister(selectedUserType)}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;