import React, { useState, useEffect, useRef } from 'react';
import { 
  Pill, 
  Users, 
  ShoppingCart, 
  Calendar, 
  Search, 
  Plus, 
  Phone,
  LogOut,
  Package,
  TrendingUp,
  AlertTriangle,
  Check
} from 'lucide-react';
import BillingSystem from './BillingSystem';

interface PharmacyDashboardProps {
  onLogout: () => void;
}

export default function PharmacyDashboard({ onLogout }: PharmacyDashboardProps) {
  const [activeTab, setActiveTab] = useState('billing');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [showAddMedicineModal, setShowAddMedicineModal] = useState(false);
  const [showEditMedicineModal, setShowEditMedicineModal] = useState(false);
  const [editingMedicineId, setEditingMedicineId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
  const [showStatsModal, setShowStatsModal] = useState<string | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [totalSalesAmount, setTotalSalesAmount] = useState(0);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [isLoadingBills, setIsLoadingBills] = useState(true);
  const fetchBillingDataRef = useRef<() => void>(() => {});
  const [newMedicine, setNewMedicine] = useState({
    name: '',
    manufacturer: '',
    mrp: '',
    stock: '',
    mfgDate: '',
    expDate: '',
    batchNo: ''
  });
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [customersView, setCustomersView] = useState<'recent' | 'all'>('recent');
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersPage, setCustomersPage] = useState(1);
  const [customersHasMore, setCustomersHasMore] = useState(false);
  const [selectedCustomerPhoneForAll, setSelectedCustomerPhoneForAll] = useState<string | null>(null);
  const [detailsModalBillId, setDetailsModalBillId] = useState<string | null>(null);
  const [detailsModalData, setDetailsModalData] = useState<any | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [portalModal, setPortalModal] = useState<{ title: string; message: string } | null>(null);

  // Fetch medicines from MongoDB on component mount
  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        console.log('📥 Fetching medicines from MongoDB...');
        const response = await fetch('http://localhost:5002/api/pharmacy/inventory/medicines');
        const data = await response.json();
        
        if (data.success && data.data && data.data.length > 0) {
          console.log('✅ Medicines loaded from MongoDB:', data.data.length);
          
          // Convert MongoDB format to local format
          const convertedMedicines = data.data.map((med: any, index: number) => ({
            id: index + 1,
            _id: med._id, // Store MongoDB _id for updates
            name: med.name,
            manufacturer: med.manufacturer,
            mrp: med.price,
            stock: med.stockQuantity,
            mfgDate: med.mfgDate || '2024-01-01',
            expDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split('T')[0] : '2026-12-31',
            batchNo: med.batchNo || 'N/A'
          }));
          
          setMedicines(convertedMedicines);
        } else {
          console.log('ℹ️ No medicines in MongoDB, using default medicines');
        }
      } catch (error: any) {
        console.warn('⚠️ Could not fetch medicines from MongoDB:', error?.message);
        console.log('ℹ️ Using default medicines');
      }
    };

    fetchMedicines();
  }, []);

  // Open bill details (global scope for JSX handlers)
  const openBillDetails = async (billId?: string) => {
    try {
      if (!billId) return;
      setDetailsLoading(true);
      setDetailsModalBillId(billId);
      const res = await fetch(`http://localhost:5002/api/billing/${billId}`);
      const data = await res.json();
      setDetailsModalData(data?.bill || null);
    } catch (e) {
      setDetailsModalData(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Auto-fetch customers when tab/view/phone changes
  useEffect(() => {
    if (activeTab !== 'customers') return;
    // Basic debounce when typeing phone
    const t = setTimeout(() => {
      fetchCustomers(1, true);
    }, 300);
    return () => clearTimeout(t);
  }, [activeTab, customersView, selectedCustomerPhoneForAll]);

  // Customers view fetcher (component scope)
  const fetchCustomers = async (page: number, reset: boolean = false) => {
    try {
      if (activeTab !== 'customers') return;
      setCustomersLoading(true);
      const limit = 10;
      let url = `http://localhost:5002/api/billing/customers?view=${customersView}&page=${page}&limit=${limit}`;
      if (customersView === 'all' && selectedCustomerPhoneForAll) {
        url += `&phone=${encodeURIComponent(selectedCustomerPhoneForAll)}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      const list = Array.isArray(data.data) ? data.data : [];
      if (reset) {
        setCustomersList(list);
      } else {
        setCustomersList(prev => [...prev, ...list]);
      }
      setCustomersHasMore(Boolean(data.hasMore));
      setCustomersPage(page);
    } catch (e) {
      setCustomersList([]);
      setCustomersHasMore(false);
    } finally {
      setCustomersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'customers') {
      fetchCustomers(1, true);
    }
  }, [activeTab, customersView, selectedCustomerPhoneForAll]);

  // Fetch real billing data from backend
  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        console.log('📥 Fetching real billing data from /api/billing/today-sales...');
        setIsLoadingBills(true);
        
        const response = await fetch('http://localhost:5002/api/billing/today-sales');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        console.log('📊 API Response:', data);
        console.log('📊 Bills count:', data.count);
        console.log('📊 Total sales:', data.totalSales);
        
        if (data.success && data.bills && data.bills.length > 0) {
          console.log('✅ Billing data loaded:', data.bills.length, 'bills');
          
          // Convert billing data to transaction format
          const transactions = data.bills.map((bill: any, index: number) => ({
            id: index + 1,
            customer: bill.customerPhone || 'Unknown',
            amount: bill.totalAmount || 0,
            time: bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A',
            status: 'completed'
          }));
          
          console.log('✅ Setting', transactions.length, 'transactions');
          setRecentTransactions(transactions);
          setTotalSalesAmount(data.totalSales || 0);
          setIsLoadingBills(false);
        } else {
          console.log('⚠️ No bills found in today-sales, trying recent-customers...');
          
          // Fallback to recent-customers endpoint
          try {
            const customersResponse = await fetch('http://localhost:5002/api/billing/recent-customers');
            const customersData = await customersResponse.json();
            
            console.log('👥 Recent customers response:', customersData);
            
            if (customersData.success && customersData.customers && customersData.customers.length > 0) {
              console.log('✅ Recent customers loaded:', customersData.customers.length);
              
              // Convert customers to transaction format
              const transactions = customersData.customers.map((customer: any) => ({
                id: customer.id,
                customer: customer.phone || 'Unknown',
                amount: customer.amount || 0,
                time: customer.time || 'N/A',
                status: 'completed'
              }));
              
              const totalSales = customersData.customers.reduce((sum: number, c: any) => sum + (c.amount || 0), 0);
              
              console.log('✅ Setting', transactions.length, 'transactions from customers');
              setRecentTransactions(transactions);
              setTotalSalesAmount(totalSales);
              setIsLoadingBills(false);
            } else {
              console.log('⚠️ No customers found');
              setRecentTransactions([]);
              setTotalSalesAmount(0);
              setIsLoadingBills(false);
            }
          } catch (fallbackError) {
            console.warn('⚠️ Fallback failed:', fallbackError);
            setRecentTransactions([]);
            setTotalSalesAmount(0);
            setIsLoadingBills(false);
          }
        }
      } catch (error: any) {
        console.warn('⚠️ Could not fetch billing data:', error?.message);
        setRecentTransactions([]);
        setTotalSalesAmount(0);
        setIsLoadingBills(false);
      }
    };

    // Store function in ref so it can be called from BillingSystem callback
    fetchBillingDataRef.current = fetchBillingData;
    
    // Fetch immediately
    console.log('🚀 Starting billing data fetch...');
    fetchBillingData();
    
    // Then every 3 seconds for real-time updates
    const interval = setInterval(fetchBillingData, 3000);
    
    return () => clearInterval(interval);
  }, []);

  const handleAddMedicine = async () => {
    if (newMedicine.name && newMedicine.mrp && newMedicine.stock) {
      try {
        // Validate expiry date
        if (!newMedicine.expDate) {
          alert('⚠️ Please enter an expiry date');
          return;
        }

        // Parse expiry date properly
        const expiryDate = new Date(newMedicine.expDate);
        if (isNaN(expiryDate.getTime())) {
          alert('⚠️ Invalid expiry date format');
          return;
        }

        // Try to save to backend MongoDB
        const backendPayload = {
          name: newMedicine.name,
          manufacturer: newMedicine.manufacturer || 'General',
          price: parseFloat(newMedicine.mrp),
          stockQuantity: parseInt(newMedicine.stock),
          expiryDate: expiryDate.toISOString(), // Convert to ISO string for proper Date parsing
          batchNo: newMedicine.batchNo || 'BATCH-' + Date.now(),
          dose: '1-1-1',
          category: 'General'
        };

        console.log('📤 Sending to backend:', backendPayload);
        console.log('📅 Expiry Date:', expiryDate);
        console.log('📅 Expiry Date ISO:', expiryDate.toISOString());

        const response = await fetch('http://localhost:5002/api/pharmacy/inventory/add-medicine', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(backendPayload)
        });

        const data = await response.json();
        console.log('📥 Backend response:', data);

        if (response.ok && data.success) {
          console.log('✅ Medicine saved to MongoDB:', data.medicineId);
          
          // Refresh medicines from MongoDB
          try {
            const refreshResponse = await fetch('http://localhost:5002/api/pharmacy/inventory/medicines');
            const refreshData = await refreshResponse.json();
            
            if (refreshData.success && refreshData.data) {
              const convertedMedicines = refreshData.data.map((med: any, index: number) => ({
                id: index + 1,
                _id: med._id, // Store MongoDB _id for updates
                name: med.name,
                manufacturer: med.manufacturer,
                mrp: med.price,
                stock: med.stockQuantity,
                mfgDate: med.mfgDate || '2024-01-01',
                expDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split('T')[0] : '2026-12-31',
                batchNo: med.batchNo || 'N/A'
              }));
              
              setMedicines(convertedMedicines);
              console.log('🔄 Medicines refreshed from MongoDB:', convertedMedicines.length);
            }
          } catch (refreshError) {
            console.warn('⚠️ Could not refresh medicines:', refreshError);
          }
        } else {
          console.warn('⚠️ Backend error:', data.error || 'Unknown error');
        }
      } catch (error: any) {
        console.error('❌ Backend error:', error?.message || 'Unknown error');
      }

      const addedMedicineName = newMedicine.name.trim() || 'Medicine';
      const addedMedicineStock = newMedicine.stock || '0';

      setNewMedicine({
        name: '',
        manufacturer: '',
        mrp: '',
        stock: '',
        mfgDate: '',
        expDate: '',
        batchNo: ''
      });
      setShowAddMedicineModal(false);
      setPortalModal({
        title: 'Medicine added successfully',
        message: `${addedMedicineName} has been added to your inventory with ${addedMedicineStock} units.`
      });
    } else {
      alert('⚠️ Please fill: Medicine Name, Price, and Stock');
    }
  };

  const handleEditMedicine = (medicine: any) => {
    setEditingMedicineId(medicine.id);
    setNewMedicine({
      name: medicine.name,
      manufacturer: medicine.manufacturer,
      mrp: medicine.mrp.toString(),
      stock: medicine.stock.toString(),
      mfgDate: medicine.mfgDate,
      expDate: medicine.expDate,
      batchNo: medicine.batchNo
    });
    setShowEditMedicineModal(true);
  };

  const handleSaveEditMedicine = async () => {
    if (newMedicine.name && newMedicine.manufacturer && newMedicine.mrp && newMedicine.stock) {
      try {
        // Validate expiry date
        if (!newMedicine.expDate) {
          alert('⚠️ Please enter an expiry date');
          return;
        }

        // Parse expiry date properly
        const expiryDate = new Date(newMedicine.expDate);
        if (isNaN(expiryDate.getTime())) {
          alert('⚠️ Invalid expiry date format');
          return;
        }

        // Find the medicine ID from the medicines list
        const medicineToUpdate = medicines.find(m => m.id === editingMedicineId);
        if (!medicineToUpdate) {
          alert('⚠️ Medicine not found');
          return;
        }

        // Get the MongoDB _id from the medicine
        const mongoId = medicineToUpdate._id || medicineToUpdate.id;

        console.log(`📝 Updating medicine: ${mongoId}`);
        console.log(`📅 New expiry date: ${expiryDate.toISOString()}`);

        // Update in backend with FULL medicine data
        const response = await fetch(`http://localhost:5002/api/pharmacy/inventory/update-medicine/${mongoId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: newMedicine.name,
            manufacturer: newMedicine.manufacturer,
            price: parseFloat(newMedicine.mrp),
            stockQuantity: parseInt(newMedicine.stock),
            expiryDate: expiryDate.toISOString(),
            batchNo: newMedicine.batchNo || 'N/A',
            dose: '1-1-1',
            category: 'General'
          })
        });

        const data = await response.json();
        console.log(`📥 Backend response:`, data);

        if (response.ok && data.success) {
          console.log(`✅ Medicine updated successfully`);
          
          // Refresh medicines from MongoDB
          try {
            const refreshResponse = await fetch('http://localhost:5002/api/pharmacy/inventory/medicines');
            const refreshData = await refreshResponse.json();
            
            if (refreshData.success && refreshData.data) {
              const convertedMedicines = refreshData.data.map((med: any, index: number) => ({
                id: index + 1,
                _id: med._id,
                name: med.name,
                manufacturer: med.manufacturer,
                mrp: med.price,
                stock: med.stockQuantity,
                mfgDate: med.mfgDate || '2024-01-01',
                expDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split('T')[0] : '2026-12-31',
                batchNo: med.batchNo || 'N/A'
              }));
              
              setMedicines(convertedMedicines);
              console.log(`🔄 Medicines refreshed from MongoDB:`, convertedMedicines.length);
            }
          } catch (refreshError) {
            console.warn('⚠️ Could not refresh medicines:', refreshError);
          }

          setNewMedicine({
            name: '',
            manufacturer: '',
            mrp: '',
            stock: '',
            mfgDate: '',
            expDate: '',
            batchNo: ''
          });
          setShowEditMedicineModal(false);
          setEditingMedicineId(null);
          alert('✅ Medicine updated successfully!');
        } else {
          console.warn('⚠️ Backend error:', data.error || 'Unknown error');
          alert(`⚠️ Error: ${data.error || 'Failed to update medicine'}`);
        }
      } catch (error: any) {
        console.error('❌ Backend error:', error?.message || 'Unknown error');
        alert(`❌ Error: ${error?.message || 'Failed to update medicine'}`);
      }
    } else {
      alert('⚠️ Please fill all required fields');
    }
  };

  const handleDeleteMedicine = async (medicineId: number) => {
    const medicineToDelete = medicines.find(med => med.id === medicineId);

    if (!medicineToDelete) {
      setShowDeleteConfirm(null);
      return;
    }

    const mongoId = medicineToDelete._id || medicineToDelete.id;

    try {
      const response = await fetch(`http://localhost:5002/api/pharmacy/inventory/delete-medicine/${mongoId}`, {
        method: 'DELETE'
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || (data && data.success === false)) {
        throw new Error(data?.error || 'Failed to delete medicine');
      }

      setMedicines(prev => prev.filter(med => med.id !== medicineId));

      try {
        const refreshResponse = await fetch('http://localhost:5002/api/pharmacy/inventory/medicines');
        const refreshData = await refreshResponse.json();

        if (refreshResponse.ok && refreshData.success && refreshData.data) {
          const convertedMedicines = refreshData.data.map((med: any, index: number) => ({
            id: index + 1,
            _id: med._id,
            name: med.name,
            manufacturer: med.manufacturer,
            mrp: med.price,
            stock: med.stockQuantity,
            mfgDate: med.mfgDate || '2024-01-01',
            expDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split('T')[0] : '2026-12-31',
            batchNo: med.batchNo || 'N/A'
          }));

          setMedicines(convertedMedicines);
        }
      } catch (refreshError) {
        console.warn('⚠️ Could not refresh medicines after deletion:', refreshError);
      }

      alert('✅ Medicine deleted successfully!');
    } catch (error: any) {
      console.error('❌ Failed to delete medicine:', error);
      alert(error?.message || 'Failed to delete medicine. Please try again.');
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const handleSendCustomerAlerts = async (medicineName: string) => {
    try {
      const res = await fetch('http://localhost:5002/api/patient-reminders/add-expiry-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicineName })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        const created = Number(data.created || 0);
        setPortalModal({
          title: 'Added to Patient Portal',
          message: created > 0
            ? `Expiry alert for ${medicineName} is now visible to ${created} patient${created === 1 ? '' : 's'} in their portal.`
            : `No matching patients found for ${medicineName}.`
        });
      } else {
        setPortalModal({
          title: 'Could not add to Patient Portal',
          message: data?.error || 'Please try again.'
        });
      }
    } catch (e: any) {
      setPortalModal({
        title: 'Network error',
        message: e?.message || 'Failed to reach server.'
      });
    }
  };

  const toggleCustomerHistory = (transactionId: number) => {
    setExpandedCustomerId((prev) => (prev === transactionId ? null : transactionId));
  };

  const getCustomerHistory = (transaction: any) => {
    if (transaction.history && transaction.history.length > 0) {
      return transaction.history;
    }

    const today = new Date();
    return [
      {
        id: `${transaction.id}-latest`,
        date: today.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        time: transaction.time || today.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        amount: transaction.amount,
        status: transaction.status || 'completed'
      }
    ];
  };

  const expiringMedicines = medicines.filter(med => {
    const expDate = new Date(med.expDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
    return daysUntilExpiry <= 180; // 6 months
  });

  // Calculate real statistics
  const totalMedicinesCount = medicines.length;
  const lowStockMedicines = medicines.filter(med => med.stock < 50);
  const lowStockCount = lowStockMedicines.length;
  const expiringCount = expiringMedicines.length;

  const handleBilling = () => {
    if (selectedMedicine && customerPhone) {
      // Simulate billing process
      alert(`Bill generated for ${customerPhone}\nMedicine: ${selectedMedicine.name}\nAmount: ₹${selectedMedicine.mrp}\nNotification sent to customer with expiry date: ${selectedMedicine.expDate}`);
      setSelectedMedicine(null);
      setCustomerPhone('');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-teal-500 to-teal-600 p-2 rounded-lg">
                <Pill className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">MediSync Pharmacy</h1>
                <p className="text-sm text-gray-600">Staff Portal</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <button 
            onClick={() => setShowStatsModal('sales')}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-green-200 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today's Sales</p>
                <p className="text-2xl font-bold text-gray-900">₹{totalSalesAmount.toFixed(2)}</p>
                <p className="text-sm text-green-600">From {recentTransactions.length} transactions</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </button>

          <button 
            onClick={() => setShowStatsModal('medicines')}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Medicines</p>
                <p className="text-2xl font-bold text-gray-900">{totalMedicinesCount}</p>
                <p className="text-sm text-gray-500">In inventory</p>
              </div>
              <Package className="h-8 w-8 text-blue-500" />
            </div>
          </button>

          <button 
            onClick={() => setShowStatsModal('lowstock')}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-amber-200 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
                <p className="text-2xl font-bold text-gray-900">{lowStockCount}</p>
                <p className="text-sm text-amber-600">Needs restocking</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-500" />
            </div>
          </button>

          <button 
            onClick={() => setShowStatsModal('expiring')}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-red-200 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
                <p className="text-2xl font-bold text-gray-900">{expiringCount}</p>
                <p className="text-sm text-red-600">Within 6 months</p>
              </div>
              <Calendar className="h-8 w-8 text-red-500" />
            </div>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {[
                { id: 'billing', name: 'Billing', icon: ShoppingCart },
                { id: 'inventory', name: 'Inventory', icon: Package },
                { id: 'customers', name: 'Customers', icon: Users },
                { id: 'expiry', name: 'Expiry Alerts', icon: AlertTriangle }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-teal-500 text-teal-600'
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
            {activeTab === 'billing' && (
              <BillingSystem 
                pharmacyId="default-pharmacy" 
                pharmacyName="MediSync Pharmacy"
                onBillCreated={() => {
                  console.log('🔄 Bill created! Refreshing sales data...');
                  fetchBillingDataRef.current();
                }}
              />
            )}

      {portalModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="bg-teal-100 p-2 rounded-lg"><Check className="h-5 w-5 text-teal-600" /></div>
              <h3 className="text-lg font-semibold text-gray-900">{portalModal.title}</h3>
            </div>
            <p className="text-sm text-gray-700 mb-4">{portalModal.message}</p>
            <button
              onClick={() => setPortalModal(null)}
              className="w-full px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
            >Close</button>
          </div>
        </div>
      )}

      {/* Bill Details Modal */}
      {detailsModalBillId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-lg w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Bill Details</h2>
            {detailsLoading ? (
              <p className="text-gray-600">Loading…</p>
            ) : detailsModalData ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Bill Number</span>
                  <span className="font-medium">{detailsModalData.billNumber}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Customer Phone</span>
                  <span className="font-medium">{detailsModalData.customerPhone}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Amount</span>
                  <span className="font-medium">₹{Number(detailsModalData.totalAmount || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Status</span>
                  <span className="font-medium">{detailsModalData.status || 'completed'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Created At</span>
                  <span className="font-medium">{detailsModalData.createdAt ? new Date(detailsModalData.createdAt).toLocaleString('en-IN', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                </div>
                {detailsModalData.updatedAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Updated At</span>
                    <span className="font-medium">{new Date(detailsModalData.updatedAt).toLocaleString('en-IN', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
                <div className="mt-3">
                  <p className="text-sm font-semibold text-gray-800 mb-2">Items</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(detailsModalData.medicines || []).map((m: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm bg-gray-50 p-2 rounded">
                        <span className="text-gray-700">{m.name} × {m.quantity}</span>
                        <span className="font-medium">₹{Number(m.total || 0).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-red-600">Failed to load details</p>
            )}
            <button
              onClick={() => { setDetailsModalBillId(null); setDetailsModalData(null); }}
              className="mt-5 w-full px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
            >Close</button>
          </div>
        </div>
      )}

            {activeTab === 'inventory' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Inventory Management</h3>
                  <button 
                    onClick={() => setShowAddMedicineModal(true)}
                    className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
                  >
                    <Plus className="h-5 w-5" />
                    <span>Add Medicine</span>
                  </button>
                </div>

                <div className="bg-white rounded-lg border border-gray-200">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Medicine Name</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Manufacturer</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Stock</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Price</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Expiry Date</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {medicines.map(medicine => (
                        <tr key={medicine.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm text-gray-900 font-medium">{medicine.name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{medicine.manufacturer}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                              medicine.stock < 50 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                            }`}>
                              {medicine.stock} units
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">₹{medicine.mrp.toFixed(2)}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{medicine.expDate}</td>
                          <td className="px-6 py-4 text-sm space-x-3">
                            <button 
                              onClick={() => handleEditMedicine(medicine)}
                              className="text-teal-600 hover:text-teal-700 font-medium hover:underline transition-colors"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => setShowDeleteConfirm(medicine.id)}
                              className="text-red-600 hover:text-red-700 font-medium hover:underline transition-colors"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'customers' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">
                    {customersView === 'recent' ? 'Recent Customers' : 'All History'}
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="flex rounded-lg border border-gray-300 overflow-hidden">
                      <button
                        onClick={() => setCustomersView('recent')}
                        className={`${customersView === 'recent' ? 'bg-teal-600 text-white' : 'bg-white text-gray-700'} px-3 py-2 text-sm font-medium`}
                      >Recent</button>
                      <button
                        onClick={() => setCustomersView('all')}
                        className={`${customersView === 'all' ? 'bg-teal-600 text-white' : 'bg-white text-gray-700'} px-3 py-2 text-sm font-medium border-l border-gray-300`}
                      >All</button>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="text"
                        placeholder={customersView === 'all' ? 'Enter phone to view history…' : 'Search customer...'}
                        value={customersView === 'all' ? (selectedCustomerPhoneForAll || '') : searchTerm}
                        onChange={(e) => {
                          if (customersView === 'all') {
                            setSelectedCustomerPhoneForAll(e.target.value);
                          } else {
                            setSearchTerm(e.target.value);
                          }
                        }}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Recent: Group into Today and Yesterday; All: show linear transaction history */}
                {customersView === 'recent' ? (
                  (() => {
                    const todayStr = new Date().toLocaleDateString('en-IN');
                    const yDate = new Date();
                    yDate.setDate(yDate.getDate() - 1);
                    const yesterdayStr = yDate.toLocaleDateString('en-IN');
                    const todayList = customersList.filter((i) => i.date === todayStr);
                    const yesterdayList = customersList.filter((i) => i.date === yesterdayStr);
                    const renderCard = (item: any) => {
                      const id = item.id;
                      const displayPhone = item.phone || item.customer || item.name || 'Customer';
                      const displayTime = item.time || '';
                      const displayAmount = Number(item.amount || 0);
                      const displayStatus = (item.status || 'completed').toString().toLowerCase();
                      return (
                        <div key={id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div className="bg-teal-100 p-3 rounded-full">
                                <Phone className="h-5 w-5 text-teal-600" />
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{displayPhone}</p>
                                <p className="text-sm text-gray-600">{displayTime}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-gray-900">₹{displayAmount.toFixed(2)}</p>
                              <span className={`text-sm font-medium ${displayStatus === 'completed' ? 'text-green-600' : 'text-amber-600'}`}>
                                {displayStatus === 'completed' ? '✓ Completed' : '⏳ Pending'}
                              </span>
                              <div className="mt-2">
                                <button
                                  onClick={() => openBillDetails(item.billId)}
                                  className="text-xs text-teal-700 hover:text-teal-800 font-medium underline"
                                >View Details</button>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => toggleCustomerHistory(id)}
                            className="mt-3 w-full text-sm text-teal-600 hover:text-teal-700 font-medium hover:underline transition-colors text-left"
                          >
                            {expandedCustomerId === id ? 'Hide History' : 'View History'}
                          </button>
                          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedCustomerId === id ? 'max-h-96 mt-4' : 'max-h-0'}`}>
                            {expandedCustomerId === id && (
                              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                <p className="text-sm font-semibold text-gray-800">Transaction History</p>
                                <div className="mt-3 space-y-3">
                                  {getCustomerHistory(item).map((entry: any) => {
                                    const statusLabel = (entry.status || 'pending').toString().toLowerCase();
                                    const isCompleted = statusLabel === 'completed';
                                    const amt = Number(entry.amount || 0);
                                    return (
                                      <div key={entry.id} className="flex items-center justify-between rounded-lg border border-gray-100 bg-white px-4 py-3">
                                        <div>
                                          <p className="text-sm font-medium text-gray-900">{entry.date}</p>
                                          <p className="text-xs text-gray-500">{entry.time}</p>
                                        </div>
                                        <div className="text-right">
                                          <p className="font-semibold text-gray-900">₹{amt.toFixed(2)}</p>
                                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${isCompleted ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                            {isCompleted ? 'Completed' : entry.status || 'Pending'}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    };
                    return (
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-3">Today</h4>
                          <div className="grid gap-4">
                            {todayList.map(renderCard)}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-3">Yesterday</h4>
                          <div className="grid gap-4">
                            {yesterdayList.map(renderCard)}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-gray-700">Transaction History{selectedCustomerPhoneForAll ? ` • ${selectedCustomerPhoneForAll}` : ''}</h4>
                    <div className="grid gap-4">
                      {customersList.map(item => {
                        const id = item.id;
                        const displayPhone = item.phone || item.customer || item.name || 'Customer';
                        const displayTime = item.time || '';
                        const displayAmount = Number(item.amount || 0);
                        const displayStatus = (item.status || 'completed').toString().toLowerCase();
                        return (
                          <div key={id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className="bg-teal-100 p-3 rounded-full">
                                  <Phone className="h-5 w-5 text-teal-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">{displayPhone}</p>
                                  <p className="text-sm text-gray-600">{displayTime}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-medium text-gray-900">₹{displayAmount.toFixed(2)}</p>
                                <span className={`text-sm font-medium ${displayStatus === 'completed' ? 'text-green-600' : 'text-amber-600'}`}>
                                  {displayStatus === 'completed' ? '✓ Completed' : '⏳ Pending'}
                                </span>
                                <div className="mt-2">
                                  <button
                                    onClick={() => openBillDetails(item.billId)}
                                    className="text-xs text-teal-700 hover:text-teal-800 font-medium underline"
                                  >View Details</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {customersHasMore && (
                  <div className="pt-2">
                    <button
                      onClick={() => fetchCustomers(customersPage + 1)}
                      className="w-full bg-white border border-gray-300 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >Load More</button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'expiry' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Expiry Alerts</h3>
                  <span className="bg-red-100 text-red-800 text-sm font-medium px-3 py-1 rounded-full">
                    {expiringMedicines.length} items expiring soon
                  </span>
                </div>

                <div className="grid gap-4">
                  {expiringMedicines.map(medicine => {
                    const expDate = new Date(medicine.expDate);
                    const today = new Date();
                    const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
                    
                    return (
                      <div key={medicine.id} className="border-l-4 border-red-400 bg-red-50 p-4 rounded-r-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-gray-900">{medicine.name}</h4>
                            <p className="text-sm text-gray-600">{medicine.manufacturer}</p>
                            <p className="text-sm text-red-700">
                              Expires in {daysUntilExpiry} days ({medicine.expDate})
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Stock: {medicine.stock}</p>
                            <p className="text-sm text-gray-600">Batch: {medicine.batchNo}</p>
                            <button 
                              onClick={() => handleSendCustomerAlerts(medicine.name)}
                              className="mt-2 text-sm text-teal-600 hover:text-teal-700 font-medium hover:underline transition-colors"
                            >
                              Add to Patient Portal
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Details Modal */}
      {showStatsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto">
            {showStatsModal === 'sales' && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Today's Sales Details</h2>
                <div className="space-y-4">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Total Sales Amount</p>
                    <p className="text-3xl font-bold text-green-600">₹{totalSalesAmount.toFixed(2)}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Number of Transactions</p>
                    <p className="text-2xl font-bold text-gray-900">{recentTransactions.length}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">Transaction Breakdown:</p>
                    {recentTransactions.map((trans, idx) => (
                      <div key={idx} className="flex justify-between p-2 bg-gray-50 rounded">
                        <span>{trans.customer}</span>
                        <span className="font-medium">₹{trans.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            
            {showStatsModal === 'medicines' && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Total Medicines</h2>
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Total Count</p>
                    <p className="text-3xl font-bold text-blue-600">{totalMedicinesCount}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">All Medicines:</p>
                    {medicines.map((med, idx) => (
                      <div key={idx} className="flex justify-between p-2 bg-gray-50 rounded">
                        <span>{med.name}</span>
                        <span className="text-sm text-gray-600">{med.stock} units</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            
            {showStatsModal === 'lowstock' && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Low Stock Items</h2>
                <div className="space-y-4">
                  <div className="bg-amber-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Items Below 50 Units</p>
                    <p className="text-3xl font-bold text-amber-600">{lowStockCount}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">Low Stock Medicines:</p>
                    {lowStockMedicines.length > 0 ? (
                      lowStockMedicines.map((med, idx) => (
                        <div key={idx} className="flex justify-between p-2 bg-red-50 rounded border border-red-200">
                          <span className="font-medium">{med.name}</span>
                          <span className="text-red-600 font-bold">{med.stock} units</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-600">No low stock items</p>
                    )}
                  </div>
                </div>
              </>
            )}
            
            {showStatsModal === 'expiring' && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Expiring Soon</h2>
                <div className="space-y-4">
                  <div className="bg-red-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Expiring Within 6 Months</p>
                    <p className="text-3xl font-bold text-red-600">{expiringCount}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">Expiring Medicines:</p>
                    {expiringMedicines.length > 0 ? (
                      expiringMedicines.map((med, idx) => {
                        const expDate = new Date(med.expDate);
                        const today = new Date();
                        const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
                        return (
                          <div key={idx} className="flex justify-between p-2 bg-red-50 rounded border border-red-200">
                            <div>
                              <p className="font-medium">{med.name}</p>
                              <p className="text-sm text-gray-600">Expires: {med.expDate}</p>
                            </div>
                            <span className="text-red-600 font-bold">{daysUntilExpiry} days</span>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-gray-600">No expiring medicines</p>
                    )}
                  </div>
                </div>
              </>
            )}
            
            <button
              onClick={() => setShowStatsModal(null)}
              className="mt-6 w-full px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Delete Medicine?</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this medicine? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteMedicine(showDeleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Medicine Modal */}
      {showEditMedicineModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Edit Medicine</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name *</label>
                <input
                  type="text"
                  value={newMedicine.name}
                  onChange={(e) => setNewMedicine({...newMedicine, name: e.target.value})}
                  placeholder="e.g., Paracetamol 500mg"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer *</label>
                <input
                  type="text"
                  value={newMedicine.manufacturer}
                  onChange={(e) => setNewMedicine({...newMedicine, manufacturer: e.target.value})}
                  placeholder="e.g., Cipla Ltd"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    value={newMedicine.mrp}
                    onChange={(e) => setNewMedicine({...newMedicine, mrp: e.target.value})}
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock *</label>
                  <input
                    type="number"
                    value={newMedicine.stock}
                    onChange={(e) => setNewMedicine({...newMedicine, stock: e.target.value})}
                    placeholder="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mfg Date</label>
                  <input
                    type="date"
                    value={newMedicine.mfgDate}
                    onChange={(e) => setNewMedicine({...newMedicine, mfgDate: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exp Date</label>
                  <input
                    type="date"
                    value={newMedicine.expDate}
                    onChange={(e) => setNewMedicine({...newMedicine, expDate: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number</label>
                <input
                  type="text"
                  value={newMedicine.batchNo}
                  onChange={(e) => setNewMedicine({...newMedicine, batchNo: e.target.value})}
                  placeholder="e.g., PCM001"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => {
                  setShowEditMedicineModal(false);
                  setEditingMedicineId(null);
                  setNewMedicine({
                    name: '',
                    manufacturer: '',
                    mrp: '',
                    stock: '',
                    mfgDate: '',
                    expDate: '',
                    batchNo: ''
                  });
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditMedicine}
                className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Medicine Modal */}
      {showAddMedicineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 p-8 sm:p-10">
            <div className="flex items-start gap-4 mb-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Pill className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Add New Medicine</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Capture accurate inventory details so your pharmacy team always has the right stock on hand.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Medicine Name *</label>
                <input
                  type="text"
                  value={newMedicine.name}
                  onChange={(e) => setNewMedicine({ ...newMedicine, name: e.target.value })}
                  placeholder="e.g., Paracetamol 500mg"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Manufacturer *</label>
                <input
                  type="text"
                  value={newMedicine.manufacturer}
                  onChange={(e) => setNewMedicine({ ...newMedicine, manufacturer: e.target.value })}
                  placeholder="e.g., Cipla Ltd"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">Price (₹) *</label>
                  <input
                    type="number"
                    value={newMedicine.mrp}
                    onChange={(e) => setNewMedicine({ ...newMedicine, mrp: e.target.value })}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">Stock *</label>
                  <input
                    type="number"
                    value={newMedicine.stock}
                    onChange={(e) => setNewMedicine({ ...newMedicine, stock: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">Mfg Date</label>
                  <input
                    type="date"
                    value={newMedicine.mfgDate}
                    onChange={(e) => setNewMedicine({ ...newMedicine, mfgDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">Exp Date</label>
                  <input
                    type="date"
                    value={newMedicine.expDate}
                    onChange={(e) => setNewMedicine({ ...newMedicine, expDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Batch Number</label>
                <input
                  type="text"
                  value={newMedicine.batchNo}
                  onChange={(e) => setNewMedicine({ ...newMedicine, batchNo: e.target.value })}
                  placeholder="e.g., PCM001"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setShowAddMedicineModal(false)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMedicine}
                className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-200"
              >
                Add Medicine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}