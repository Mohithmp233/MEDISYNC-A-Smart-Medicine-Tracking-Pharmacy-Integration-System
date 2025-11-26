import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, Phone, User } from 'lucide-react';
import type { UserType } from '../App';
import { authAPI, apiUtils } from '../services/api';
import ResetPasswordModal from './ResetPasswordModal';

interface LoginFormProps {
  userType: Exclude<UserType, null>;
  onLogin: (type: UserType) => void;
  onRegister?: () => void;
}

export default function LoginForm({ userType, onLogin, onRegister }: LoginFormProps) {
  const [formData, setFormData] = useState({
    identifier: '', // email/phone
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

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

    if (!formData.identifier.trim()) {
      newErrors.identifier = userType === 'pharmacy' 
        ? 'Email or Staff ID is required'
        : 'Email or Phone number is required';
    } else if (userType === 'user' && !formData.identifier.includes('@') && !/^\d{10}$/.test(formData.identifier)) {
      newErrors.identifier = 'Please enter a valid email or 10-digit phone number';
    } else if (userType === 'pharmacy' && !formData.identifier.includes('@') && !/^[A-Za-z0-9]+$/.test(formData.identifier)) {
      newErrors.identifier = 'Please enter a valid email or Staff ID';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    
    try {
      const response = await authAPI.login({
        identifier: formData.identifier,
        password: formData.password,
        userType
      });

      if (response.error) {
        setErrors({ general: response.message || 'Login failed' });
      } else if (response.data) {
        // Store token and user data
        apiUtils.setToken(response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        // Store customer phone number for reminders (if user is a patient/customer)
        if (userType === 'user') {
          const user = response.data.user;
          if (user.phone) {
            localStorage.setItem('customerPhone', user.phone);
            console.log(`✅ Stored customer phone: ${user.phone}`);
          } else if (/^\d{10}$/.test(formData.identifier)) {
            // If phone was used as identifier, store it
            localStorage.setItem('customerPhone', formData.identifier);
            console.log(`✅ Stored customer phone from identifier: ${formData.identifier}`);
          }
        }
        
        onLogin(userType);
      }
    } catch (error) {
      setErrors({ general: 'An unexpected error occurred' });
    } finally {
      setIsLoading(false);
    }
  };

  const isPharmacy = userType === 'pharmacy';

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      <ResetPasswordModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        userType={userType}
      />
      <div className={`${
        isPharmacy 
          ? 'bg-gradient-to-r from-teal-500 to-teal-600' 
          : 'bg-gradient-to-r from-blue-500 to-blue-600'
      } px-6 py-8 text-white text-center`}>
        <div className={`${
          isPharmacy ? 'bg-teal-400' : 'bg-blue-400'
        } w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4`}>
          {isPharmacy ? <User className="h-8 w-8" /> : <Mail className="h-8 w-8" />}
        </div>
        <h2 className="text-2xl font-bold">
          {isPharmacy ? 'Pharmacy Portal' : 'Patient Portal'}
        </h2>
        <p className="mt-2 opacity-90">
          {isPharmacy 
            ? 'Access your pharmacy management system'
            : 'Find medicines and track your health'
          }
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div>
          <label htmlFor="identifier" className="block text-sm font-medium text-gray-700 mb-2">
            {isPharmacy ? 'Email or Staff ID' : 'Email or Phone Number'}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              {isPharmacy ? (
                <User className="h-5 w-5 text-gray-400" />
              ) : (
                <Phone className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <input
              type="text"
              id="identifier"
              name="identifier"
              value={formData.identifier}
              onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                errors.identifier 
                  ? 'border-red-300 focus:ring-red-200 focus:border-red-400' 
                  : `border-gray-300 ${
                      isPharmacy 
                        ? 'focus:ring-teal-200 focus:border-teal-400' 
                        : 'focus:ring-blue-200 focus:border-blue-400'
                    }`
              }`}
              placeholder={isPharmacy ? 'staff@pharmacy.com or STAFF001' : 'patient@email.com or 9876543210'}
            />
          </div>
          {errors.identifier && (
            <p className="mt-1 text-sm text-red-600">{errors.identifier}</p>
          )}
        </div>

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
              placeholder="Enter your password"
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

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="rememberMe"
              type="checkbox"
              checked={formData.rememberMe}
              onChange={handleInputChange}
              className={`h-4 w-4 rounded border-gray-300 text-${isPharmacy ? 'teal' : 'blue'}-600 focus:ring-${isPharmacy ? 'teal' : 'blue'}-500`}
            />
            <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
              Remember me
            </label>
          </div>
          <div className="text-sm">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(true)}
              className={`font-medium ${
                isPharmacy ? 'text-teal-600 hover:text-teal-500' : 'text-blue-600 hover:text-blue-500'
              }`}
            >
              Forgot password?
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-white font-medium ${
            isPharmacy 
              ? 'bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700' 
              : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
            isPharmacy ? 'focus:ring-teal-500' : 'focus:ring-blue-500'
          } disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02]`}
        >
          {isLoading ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Signing in...
            </div>
          ) : (
            'Sign In'
          )}
        </button>

        {/* General Error Display */}
        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-600 text-center">{errors.general}</p>
          </div>
        )}

        <div className="text-center">
          <p className="text-sm text-gray-600">
            {isPharmacy ? "Don't have a staff account? " : "Don't have an account? "}
            <button
              type="button"
              onClick={() => onRegister && onRegister()}
              className={`font-medium ${
                isPharmacy ? 'text-teal-600 hover:text-teal-500' : 'text-blue-600 hover:text-blue-500'
              }`}
            >
              {isPharmacy ? 'Create Account' : 'Sign up'}
            </button>
          </p>
        </div>
      </form>
    </div>
  );
}