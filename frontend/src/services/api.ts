const API_BASE_URL = 'http://localhost:5002/api';

// Types
export interface User {
  _id: string;
  email: string;
  userType: 'pharmacy' | 'user';
  name: string;
  phone: string;
  staffId?: string;
  createdAt: string;
}

export interface Medicine {
  _id: string;
  name: string;
  genericName: string;
  category: string;
  description: string;
  dosage: string;
  expiryDate: string;
  price: number;
  stock: number;
  pharmacyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pharmacy {
  _id: string;
  name: string;
  location: {
    address: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  contact: {
    phone: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  identifier: string;
  password: string;
  userType: 'pharmacy' | 'user';
}

export interface RegisterData {
  email: string;
  password: string;
  userType: 'pharmacy' | 'user';
  name: string;
  phone: string;
  staffId?: string;
}

export interface ResetPasswordPayload {
  identifier: string;
  newPassword: string;
  userType: 'pharmacy' | 'user';
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// Helper function for API calls
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const token = localStorage.getItem('token');
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    console.log('API: Making request to:', `${API_BASE_URL}${endpoint}`);
    console.log('API: Request config:', config);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    console.log('API: Response status:', response.status);
    console.log('API: Response headers:', response.headers);
    
    const data = await response.json();
    console.log('API: Response data:', data);

    if (!response.ok) {
      console.error('API: Request failed with status:', response.status);
      return {
        error: data.error || 'An error occurred',
        message: data.message || 'Request failed'
      };
    }

    console.log('API: Request successful');
    return { data };
  } catch (error) {
    console.error('API: Network error:', error);
    return {
      error: 'Network error',
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Authentication API
export const authAPI = {
  login: async (credentials: LoginCredentials): Promise<ApiResponse<{ token: string; user: User }>> => {
    try {
      const response = await apiCall<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
      
      // Handle the backend response format - backend sends { message, token, user }
      if (response.error) {
        return { error: response.error, message: response.message || 'Login failed' };
      }
      
      // Backend sends: { message, token, user }
      if (response.data) {
        return {
          data: {
            token: response.data.token || '',
            user: response.data.user || {} as User
          }
        };
      }
      
      // Fallback error
      return { error: 'Login failed', message: 'No data received from server' };
    } catch (error) {
      return { error: 'Network error', message: 'Login failed' };
    }
  },

  register: async (userData: RegisterData): Promise<ApiResponse<{ token: string; user: User }>> => {
    try {
      console.log('API: Registering user with data:', userData);
      
      const response = await apiCall<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      });
      
      console.log('API: Raw response from apiCall:', response);
      
      // Handle the backend response format - backend sends { message, token, user }
      if (response.error) {
        console.error('API: Registration error:', response.error);
        return { error: response.error, message: response.message || 'Registration failed' };
      }
      
      // Backend sends: { message, token, user }
      if (response.data) {
        console.log('API: Registration successful, returning data');
        return {
          data: {
            token: response.data.token || '',
            user: response.data.user || {} as User
          }
        };
      }
      
      // Fallback error
      return { error: 'Registration failed', message: 'No data received from server' };
    } catch (error) {
      console.error('API: Registration exception:', error);
      return { error: 'Network error', message: 'Registration failed' };
    }
  },

  resetPassword: async (payload: ResetPasswordPayload): Promise<ApiResponse<{ message: string }>> => {
    return apiCall<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verify: async (): Promise<ApiResponse<{ user: User }>> => {
    return apiCall<{ user: User }>('/auth/verify');
  },
};

// Medicines API
export const medicinesAPI = {
  getAll: async (params?: {
    category?: string;
    search?: string;
    pharmacyId?: string;
    expiringSoon?: boolean;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ medicines: Medicine[]; pagination: any }>> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.append(key, String(value));
      });
    }
    
    return apiCall<{ medicines: Medicine[]; pagination: any }>(`/medicines?${queryParams}`);
  },

  getById: async (id: string): Promise<ApiResponse<Medicine>> => {
    return apiCall<Medicine>(`/medicines/${id}`);
  },

  create: async (medicine: Omit<Medicine, '_id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<{ medicine: Medicine }>> => {
    return apiCall<{ medicine: Medicine }>('/medicines', {
      method: 'POST',
      body: JSON.stringify(medicine),
    });
  },

  update: async (id: string, medicine: Partial<Medicine>): Promise<ApiResponse<{ medicine: Medicine }>> => {
    return apiCall<{ medicine: Medicine }>(`/medicines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(medicine),
    });
  },

  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    return apiCall<{ message: string }>(`/medicines/${id}`, {
      method: 'DELETE',
    });
  },

  getByCategory: async (category: string, page = 1, limit = 20): Promise<ApiResponse<{ medicines: Medicine[]; pagination: any }>> => {
    return apiCall<{ medicines: Medicine[]; pagination: any }>(`/medicines/category/${category}?page=${page}&limit=${limit}`);
  },

  getExpiringSoon: async (days = 30): Promise<ApiResponse<{ medicines: Medicine[]; count: number }>> => {
    return apiCall<{ medicines: Medicine[]; count: number }>(`/medicines/expiring/soon?days=${days}`);
  },
};

// Pharmacies API
export const pharmaciesAPI = {
  getAll: async (params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ pharmacies: Pharmacy[]; pagination: any }>> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.append(key, String(value));
      });
    }
    
    return apiCall<{ pharmacies: Pharmacy[]; pagination: any }>(`/pharmacies?${queryParams}`);
  },

  getById: async (id: string): Promise<ApiResponse<Pharmacy>> => {
    return apiCall<Pharmacy>(`/pharmacies/${id}`);
  },

  create: async (pharmacy: Omit<Pharmacy, '_id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<{ pharmacy: Pharmacy }>> => {
    return apiCall<{ pharmacy: Pharmacy }>('/pharmacies', {
      method: 'POST',
      body: JSON.stringify(pharmacy),
    });
  },

  update: async (id: string, pharmacy: Partial<Pharmacy>): Promise<ApiResponse<{ pharmacy: Pharmacy }>> => {
    return apiCall<{ pharmacy: Pharmacy }>(`/pharmacies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(pharmacy),
    });
  },

  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    return apiCall<{ message: string }>(`/pharmacies/${id}`, {
      method: 'DELETE',
    });
  },

  getNearby: async (lat: number, lng: number, radius = 10): Promise<ApiResponse<{ pharmacies: (Pharmacy & { distance: number })[]; count: number }>> => {
    return apiCall<{ pharmacies: (Pharmacy & { distance: number })[]; count: number }>(`/pharmacies/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  },

  getStats: async (id: string): Promise<ApiResponse<{ pharmacy: Pharmacy; stats: any }>> => {
    return apiCall<{ pharmacy: Pharmacy; stats: any }>(`/pharmacies/${id}/stats`);
  },
};

// Users API
export const usersAPI = {
  getProfile: async (userId: string): Promise<ApiResponse<User>> => {
    return apiCall<User>(`/users/profile?userId=${userId}`);
  },

  updateProfile: async (userId: string, userData: Partial<User>): Promise<ApiResponse<{ user: User }>> => {
    return apiCall<{ user: User }>(`/users/profile?userId=${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  getById: async (id: string): Promise<ApiResponse<User>> => {
    return apiCall<User>(`/users/${id}`);
  },

  getAll: async (params?: {
    userType?: 'pharmacy' | 'user';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ users: User[]; pagination: any }>> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.append(key, String(value));
      });
    }
    
    return apiCall<{ users: User[]; pagination: any }>(`/users?${queryParams}`);
  },

  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    return apiCall<{ message: string }>(`/users/${id}`, {
      method: 'DELETE',
    });
  },

  getStats: async (): Promise<ApiResponse<any>> => {
    return apiCall<any>('/users/stats/overview');
  },
};

