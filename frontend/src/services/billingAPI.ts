import { apiCall } from './api';

export interface BillingItem {
  medicineId: string;
  quantity: number;
}

export interface CreateBillRequest {
  customerPhone: string;
  customerName?: string;
  medicines: BillingItem[];
  pharmacyId: string;
  paymentMethod?: 'cash' | 'card' | 'upi' | 'online';
  notes?: string;
}

export interface Bill {
  _id: string;
  billNumber: string;
  customerPhone: string;
  customerName: string;
  pharmacyId: string;
  pharmacyName: string;
  medicines: Array<{
    medicineId: string;
    name: string;
    genericName: string;
    quantity: number;
    unit: string;
    price: number;
    total: number;
    expiryDate: string;
  }>;
  subtotal: number;
  gst: number;
  totalAmount: number;
  paymentMethod: string;
  notes: string;
  status: string;
  smsStatus: string;
  smsMessageId?: string;
  smsError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  _id: string;
  billId: string;
  billNumber: string;
  customerPhone: string;
  customerName: string;
  pharmacyId: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export interface BillingStats {
  period: string;
  totalSales: number;
  totalBills: number;
  averageBillValue: number;
  topMedicines: Array<{
    _id: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Billing API functions
export const billingAPI = {
  // Create a new bill with SMS notification
  createBill: async (billData: CreateBillRequest): Promise<ApiResponse<{ bill: Bill; sms: any }>> => {
    try {
      const response = await apiCall<{ bill: Bill; sms: any }>('/billing', {
        method: 'POST',
        body: JSON.stringify(billData),
      });
      
      return {
        success: true,
        data: response.data,
        message: 'Bill created successfully with SMS notification'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create bill'
      };
    }
  },

  // Get all bills for a pharmacy
  getPharmacyBills: async (
    pharmacyId: string, 
    params?: {
      page?: number;
      limit?: number;
      status?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<ApiResponse<{ bills: Bill[]; pagination: any }>> => {
    try {
      const queryParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) queryParams.append(key, String(value));
        });
      }
      
      const response = await apiCall<{ bills: Bill[]; pagination: any }>(
        `/billing/pharmacy/${pharmacyId}?${queryParams}`
      );
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch bills'
      };
    }
  },

  // Get bill by ID
  getBill: async (billId: string): Promise<ApiResponse<{ bill: Bill }>> => {
    try {
      const response = await apiCall<{ bill: Bill }>(`/billing/${billId}`);
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch bill'
      };
    }
  },

  // Resend SMS receipt
  resendSMS: async (billId: string): Promise<ApiResponse<{ message: string; sms: any }>> => {
    try {
      const response = await apiCall<{ message: string; sms: any }>(`/billing/${billId}/resend-sms`, {
        method: 'POST',
      });
      
      return {
        success: true,
        data: response.data,
        message: 'SMS receipt resent successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to resend SMS'
      };
    }
  },

  // Get billing statistics
  getBillingStats: async (
    pharmacyId: string, 
    period: number = 30
  ): Promise<ApiResponse<BillingStats>> => {
    try {
      const response = await apiCall<BillingStats>(`/billing/pharmacy/${pharmacyId}/stats?period=${period}`);
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch billing statistics'
      };
    }
  }
};

// Utility functions for billing
export const billingUtils = {
  // Calculate GST (18%)
  calculateGST: (subtotal: number): number => {
    return Math.round(subtotal * 0.18 * 100) / 100;
  },

  // Calculate total amount
  calculateTotal: (subtotal: number): number => {
    const gst = billingUtils.calculateGST(subtotal);
    return Math.round((subtotal + gst) * 100) / 100;
  },

  // Format currency for display
  formatCurrency: (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  },

  // Validate phone number
  validatePhone: (phone: string): boolean => {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
  },

  // Generate bill preview
  generateBillPreview: (medicines: Array<{ name: string; price: number; quantity: number }>) => {
    const subtotal = medicines.reduce((sum, med) => sum + (med.price * med.quantity), 0);
    const gst = billingUtils.calculateGST(subtotal);
    const total = billingUtils.calculateTotal(subtotal);

    return {
      subtotal,
      gst,
      total,
      items: medicines.map(med => ({
        ...med,
        total: med.price * med.quantity
      }))
    };
  }
};
