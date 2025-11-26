import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Mail, Lock, Phone, User, ArrowLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import type { UserType } from '../App';
import { authAPI } from '../services/api';

interface RegisterFormProps {
  userType: UserType;
  onBack: () => void;
  onSuccess: (type: UserType) => void;
}

export default function RegisterForm({ userType, onBack, onSuccess }: RegisterFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    staffId: '', // Only for pharmacy users
    agreeToTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Clear any initial errors on component mount
  useEffect(() => {
    setErrors({});
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (userType === 'pharmacy' && !formData.staffId.trim()) {
      newErrors.staffId = 'Staff ID is required for pharmacy accounts';
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🚀 Registration form submitted:', formData);
    
    if (!validateForm()) {
      console.log('❌ Form validation failed');
      return;
    }

    setIsLoading(true);
    console.log('⏳ Setting loading state...');
    
    try {
      if (!userType || (userType !== 'pharmacy' && userType !== 'user')) {
        setErrors({ general: 'Invalid user type' });
        setIsLoading(false);
        return;
      }

      const registrationData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        userType,
        staffId: userType === 'pharmacy' ? formData.staffId.trim() : undefined
      };

      console.log('📤 Calling authAPI.register with:', registrationData);

      const response = await authAPI.register(registrationData);

      console.log('📥 Registration response received:', response);
      console.log('Response type:', typeof response);
      console.log('Response keys:', Object.keys(response || {}));

      if (response.error) {
        console.error('❌ Registration error:', response.error);
        console.error('❌ Error message:', response.message);
        setErrors({ general: response.message || 'Registration failed' });
      } else if (response.data) {
        console.log('✅ Registration successful, redirecting to login');
        console.log('✅ User data:', response.data.user);
        console.log('✅ Token:', response.data.token);
        // Registration successful, redirect to login
        onSuccess(userType);
      } else {
        console.error('❌ Unexpected response format:', response);
        setErrors({ general: 'Unexpected response from server' });
      }
    } catch (error) {
      console.error('💥 Registration exception:', error);
      if (error instanceof Error) {
        console.error('💥 Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      setErrors({ general: 'An unexpected error occurred' });
    } finally {
      console.log('🏁 Setting loading state to false');
      setIsLoading(false);
    }
  };

  const isPharmacy = userType === 'pharmacy';
  const headerGradient = isPharmacy
    ? 'from-teal-500 via-teal-600 to-emerald-500'
    : 'from-blue-500 via-indigo-500 to-sky-500';
  const highlightBorder = isPharmacy ? 'border-teal-300/40' : 'border-blue-300/40';
  const accentGlow = isPharmacy ? 'bg-teal-400/20' : 'bg-blue-400/20';
  const accentFocusRing = isPharmacy ? 'focus:ring-teal-500' : 'focus:ring-blue-500';
  const accentText = isPharmacy ? 'text-teal-100' : 'text-blue-100';

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      <div className="relative overflow-hidden px-8 py-10 text-white">
        <div className={`absolute inset-0 bg-gradient-to-br ${headerGradient}`} />
        <div className={`absolute -top-20 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl ${accentGlow}`} />
        <div className={`absolute -bottom-24 right-10 h-48 w-48 rounded-full blur-3xl ${accentGlow}`} />

        <button
          onClick={onBack}
          className="relative z-10 mb-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-medium uppercase tracking-wider text-white/80 backdrop-blur transition hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to selection
        </button>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${highlightBorder} bg-white/15 shadow-lg shadow-black/10 backdrop-blur` }>
            <ShieldCheck className="h-8 w-8" />
          </div>
          <p className={`mt-4 text-xs font-semibold uppercase tracking-[0.35em] ${accentText}`}>
            {isPharmacy ? 'Secure Team Access' : 'Patient Wellness Portal'}
          </p>
          <h2 className="mt-3 text-3xl font-semibold">
            {isPharmacy ? 'Create your pharmacy staff account' : 'Create your patient account'}
          </h2>
          <p className="mt-2 max-w-lg text-sm text-white/80">
            Complete your details below to get instant access to MediSync’s unified medicine tracking experience.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
            Full Name
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.name 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder="Enter your full name"
            />
          </div>
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.email 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder="Enter your email address"
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Phone className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.phone 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder="Enter your phone number"
            />
          </div>
          {errors.phone && (
            <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
          )}
        </div>

        {isPharmacy && (
          <div>
            <label htmlFor="staffId" className="block text-sm font-medium text-gray-700 mb-2">
              Staff ID
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                id="staffId"
                name="staffId"
                value={formData.staffId}
                onChange={handleInputChange}
                className={`block w-full pl-10 pr-3 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                  errors.staffId 
                    ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                    : 'border-gray-300 focus:ring-teal-200 focus:border-teal-400'
                }`}
                placeholder="Enter your staff ID"
              />
            </div>
            {errors.staffId && (
              <p className="mt-1 text-sm text-red-600">{errors.staffId}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
            Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-10 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.password 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder="Create a password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-sm text-red-600">{errors.password}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
            Confirm Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-10 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.confirmPassword 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder="Confirm your password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
          )}
        </div>

        <div className="flex items-start">
          <div className="flex items-center h-5">
            <input
              id="agreeToTerms"
              name="agreeToTerms"
              type="checkbox"
              checked={formData.agreeToTerms}
              onChange={handleInputChange}
              className={`h-4 w-4 rounded border-gray-300 ${
                isPharmacy ? 'text-teal-600 focus:ring-teal-500' : 'text-blue-600 focus:ring-blue-500'
              }`}
            />
          </div>
          <div className="ml-3 text-sm">
            <label htmlFor="agreeToTerms" className="text-gray-700">
              I agree to the Terms and Conditions and Privacy Policy
            </label>
          </div>
        </div>
        {errors.agreeToTerms && (
          <p className="mt-1 text-sm text-red-600">{errors.agreeToTerms}</p>
        )}

        {/* General Error Display */}
        {errors.general && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
              isPharmacy
                ? 'border-teal-200 bg-teal-50 text-teal-700'
                : 'border-blue-200 bg-blue-50 text-blue-700'
            }`}
          >
            <AlertCircle
              className={`mt-0.5 h-5 w-5 ${
                isPharmacy ? 'text-teal-500' : 'text-blue-500'
              }`}
            />
            <p className="flex-1 text-center sm:text-left">{errors.general}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-white font-medium ${
            isPharmacy 
              ? 'bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700' 
              : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 ${accentFocusRing}
          } disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02]`}
        >
          {isLoading ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Creating Account...
            </div>
          ) : (
            'Create Account'
          )}
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onSuccess(userType)}
            className={`font-medium ${
              isPharmacy ? 'text-teal-600 hover:text-teal-500' : 'text-blue-600 hover:text-blue-500'
            }`}
          >
            Sign in instead
          </button>
        </p>
      </form>
    </div>
  );
}