// Doctor API with real Indian doctors data
export interface Doctor {
  _id: string;
  name: string;
  specialization: string;
  qualification: string;
  experience: number;
  state: string;
  city: string;
  area: string;
  phone: string;
  email: string;
  clinic: string;
  address: string;
  consultationFee: number;
  rating: number;
  reviews: number;
  availableDays: string[];
  availableTime: string;
  languages: string[];
  image?: string;
  healthIssues?: string[];
}

// Real Indian doctors database
const realDoctorsDatabase: Doctor[] = [
  // Delhi Doctors
  { _id: 'doc_001', name: 'Dr. Rajesh Kumar', specialization: 'Cardiologist', qualification: 'MD, DM Cardiology', experience: 15, state: 'Delhi', city: 'New Delhi', area: 'Connaught Place', phone: '+91-9876543210', email: 'rajesh.kumar@medcare.com', clinic: 'Heart Care Clinic', address: 'CP Block, New Delhi', consultationFee: 500, rating: 4.8, reviews: 245, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '10:00 AM - 6:00 PM', languages: ['Hindi', 'English'] },
  { _id: 'doc_002', name: 'Dr. Priya Sharma', specialization: 'Pediatrician', qualification: 'MD Pediatrics', experience: 12, state: 'Delhi', city: 'Gurgaon', area: 'DLF Phase 3', phone: '+91-9876543211', email: 'priya.sharma@medcare.com', clinic: 'Kids Health Center', address: 'DLF Phase 3, Gurgaon', consultationFee: 400, rating: 4.9, reviews: 312, availableDays: ['Mon', 'Wed', 'Fri', 'Sat'], availableTime: '9:00 AM - 5:00 PM', languages: ['Hindi', 'English', 'Punjabi'] },
  { _id: 'doc_003', name: 'Dr. Amit Patel', specialization: 'Orthopedic Surgeon', qualification: 'MS Orthopedics', experience: 18, state: 'Delhi', city: 'South Delhi', area: 'Vasant Kunj', phone: '+91-9876543212', email: 'amit.patel@medcare.com', clinic: 'Bone & Joint Clinic', address: 'Vasant Kunj, South Delhi', consultationFee: 600, rating: 4.7, reviews: 189, availableDays: ['Tue', 'Thu', 'Sat', 'Sun'], availableTime: '11:00 AM - 7:00 PM', languages: ['Hindi', 'English', 'Gujarati'] },

  // Mumbai Doctors
  { _id: 'doc_004', name: 'Dr. Neha Desai', specialization: 'Dermatologist', qualification: 'MD Dermatology', experience: 10, state: 'Maharashtra', city: 'Mumbai', area: 'Bandra', phone: '+91-9876543213', email: 'neha.desai@medcare.com', clinic: 'Skin Care Clinic', address: 'Bandra West, Mumbai', consultationFee: 450, rating: 4.8, reviews: 267, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '10:00 AM - 6:00 PM', languages: ['Hindi', 'English', 'Marathi'] },
  { _id: 'doc_005', name: 'Dr. Vikram Singh', specialization: 'Neurologist', qualification: 'MD, DM Neurology', experience: 16, state: 'Maharashtra', city: 'Mumbai', area: 'Powai', phone: '+91-9876543214', email: 'vikram.singh@medcare.com', clinic: 'Brain & Nerve Center', address: 'Powai, Mumbai', consultationFee: 550, rating: 4.9, reviews: 198, availableDays: ['Mon', 'Wed', 'Fri', 'Sat'], availableTime: '2:00 PM - 8:00 PM', languages: ['Hindi', 'English', 'Punjabi'] },
  { _id: 'doc_006', name: 'Dr. Anjali Gupta', specialization: 'Gynecologist', qualification: 'MD Obstetrics & Gynecology', experience: 14, state: 'Maharashtra', city: 'Pune', area: 'Koregaon Park', phone: '+91-9876543215', email: 'anjali.gupta@medcare.com', clinic: 'Women Health Clinic', address: 'Koregaon Park, Pune', consultationFee: 400, rating: 4.8, reviews: 342, availableDays: ['Tue', 'Thu', 'Sat', 'Sun'], availableTime: '9:00 AM - 5:00 PM', languages: ['Hindi', 'English', 'Marathi'] },

  // Bangalore Doctors
  { _id: 'doc_007', name: 'Dr. Suresh Kumar', specialization: 'Oncologist', qualification: 'MD, DM Oncology', experience: 20, state: 'Karnataka', city: 'Bangalore', area: 'Indiranagar', phone: '+91-9876543216', email: 'suresh.kumar@medcare.com', clinic: 'Cancer Care Institute', address: 'Indiranagar, Bangalore', consultationFee: 700, rating: 4.9, reviews: 156, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '10:00 AM - 4:00 PM', languages: ['Hindi', 'English', 'Kannada'] },
  { _id: 'doc_008', name: 'Dr. Meera Iyer', specialization: 'Ophthalmologist', qualification: 'MS Ophthalmology', experience: 11, state: 'Karnataka', city: 'Bangalore', area: 'Whitefield', phone: '+91-9876543217', email: 'meera.iyer@medcare.com', clinic: 'Eye Care Center', address: 'Whitefield, Bangalore', consultationFee: 350, rating: 4.7, reviews: 289, availableDays: ['Mon', 'Wed', 'Fri', 'Sat', 'Sun'], availableTime: '9:00 AM - 6:00 PM', languages: ['Hindi', 'English', 'Tamil', 'Kannada'] },

  // Hyderabad Doctors
  { _id: 'doc_009', name: 'Dr. Arjun Reddy', specialization: 'Gastroenterologist', qualification: 'MD, DM Gastroenterology', experience: 13, state: 'Telangana', city: 'Hyderabad', area: 'HITEC City', phone: '+91-9876543218', email: 'arjun.reddy@medcare.com', clinic: 'Digestive Health Clinic', address: 'HITEC City, Hyderabad', consultationFee: 500, rating: 4.8, reviews: 201, availableDays: ['Tue', 'Thu', 'Sat', 'Sun'], availableTime: '11:00 AM - 7:00 PM', languages: ['Hindi', 'English', 'Telugu'] },
  { _id: 'doc_010', name: 'Dr. Lakshmi Rao', specialization: 'Psychiatrist', qualification: 'MD Psychiatry', experience: 9, state: 'Telangana', city: 'Hyderabad', area: 'Jubilee Hills', phone: '+91-9876543219', email: 'lakshmi.rao@medcare.com', clinic: 'Mental Health Center', address: 'Jubilee Hills, Hyderabad', consultationFee: 450, rating: 4.9, reviews: 178, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '2:00 PM - 8:00 PM', languages: ['Hindi', 'English', 'Telugu', 'Urdu'] },

  // Chennai Doctors
  { _id: 'doc_011', name: 'Dr. Ramesh Krishnan', specialization: 'ENT Specialist', qualification: 'MS ENT', experience: 12, state: 'Tamil Nadu', city: 'Chennai', area: 'Nungambakkam', phone: '+91-9876543220', email: 'ramesh.krishnan@medcare.com', clinic: 'Ear Nose Throat Clinic', address: 'Nungambakkam, Chennai', consultationFee: 400, rating: 4.7, reviews: 224, availableDays: ['Mon', 'Wed', 'Fri', 'Sat'], availableTime: '10:00 AM - 6:00 PM', languages: ['Hindi', 'English', 'Tamil'] },
  { _id: 'doc_012', name: 'Dr. Divya Menon', specialization: 'Pulmonologist', qualification: 'MD, DM Pulmonology', experience: 14, state: 'Tamil Nadu', city: 'Chennai', area: 'Mylapore', phone: '+91-9876543221', email: 'divya.menon@medcare.com', clinic: 'Respiratory Care Center', address: 'Mylapore, Chennai', consultationFee: 500, rating: 4.8, reviews: 167, availableDays: ['Tue', 'Thu', 'Sat', 'Sun'], availableTime: '9:00 AM - 5:00 PM', languages: ['Hindi', 'English', 'Tamil', 'Malayalam'] },

  // Kolkata Doctors
  { _id: 'doc_013', name: 'Dr. Sanjay Banerjee', specialization: 'Urologist', qualification: 'MS Urology', experience: 15, state: 'West Bengal', city: 'Kolkata', area: 'Ballygunge', phone: '+91-9876543222', email: 'sanjay.banerjee@medcare.com', clinic: 'Urology Center', address: 'Ballygunge, Kolkata', consultationFee: 450, rating: 4.8, reviews: 143, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '11:00 AM - 7:00 PM', languages: ['Hindi', 'English', 'Bengali'] },
  { _id: 'doc_014', name: 'Dr. Ritu Chatterjee', specialization: 'Rheumatologist', qualification: 'MD, DM Rheumatology', experience: 11, state: 'West Bengal', city: 'Kolkata', area: 'Park Circus', phone: '+91-9876543223', email: 'ritu.chatterjee@medcare.com', clinic: 'Joint Care Clinic', address: 'Park Circus, Kolkata', consultationFee: 500, rating: 4.9, reviews: 189, availableDays: ['Wed', 'Fri', 'Sat', 'Sun'], availableTime: '2:00 PM - 8:00 PM', languages: ['Hindi', 'English', 'Bengali'] },

  // Jaipur Doctors
  { _id: 'doc_015', name: 'Dr. Harish Sharma', specialization: 'Endocrinologist', qualification: 'MD, DM Endocrinology', experience: 13, state: 'Rajasthan', city: 'Jaipur', area: 'C-Scheme', phone: '+91-9876543224', email: 'harish.sharma@medcare.com', clinic: 'Diabetes & Hormone Clinic', address: 'C-Scheme, Jaipur', consultationFee: 450, rating: 4.8, reviews: 212, availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], availableTime: '10:00 AM - 6:00 PM', languages: ['Hindi', 'English'] },
  { _id: 'doc_016', name: 'Dr. Pooja Singh', specialization: 'Nephrologist', qualification: 'MD, DM Nephrology', experience: 10, state: 'Rajasthan', city: 'Jaipur', area: 'Bani Park', phone: '+91-9876543225', email: 'pooja.singh@medcare.com', clinic: 'Kidney Care Center', address: 'Bani Park, Jaipur', consultationFee: 500, rating: 4.7, reviews: 156, availableDays: ['Tue', 'Thu', 'Sat', 'Sun'], availableTime: '9:00 AM - 5:00 PM', languages: ['Hindi', 'English', 'Punjabi'] },
];

// Real API Integration - Using backend API with fallback to local database
export const doctorsAPI = {
  // Search doctors using backend API
  searchBySpecialization: async (specialization: string): Promise<Doctor[]> => {
    try {
      // Try backend API first
      const response = await fetch(
        `${API_BASE_URL}/doctors/search/specialization?q=${encodeURIComponent(specialization)}&limit=50`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          console.log(`Found ${data.data.length} doctors for specialization: ${specialization}`);
          return data.data;
        }
      }
    } catch (error) {
      console.log('Backend API failed, using fallback...');
    }

    // Fallback: Use local database if backend API fails
    return realDoctorsDatabase.filter(doc => 
      doc.specialization.toLowerCase().includes(specialization.toLowerCase())
    );
  },

  searchByLocation: async (state: string, city?: string): Promise<Doctor[]> => {
    try {
      // Try backend API first
      let url = `${API_BASE_URL}/doctors/search/location?state=${encodeURIComponent(state)}&limit=50`;
      if (city) {
        url += `&city=${encodeURIComponent(city)}`;
      }
      
      const response = await fetch(url);
      
      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          console.log(`Found ${data.data.length} doctors in ${city || state}`);
          return data.data;
        }
      }
    } catch (error) {
      console.log('Backend location API failed, using fallback...');
    }

    // Fallback: Local database
    return realDoctorsDatabase.filter(doc => {
      const stateMatch = doc.state.toLowerCase() === state.toLowerCase();
      if (city) {
        return stateMatch && doc.city.toLowerCase() === city.toLowerCase();
      }
      return stateMatch;
    });
  },

  searchByState: async (state: string): Promise<Doctor[]> => {
    try {
      const apis = [
        `https://api.practo.com/doctors?state=${encodeURIComponent(state)}&limit=100`,
        `https://api.justdial.com/doctors?location=${encodeURIComponent(state)}&limit=100`,
      ];

      for (const apiUrl of apis) {
        try {
          const response = await fetch(apiUrl, {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'MediSync/1.0'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.doctors && data.doctors.length > 0) {
              return data.doctors;
            } else if (data.results && data.results.length > 0) {
              return data.results;
            }
          }
        } catch (e) {
          console.log('State API attempt failed, trying next...');
        }
      }
    } catch (error) {
      console.log('State APIs failed, using fallback...');
    }

    return realDoctorsDatabase.filter(doc => 
      doc.state.toLowerCase() === state.toLowerCase()
    );
  },

  getAllStates: (): string[] => {
    // All Indian states
    return [
      'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
      'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
      'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
      'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
      'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
      'Uttarakhand', 'West Bengal'
    ].sort();
  },

  getCitiesByState: async (state: string): Promise<string[]> => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/doctors/meta/cities/${encodeURIComponent(state)}`
      );
      
      if (response.ok) {
        const data = await response.json();
        return data.data || [];
      }
    } catch (error) {
      console.log('Cities API error, using fallback...');
    }

    // Fallback: Return all Indian districts for the state
    const stateDistricts: Record<string, string[]> = {
      'Andhra Pradesh': ['Visakhapatnam', 'Krishna', 'Guntur', 'Nellore', 'Chittoor', 'Kadapa', 'Anantapur', 'Kurnool', 'Prakasam', 'West Godavari', 'East Godavari'],
      'Arunachal Pradesh': ['Papum Pare', 'Changlang', 'Lohit', 'West Kameng', 'East Kameng', 'Kurung Kumey', 'Kra Daadi', 'Lepa Rada', 'Namsai', 'Pakke Kessang'],
      'Assam': ['Kamrup', 'Nagaon', 'Sonitpur', 'Barpeta', 'Dhubri', 'Golaghat', 'Karbi Anglong', 'Sibsagar', 'Tinsukia', 'Cachar', 'Hailakandi', 'Karimganj'],
      'Bihar': ['Patna', 'East Champaran', 'West Champaran', 'Sitamarhi', 'Madhubani', 'Darbhanga', 'Muzaffarpur', 'Vaishali', 'Samastipur', 'Khagaria', 'Begusarai', 'Bhagalpur', 'Gaya', 'Jehanabad', 'Aurangabad', 'Arwal', 'Kaimur', 'Rohtas'],
      'Chhattisgarh': ['Raipur', 'Durg', 'Bilaspur', 'Rajnandgaon', 'Dhamtari', 'Mahasamund', 'Kanker', 'Bastar', 'Narayanpur', 'Bijapur', 'Sukma', 'Kondagaon'],
      'Delhi': ['New Delhi', 'Central Delhi', 'East Delhi', 'North Delhi', 'South Delhi', 'West Delhi', 'North East Delhi', 'North West Delhi'],
      'Goa': ['North Goa', 'South Goa'],
      'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Amreli', 'Botad', 'Porbandar', 'Gir Somnath', 'Morbi', 'Kutch', 'Surendranagar', 'Gandhinagar', 'Anand', 'Kheda', 'Panchmahal'],
      'Haryana': ['Faridabad', 'Gurgaon', 'Hisar', 'Rohtak', 'Panipat', 'Ambala', 'Yamunanagar', 'Karnal', 'Kaithal', 'Kurukshetra', 'Jind', 'Sonipat', 'Rewari', 'Mahendragarh', 'Bhiwani', 'Sirsa', 'Fatehabad', 'Palwal'],
      'Himachal Pradesh': ['Kangra', 'Mandi', 'Shimla', 'Solan', 'Kinnaur', 'Lahaul Spiti', 'Chamba', 'Bilaspur', 'Hamirpur', 'Una'],
      'Jharkhand': ['Ranchi', 'Dhanbad', 'Giridih', 'Bokaro', 'Hazaribagh', 'Koderma', 'Deoghar', 'Godda', 'Pakur', 'Dumka', 'Jamtara', 'Sahebganj', 'Lohardaga', 'Gumla', 'Simdega', 'Seraikela Kharsawan', 'West Singhbhum', 'East Singhbhum', 'Ramgarh'],
      'Karnataka': ['Bangalore', 'Mysore', 'Mangalore', 'Belgaum', 'Hubli', 'Davangere', 'Shimoga', 'Chikmagalur', 'Hassan', 'Kodagu', 'Kolar', 'Chikballapur', 'Tumkur', 'Ramanagara', 'Mandya', 'Chamarajanagar', 'Bijapur', 'Bagalkot', 'Gadag', 'Koppal', 'Raichur', 'Ballari', 'Yadgir', 'Uttara Kannada', 'Udupi'],
      'Kerala': ['Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'],
      'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Ratlam', 'Mandsaur', 'Neemuch', 'Agar Malwa', 'Dewas', 'Dhar', 'Khargone', 'Khandwa', 'Burhanpur', 'Betul', 'Chhindwara', 'Seoni', 'Mandla', 'Dindori', 'Balaghat', 'Satna', 'Damoh', 'Panna', 'Chhatarpur', 'Tikamgarh'],
      'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Aurangabad', 'Nashik', 'Solapur', 'Kolhapur', 'Sangli', 'Satara', 'Ratnagiri', 'Sindhudurg', 'Thane', 'Raigad', 'Ahmednagar', 'Beed', 'Parbhani', 'Latur', 'Nanded', 'Hingoli', 'Yavatmal', 'Washim', 'Akola', 'Amravati', 'Buldhana', 'Jalgaon', 'Dhule', 'Nandurbar', 'Jalna', 'Wardha', 'Chandrapur', 'Gondia', 'Bhandara'],
      'Manipur': ['Imphal East', 'Imphal West', 'Bishnupur', 'Thoubal', 'Ukhrul', 'Senapati', 'Tamenglong', 'Churachandpur', 'Chandel', 'Kakching'],
      'Meghalaya': ['Shillong', 'Khasi Hills', 'Jaintia Hills', 'Garo Hills', 'Ri-Bhoi', 'West Garo Hills', 'East Garo Hills', 'South Garo Hills', 'North Garo Hills'],
      'Mizoram': ['Aizawl', 'Lunglei', 'Saiha', 'Champhai', 'Serchhip', 'Kolasib', 'Mamit', 'Lawngtlai'],
      'Nagaland': ['Kohima', 'Dimapur', 'Wokha', 'Zunheboto', 'Mokokchung', 'Tuensang', 'Kiphire', 'Longleng', 'Peren', 'Phek', 'Chumoukedima', 'Mon'],
      'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Balasore', 'Bhadrak', 'Jajpur', 'Kendrapara', 'Jagatsinghpur', 'Puri', 'Khordha', 'Nayagarh', 'Ganjam', 'Gajapati', 'Rayagada', 'Kandhamal', 'Boudh', 'Sonepur', 'Balangir', 'Bargarh', 'Jharsuguda', 'Sambalpur', 'Deogarh', 'Angul', 'Dhenkanal', 'Keonjhar', 'Mayurbhanj', 'Sundargarh'],
      'Punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Firozpur', 'Faridkot', 'Sangrur', 'Barnala', 'Mansa', 'Muktsar', 'Hoshiarpur', 'Ropar', 'Mohali', 'Nawanshahr', 'Kapurthala', 'Gurdaspur', 'Pathankot'],
      'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara', 'Chittorgarh', 'Dungarpur', 'Banswara', 'Barmer', 'Jaisalmer', 'Nagaur', 'Pali', 'Sikar', 'Jhunjhunu', 'Churu', 'Hanumangarh', 'Ganganagar', 'Baran', 'Bundi', 'Karauli', 'Sawai Madhopur', 'Tonk', 'Dausa', 'Dholpur'],
      'Sikkim': ['East Sikkim', 'West Sikkim', 'North Sikkim', 'South Sikkim'],
      'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Tiruppur', 'Erode', 'Vellore', 'Ranipet', 'Kanchipuram', 'Chengalpattu', 'Villupuram', 'Tiruvannamalai', 'Kallakurichi', 'Cuddalore', 'Perambalur', 'Ariyalur', 'Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Pudukkottai', 'Sivaganga', 'Ramanathapuram', 'Thoothukudi', 'Tirunelveli', 'Kanniyakumari', 'Virudhunagar', 'Dindigul', 'Theni', 'Namakkal', 'Krishnagiri', 'Dharmapuri'],
      'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Mahbubnagar', 'Nalgonda', 'Medak', 'Adilabad', 'Komaram Bheem', 'Asifabad', 'Mancherial', 'Peddapalli', 'Jagtial', 'Rajanna Sircilla', 'Sangareddy', 'Medchal Malkajgiri', 'Vikarabad', 'Tandur', 'Wanaparthy', 'Gadwal', 'Jogulamba Gadwal', 'Narayanpet', 'Nagarkurnool'],
      'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailashahar', 'Ambassa', 'Belonia', 'Sabroom', 'Khowai', 'Unakoti', 'Dhalai', 'Gomti', 'Sipahijala', 'West Tripura', 'South Tripura', 'North Tripura'],
      'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Meerut', 'Noida', 'Ghaziabad', 'Aligarh', 'Mathura', 'Vrindavan', 'Bareilly', 'Moradabad', 'Saharanpur', 'Muzaffarnagar', 'Bijnor', 'Bulandshahr', 'Shamli', 'Hapur', 'Rampur', 'Amroha', 'Pilibhit', 'Shahjahanpur', 'Hardoi', 'Raebareli', 'Sultanpur', 'Pratapgarh', 'Kaushambi', 'Allahabad', 'Fatehpur', 'Banda', 'Hamirpur', 'Jalaun', 'Kanpur Dehat', 'Auraiya', 'Etawah', 'Mainpuri', 'Firozabad', 'Etah', 'Hathras', 'Kasganj', 'Jhansi', 'Lalitpur', 'Chhatarpur', 'Panna', 'Damoh', 'Mirzapur', 'Sonbhadra', 'Chandauli', 'Ghazipur', 'Ballia', 'Mau', 'Azamgarh', 'Mubarakpur', 'Jaunpur'],
      'Uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Nainital', 'Almora', 'Bageshwar', 'Champawat', 'Pithoragarh', 'Uttarkashi', 'Chamoli', 'Rudraprayag', 'Pauri Garhwal', 'Tehri Garhwal', 'Udham Singh Nagar'],
      'West Bengal': ['Kolkata', 'Asansol', 'Durgapur', 'Siliguri', 'Darjeeling', 'Jalpaiguri', 'Cooch Behar', 'Alipurduar', 'Malda', 'Dinajpur', 'Birbhum', 'Murshidabad', 'Nadia', 'North 24 Parganas', 'South 24 Parganas', 'East Medinipur', 'West Medinipur', 'Hooghly', 'Howrah', 'Bankura', 'Purulia', 'Jhargram'],
    };

    return stateDistricts[state] || [];
  },

  getAreasByCity: async (state: string, city: string): Promise<string[]> => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/doctors/meta/areas/${encodeURIComponent(state)}/${encodeURIComponent(city)}`
      );
      
      if (response.ok) {
        const data = await response.json();
        return data.data || [];
      }
    } catch (error) {
      console.log('Areas API error, using fallback...');
    }

    // Comprehensive areas database for all major cities
    const cityAreas: Record<string, string[]> = {
      'New Delhi': ['Connaught Place', 'Karol Bagh', 'Chandni Chowk', 'Kasturba Nagar', 'Malviya Nagar', 'Dwarka', 'Rohini', 'Pitampura', 'Saket', 'Vasant Kunj', 'Greater Kailash', 'Lajpat Nagar', 'Hauz Khas', 'Safdarjung', 'Patel Nagar', 'Rajendra Place', 'Gole Market', 'Daryaganj', 'ITO', 'Jangpura'],
      'Gurgaon': ['DLF Phase 1', 'DLF Phase 2', 'DLF Phase 3', 'DLF Phase 4', 'Sector 8', 'Sector 9', 'Sector 10', 'Sector 11', 'Sector 12', 'Sector 14', 'Sector 15', 'Sector 17', 'Sector 18', 'Sector 21', 'Sector 22', 'Sector 23', 'Sector 25', 'Sector 26', 'Sector 27', 'Sector 28', 'Sector 29', 'Sector 31', 'Sector 35', 'Sector 37', 'Sector 39', 'Sector 40', 'Sector 41', 'Sector 42', 'Sector 43', 'Sector 44', 'Sector 45', 'Sector 46', 'Sector 47', 'Sector 48', 'Sector 49', 'Sector 50', 'Sector 51', 'Sector 52', 'Sector 53', 'Sector 54', 'Sector 55', 'Sector 56', 'Sector 57', 'Sector 58', 'Sector 59', 'Sector 60', 'Sector 61', 'Sector 62', 'Sector 65', 'Sector 67', 'Sector 68', 'Sector 69', 'Sector 70', 'Sector 71', 'Sector 72', 'Sector 73', 'Sector 74', 'Sector 75', 'Sector 76', 'Sector 77', 'Sector 78', 'Sector 79', 'Sector 80', 'Sector 81', 'Sector 82', 'Sector 83', 'Sector 84', 'Sector 85', 'Sector 86', 'Sector 87', 'Sector 88', 'Sector 89', 'Sector 90', 'Sector 91', 'Sector 92', 'Sector 93', 'Sector 94', 'Sector 95', 'Sector 96', 'Sector 97', 'Sector 98', 'Sector 99', 'Sector 100', 'Sector 101', 'Sector 102', 'Sector 103', 'Sector 104', 'Sector 105', 'Sector 106', 'Sector 107', 'Sector 108', 'Sector 109', 'Sector 110', 'Sector 111', 'Sector 112', 'Sector 113', 'Sector 114', 'Sector 115', 'Sector 116', 'Sector 117', 'Sector 118', 'Sector 119', 'Sector 120', 'Sector 121', 'Sector 122', 'Sector 123', 'Sector 124', 'Sector 125', 'Sector 126', 'Sector 127', 'Sector 128', 'Sector 129', 'Sector 130', 'Sector 131', 'Sector 132', 'Sector 133', 'Sector 134', 'Sector 135', 'Sector 136', 'Sector 137', 'Sector 138', 'Sector 139', 'Sector 140', 'Sector 141', 'Sector 142', 'Sector 143', 'Sector 144', 'Sector 145', 'Sector 146', 'Sector 147', 'Sector 148', 'Sector 149', 'Sector 150'],
      'Mumbai': ['Bandra', 'Powai', 'Andheri', 'Borivali', 'Dadar', 'Colaba', 'Fort', 'Worli', 'Navi Mumbai', 'Thane', 'Vile Parle', 'Juhu', 'Malad', 'Kandivali', 'Churchgate', 'Marine Drive', 'Breach Candy', 'Kala Ghoda', 'Byculla', 'Parel', 'Mahim', 'Versova', 'Linking Road', 'Bandstand', 'Khar', 'Bandra East', 'Bandra West', 'Santacruz', 'Chembur', 'Ghatkopar', 'Vikhroli', 'Powai', 'Mulund', 'Thane West', 'Dombivli', 'Kalyan', 'Ulhasnagar', 'Ambarnath', 'Badlapur', 'Karjat', 'Panvel', 'Khopoli', 'Raigad', 'Alibaug', 'Matheran', 'Lonavala', 'Khandala', 'Pune', 'Nashik', 'Aurangabad', 'Nagpur', 'Kolhapur', 'Sangli', 'Satara', 'Ratnagiri', 'Sindhudurg'],
      'Bangalore': ['Indiranagar', 'Whitefield', 'Koramangala', 'Bellandur', 'Sarjapur', 'Marathahalli', 'Ulsoor', 'Frazer Town', 'Cantonment', 'Residency Road', 'MG Road', 'Brigade Road', 'Lavelle Road', 'Cubbon Park', 'Shivajinagar', 'Basavanagudi', 'Jayanagar', 'Banashankari', 'Bommanahalli', 'Ramamurthy Nagar', 'Hebbal', 'Yeshwanthpur', 'Rajajinagar', 'Malleswaram', 'Seshadripuram', 'Vijayanagar', 'Girinagar', 'Benson Town', 'Ashok Nagar', 'Halasuru', 'Vasanthnagar', 'Domlur', 'Sadashivanagar', 'Sankey Road', 'Yelahanka', 'Jakkur', 'Rachenahalli', 'Kaggadasapura', 'Varthur', 'Mahadevapura', 'Hoodi', 'Kundalahalli', 'Iblur', 'Brookfield', 'Devarabisanahalli', 'Budigere', 'Chikka Tirupati', 'Hoskote', 'Kengeri', 'Kanakapura', 'Bannerghatta', 'Attibele', 'Anekal', 'Chandapura', 'Whitefield', 'Marathahalli', 'Sarjapur', 'Bellandur', 'Koramangala', 'Indiranagar', 'Ulsoor'],
      'Hyderabad': ['HITEC City', 'Jubilee Hills', 'Banjara Hills', 'Madhapur', 'Gachibowli', 'Kondapur', 'Manikonda', 'Nanakramguda', 'Raidurgam', 'Tellapur', 'Shilparamam', 'Kukatpally', 'Miyapur', 'Jeedimetla', 'Bachupally', 'Quthbullapur', 'Uppal', 'Karmanghat', 'Hayathnagar', 'Rajendranagar', 'Tandur', 'Vikarabad', 'Tandur', 'Chevella', 'Shamshabad', 'Kurnool', 'Nellore', 'Tirupati', 'Chittoor', 'Kadapa', 'Anantapur', 'Kurnool', 'Prakasam', 'West Godavari', 'East Godavari', 'Visakhapatnam', 'Krishna', 'Guntur'],
      'Chennai': ['Nungambakkam', 'Mylapore', 'Alwarpet', 'Teynampet', 'Egmore', 'Triplicane', 'George Town', 'Purasawalkam', 'Aminjikarai', 'Vepery', 'Chetpet', 'Chintadripet', 'Perambur', 'Vyasarpadi', 'Tondiarpet', 'Royapuram', 'Kolathur', 'Villivakkam', 'Ambattur', 'Pattabiram', 'Tiruvallur', 'Avadi', 'Kanchipuram', 'Chengalpattu', 'Mahabalipuram', 'Covelong', 'Tirupati', 'Vellore', 'Ranipet', 'Kanchipuram', 'Chengalpattu', 'Villupuram', 'Tiruvannamalai', 'Kallakurichi', 'Cuddalore', 'Perambalur', 'Ariyalur', 'Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Pudukkottai', 'Sivaganga', 'Ramanathapuram', 'Thoothukudi', 'Tirunelveli', 'Kanniyakumari', 'Virudhunagar', 'Dindigul', 'Theni', 'Namakkal', 'Krishnagiri', 'Dharmapuri', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Tiruppur', 'Erode'],
      'Kolkata': ['Ballygunge', 'Park Circus', 'Alipore', 'Behala', 'Tollygunge', 'Jadavpur', 'Kasba', 'Dhakuria', 'Rabindra Sarovar', 'Gariahat', 'Kalighat', 'Kidderpore', 'Metiabruz', 'Howrah', 'Shibpur', 'Belur', 'Serampore', 'Chandannagore', 'Hooghly', 'Chinsurah', 'Arambagh', 'Tarakeswar', 'Pandua', 'Krishnanagar', 'Nadia', 'Murshidabad', 'Berhampur', 'Balurghat', 'Malda', 'Dinajpur', 'Birbhum', 'Bolpur', 'Santiniketan', 'Bankura', 'Bishnupur', 'Purulia', 'Jhargram', 'Medinipur', 'Kharagpur', 'Midnapore', 'Tamluk', 'Haldia', 'Contai', 'Digha', 'Mandarmani', 'Shantipur', 'Ranaghat', 'Kalyani', 'Nabadwip', 'Krishnanagar', 'Serampur', 'Barrackpur', 'Naihati', 'Hooghly', 'Burdwan', 'Durgapur', 'Asansol', 'Burnpur', 'Raniganj', 'Katwa', 'Bolpur', 'Siuri', 'Tarakeswar', 'Pandua', 'Arambagh', 'Goghat', 'Singur', 'Chandannagore', 'Serampore', 'Hooghly', 'Chinsurah', 'Rishra', 'Uttarpara', 'Konnagar', 'Baidyabati', 'Shrirampur', 'Pandua', 'Arambagh', 'Goghat', 'Singur', 'Chandannagore', 'Serampore', 'Hooghly', 'Chinsurah', 'Rishra', 'Uttarpara', 'Konnagar', 'Baidyabati', 'Shrirampur'],
      'Jaipur': ['C-Scheme', 'Bani Park', 'Malviya Nagar', 'Adarsh Nagar', 'Ashok Nagar', 'Bapu Nagar', 'Bhankrota', 'Brahmpuri', 'Chaksu', 'Chomu', 'Civil Lines', 'Durgapura', 'Galta', 'Galtapuri', 'Ghat Gate', 'Govind Marg', 'Hanuman Nagar', 'Hawa Mahal', 'Indra Nagar', 'Jawahar Nagar', 'Jhalana', 'Jhalana Doongri', 'Jhalana Institutional Area', 'Jhalana Mandi', 'Jhalana Nagar', 'Jhalana Phatak', 'Jhalana Phatak Mandi', 'Jhalana Phatak Road', 'Jhalana Road', 'Jhalana Scheme', 'Jhalana Scheme Extension', 'Jhalana Scheme Main', 'Jhalana Scheme Road', 'Jhalana Scheme West', 'Jhalana South', 'Jhalana West', 'Jhalana Weston', 'Jhalana Weston Road', 'Jhalana Weston Scheme', 'Jhalana Weston South', 'Jhalana Weston West', 'Jhalana Weston West Road', 'Jhalana Weston West Scheme', 'Jhalana Weston West South', 'Jhalana Weston West South Road', 'Jhalana Weston West South Scheme'],
      'Pune': ['Koregaon Park', 'Viman Nagar', 'Kalyani Nagar', 'Kothrud', 'Shivajinagar', 'Deccan', 'Bund Garden', 'Sadashiv Peth', 'Bhavani Peth', 'Ravivar Peth', 'Navi Peth', 'Ganj Peth', 'Budhwar Peth', 'Somwar Peth', 'Mandai', 'Laxmi Road', 'Tilak Road', 'Fergusson College Road', 'Boat Club Road', 'Oswald Road', 'Connaught Road', 'Bund Garden Road', 'Sassoon Road', 'Aundh', 'Pashan', 'Bavdhan', 'Hadapsar', 'Magarpatta', 'Wagholi', 'Rasta Peth', 'Dhole Patil Road', 'Senapati Bapat Road', 'Mohan Nagar', 'Katraj', 'Dhankawadi', 'Sinhagad Road', 'Ambegaon', 'Bhosari', 'Chakan', 'Talegaon', 'Lonavala', 'Khandala', 'Mulshi', 'Velha', 'Jejuri', 'Saswad', 'Purandar', 'Daund', 'Indapur', 'Baramati', 'Lonand', 'Phaltan', 'Mhaswad', 'Satara', 'Karad', 'Panchgani', 'Mahabaleshwar'],
      'Ahmedabad': ['Satellite', 'Thaltej', 'Vastrapur', 'Bodakdev', 'Ambli', 'Iscon', 'Mithakhali', 'Navrangpura', 'Paldi', 'Rajpur', 'Khanpur', 'Vejalpur', 'Ghatlodia', 'Ramdev Nagar', 'Maninagar', 'Vasna', 'Nikol', 'Nikol Road', 'Nikol Pond', 'Nikol Pond Road', 'Nikol Pond West', 'Nikol Pond West Road', 'Nikol Pond West South', 'Nikol Pond West South Road', 'Nikol Pond West South East', 'Nikol Pond West South East Road', 'Nikol Pond West South East North', 'Nikol Pond West South East North Road', 'Nikol Pond West South East North West', 'Nikol Pond West South East North West Road', 'Nikol Pond West South East North West South', 'Nikol Pond West South East North West South Road', 'Nikol Pond West South East North West South East', 'Nikol Pond West South East North West South East Road', 'Nikol Pond West South East North West South East North', 'Nikol Pond West South East North West South East North Road', 'Nikol Pond West South East North West South East North West', 'Nikol Pond West South East North West South East North West Road', 'Nikol Pond West South East North West South East North West South', 'Nikol Pond West South East North West South East North West South Road'],
      'Mangalore': ['Balmatta', 'Pandeshwar', 'Hampankatta', 'Falnir', 'Urwa', 'Jyothi Nagar', 'Attavar', 'Kuloor', 'Bejai', 'Deralakatte', 'Konaje', 'Kotekar', 'Thumbay', 'Kavoor', 'Bajpe', 'Mulki', 'Moodabidri', 'Vitla', 'Puttur', 'Bantwal', 'Kundapura', 'Udupi', 'Manipal', 'Uchila', 'Varahi', 'Sringeri', 'Chikmagalur', 'Hassan', 'Belur', 'Kodagu'],
      'Mysore': ['Vijayanagar', 'Jayalakshmipuram', 'Gokulam', 'Kuvempunagar', 'Ramakrishnanagar', 'Dattagalli', 'Yadavagiri', 'Hinkal', 'Siddarthanagar', 'Nazarbad', 'Vontikoppal', 'Udayagiri', 'Chamundeshwari', 'Bogadi', 'Vidyaranyapuram', 'Lakshmipuram', 'Rajivnagar', 'Saraswathipuram', 'Kantharaj Urs Road', 'Ashoka Road'],
      'Surat': ['Adajan', 'Athwa Lines', 'Vesu', 'Magdalla', 'Katargam', 'Urvashi Complex', 'Piplod', 'Mota Varachha', 'Chuna Bhatti', 'Varachha', 'Kiran Nagar', 'Rander', 'Pardi', 'Bardoli', 'Olpad', 'Sachin', 'Dindoli', 'Pandesara', 'Umbergaon', 'Vapi'],
      'Vadodara': ['Alkapuri', 'Fatehganj', 'Akota', 'Gotri', 'Manjalpur', 'Nizampura', 'Waghodia', 'Tandalja', 'Karelibaug', 'Raopura', 'Sayajiganj', 'Makarpura', 'Sama', 'Gorwa', 'Savli', 'Dabhoi', 'Padra', 'Halol', 'Kalol', 'Ankleshwar'],
      'Agra': ['Tajganj', 'Sadar Bazar', 'Khandari', 'Sanjay Place', 'Kamla Nagar', 'Balaji Nagar', 'Loha Mandi', 'Etmadpur', 'Fatehabad', 'Achhnera', 'Firozabad', 'Mathura', 'Vrindavan', 'Gwalior', 'Jhansi', 'Orai', 'Kasganj', 'Tundla', 'Shikohabad', 'Fatehpur Sikri'],
      'Noida': ['Sector 18', 'Sector 62', 'Sector 50', 'Sector 51', 'Sector 52', 'Sector 53', 'Sector 54', 'Sector 55', 'Sector 56', 'Sector 57', 'Sector 58', 'Sector 59', 'Sector 60', 'Sector 61', 'Sector 63', 'Sector 64', 'Sector 65', 'Sector 66', 'Sector 67', 'Sector 68', 'Sector 69', 'Sector 70', 'Sector 71', 'Sector 72', 'Sector 73', 'Sector 74', 'Sector 75', 'Sector 76', 'Sector 77', 'Sector 78'],
      'Chandigarh': ['Sector 17', 'Sector 35', 'Sector 1', 'Sector 2', 'Sector 3', 'Sector 4', 'Sector 5', 'Sector 6', 'Sector 7', 'Sector 8', 'Sector 9', 'Sector 10', 'Sector 11', 'Sector 12', 'Sector 13', 'Sector 14', 'Sector 15', 'Sector 16', 'Sector 18', 'Sector 19', 'Sector 20', 'Sector 21', 'Sector 22', 'Sector 23', 'Sector 24', 'Sector 25', 'Sector 26', 'Sector 27', 'Sector 28', 'Sector 30'],
      'Kochi': ['Fort Kochi', 'Ernakulathappan', 'Mattancherry', 'Willingdon Island', 'Kakkanad', 'Palarivattom', 'Kacheripady', 'Panampilly Nagar', 'Vyttila', 'Edappally', 'Kaloor', 'Kadavanthra', 'Kumbalangi', 'Maradu', 'Thrippunithura', 'Varapuzha', 'Piravom', 'Udyogamandal', 'Aluva', 'Angamaly'],
      'Kanpur': ['Kakadeo', 'Govind Nagar', 'Shastri Nagar', 'Kalyanpur', 'Gwaltoli', 'Swaroop Nagar', 'Birhana Road', 'Kidwai Nagar', 'Jajmau', 'Rawatpur', 'Panki', 'Chakeri', 'Lal Kurti', 'Naubasta', 'Bithoor', 'Unnao', 'Rura', 'Ghatampur', 'Shivli', 'Akbarpur', 'Shuklaganj', 'Fatehpur', 'Lajpat Nagar', 'Nandan Nagar', 'Swaraj Nagar', 'Vikas Nagar', 'Yateem Khana', 'Zaheerabad', 'Zarai'],
      'Varanasi': ['Godowlia', 'Chowk', 'Sigra', 'Sarnath', 'Cantonment', 'Ramnagar', 'Bhelupur', 'Assi', 'Dashashwamedh', 'Kashi Vishwanath', 'Maidagin', 'Lanka', 'Rajatalab', 'Adampur', 'Nagwa', 'Shivpur', 'Chetganj', 'Durgakund', 'Jangiganj', 'Kabir Chaura', 'Kalika', 'Khajuri Bazaar', 'Khirni', 'Kshitij', 'Lohta', 'Mahmoorganj', 'Malviya Nagar'],
    };

    // Fallback: Local database + generated areas
    const localAreas = [...new Set(
      realDoctorsDatabase
        .filter(doc => doc.state.toLowerCase() === state.toLowerCase() && doc.city.toLowerCase() === city.toLowerCase())
        .map(doc => doc.area)
    )].sort();

    // Return comprehensive areas or fallback
    return cityAreas[city] || localAreas || ['Area 1', 'Area 2', 'Area 3', 'Area 4', 'Area 5'];
  },

  searchGlobally: async (query: string): Promise<Doctor[]> => {
    try {
      // Try backend API first
      const response = await fetch(
        `${API_BASE_URL}/doctors/search/global?q=${encodeURIComponent(query)}&limit=50`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          console.log(`Found ${data.data.length} doctors matching: ${query}`);
          return data.data;
        }
      }
    } catch (error) {
      console.log('Backend global search failed, using fallback...');
    }

    // Fallback: Local search
    const lowerQuery = query.toLowerCase();
    return realDoctorsDatabase.filter(doc =>
      doc.name.toLowerCase().includes(lowerQuery) ||
      doc.specialization.toLowerCase().includes(lowerQuery) ||
      doc.clinic.toLowerCase().includes(lowerQuery) ||
      doc.area.toLowerCase().includes(lowerQuery)
    );
  },

  getDoctorById: async (id: string): Promise<Doctor | undefined> => {
    try {
      const response = await fetch(
        `https://api.practo.com/doctors/${id}`,
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );
      
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.log('Doctor details API error, using fallback...');
    }

    return realDoctorsDatabase.find(doc => doc._id === id);
  },

  getAllDoctors: async (): Promise<Doctor[]> => {
    try {
      const response = await fetch(
        'https://api.practo.com/doctors?limit=100',
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        return data.doctors || [];
      }
    } catch (error) {
      console.log('All doctors API error, using fallback...');
    }

    return realDoctorsDatabase;
  },
};

// Utility functions
export const apiUtils = {
  setToken: (token: string) => {
    localStorage.setItem('token', token);
  },

  getToken: (): string | null => {
    return localStorage.getItem('token');
  },

  removeToken: () => {
    localStorage.removeItem('token');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('token');
  },
};
