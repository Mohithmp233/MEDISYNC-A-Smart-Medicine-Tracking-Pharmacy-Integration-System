import { useState, useEffect } from 'react';
import { 
  Phone, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  Receipt, 
  Send, 
  CheckCircle,
  AlertCircle,
  User,
  CreditCard,
  Banknote,
  Smartphone,
  X
} from 'lucide-react';

interface Medicine {
  _id: string;
  name: string;
  genericName: string;
  price: number;
  stock: number;
  dosage?: string;
  category?: string;
  expiryDate?: Date | string;
  description?: string;
  pharmacyId?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

interface CartItem extends Medicine {
  quantity: number;
}

interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
}

interface ReceiptModalData {
  billNumber?: string;
  medicines: ReceiptItem[];
  totalAmount: number;
}

interface BillingSystemProps {
  pharmacyId: string;
  pharmacyName: string;
  onBillCreated?: () => void; // Callback to refresh sales data after bill creation
}

export default function BillingSystem({ pharmacyId, pharmacyName, onBillCreated }: BillingSystemProps) {
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi' | 'online'>('cash');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [receiptModalData, setReceiptModalData] = useState<ReceiptModalData | null>(null);

  // Load available medicines on component mount and every 5 seconds
  useEffect(() => {
    loadMedicines();
    const interval = setInterval(loadMedicines, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadMedicines = async () => {
    try {
      console.log('📥 Fetching medicines from inventory...');
      
      // Fetch from MongoDB inventory
      const response = await fetch('http://localhost:5002/api/pharmacy/inventory/medicines');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('📊 API Response:', data);
      
      if (data.success && data.data && data.data.length > 0) {
        console.log('✅ Loaded', data.data.length, 'medicines from inventory');
        
        // Convert MongoDB format to component format
        const convertedMedicines = data.data.map((med: any) => ({
          _id: med._id?.toString() || med.name,
          name: med.name,
          genericName: med.name.split(' ')[0], // Extract generic name
          price: med.price || 0,
          stock: med.stockQuantity || 0,
          dosage: med.dose || 'N/A',
          category: med.category || 'General',
          expiryDate: med.expiryDate || new Date('2026-12-31'),
          description: `${med.manufacturer || 'Generic'} - Batch: ${med.batchNo || 'N/A'}`
        }));
        
        console.log('✅ Converted medicines:', convertedMedicines);
        setMedicines(convertedMedicines);
      } else {
        console.log('⚠️ No medicines in inventory. Response:', data);
        setMedicines([]);
      }
    } catch (error) {
      console.error('❌ Failed to load medicines:', error);
      setMedicines([]);
    }
  };

  const addToCart = (medicine: Medicine) => {
    const existingItem = cart.find(item => item._id === medicine._id);
    
    if (existingItem) {
      if (existingItem.quantity < medicine.stock) {
        setCart(cart.map(item => 
          item._id === medicine._id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      }
    } else {
      setCart([...cart, { ...medicine, quantity: 1 }]);
    }
  };

  const removeFromCart = (medicineId: string) => {
    setCart(cart.filter(item => item._id !== medicineId));
  };

  const updateQuantity = (medicineId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(medicineId);
      return;
    }

    const medicine = cart.find(item => item._id === medicineId);
    if (medicine && newQuantity <= medicine.stock) {
      setCart(cart.map(item => 
        item._id === medicineId 
          ? { ...item, quantity: newQuantity }
          : item
      ));
    }
  };

  const clearCart = () => {
    setCart([]);
    setCustomerPhone('');
    setCustomerName('');
    setNotes('');
  };

  const getBillPreview = () => {
    if (cart.length === 0) return null;
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const gst = subtotal * 0.18; // 18% GST
    const total = subtotal + gst;

    return { subtotal, gst, total };
  };

  const handleBilling = async () => {
    if (!customerPhone || cart.length === 0) {
      setError('Please enter customer phone number and add medicines to cart');
      return;
    }

    // Simple phone validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$|^\d{10}$/;
    if (!phoneRegex.test(customerPhone.replace(/\s/g, ''))) {
      setError('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Use the simple-purchase endpoint for digital notifications
      const simplePurchaseData = {
        customerPhone,
        customerName: customerName || 'Walk-in Customer',
        medicines: cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price
        })),
        pharmacyName: pharmacyName,
        notes: notes || undefined
      };

      const response = await fetch('http://localhost:5002/api/billing/simple-purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(simplePurchaseData)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const cartSnapshot = cart.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price
        }));
        const billDetails = data.billDetails || data.bill || data;
        const resolvedTotalAmount = Number(
          billDetails?.billing?.totalAmount ??
            billDetails?.totalAmount ??
            billDetails?.billing?.total ??
            0
        );
        const totalAmount =
          resolvedTotalAmount > 0
            ? resolvedTotalAmount
            : cartSnapshot.reduce((sum, item) => sum + item.price * item.quantity, 0);

        setReceiptModalData({
          billNumber: data.billNumber,
          medicines: cartSnapshot,
          totalAmount
        });
        setSuccess(true);
        clearCart();
        
        // Trigger callback to refresh sales data immediately
        if (onBillCreated) {
          console.log('📊 Calling onBillCreated callback to refresh sales data');
          onBillCreated();
        }
        
        setTimeout(() => setSuccess(false), 5000);
      } else {
        setError(data.error || 'Failed to create bill');
      }
    } catch (error) {
      setError('An error occurred while creating the bill');
      console.error('Billing error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMedicines = medicines.filter(medicine => 
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.genericName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const billPreview = getBillPreview();

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <AlertCircle className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-800">Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
          <button
            onClick={() => setError('')}
            className="text-red-500 hover:text-red-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <CheckCircle className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-green-800">Success</h3>
              <p className="text-sm text-green-700 mt-1">Bill created successfully!</p>
            </div>
          </div>
          <button
            onClick={() => setSuccess(false)}
            className="text-green-500 hover:text-green-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-2">💊 Medicine Billing System</h2>
        <p className="text-blue-100">Create bills and share secure notifications with patients instantly</p>
      </div>

      {/* Customer Information */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Customer Information</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Customer Phone Number *
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Digital receipt will be delivered to this number via MediSync portal
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Customer Name (Optional)
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Medicine Search and Selection */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Search & Add Medicines</h3>
            
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search medicines by name or generic name..."
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredMedicines.map((medicine) => (
                <div
                  key={medicine._id}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-800">{medicine.name}</h4>
                    <p className="text-sm text-gray-600">{medicine.genericName}</p>
                    <div className="flex items-center space-x-4 mt-1">
                      <span className="text-sm text-gray-500">
                        Stock: {medicine.stock} units
                      </span>
                      <span className="text-sm font-medium text-green-600">
                        ₹{medicine.price}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => addToCart(medicine)}
                    disabled={medicine.stock === 0}
                    className="ml-4 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </button>
                </div>
              ))}
              
              {filteredMedicines.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Search className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>No medicines found. Try a different search term.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cart and Billing */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Cart & Billing</h3>
            
            {cart.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Receipt className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p>Your cart is empty</p>
                <p className="text-sm">Search and add medicines to get started</p>
              </div>
            ) : (
              <>
                {/* Cart Items */}
                <div className="space-y-3 mb-4">
                  {cart.map((item) => (
                    <div key={item._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800 text-sm">{item.name}</h4>
                        <p className="text-xs text-gray-600">₹{item.price} × {item.quantity}</p>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        
                        <span className="text-sm font-medium min-w-[2rem] text-center">
                          {item.quantity}
                        </span>
                        
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="p-1 text-gray-500 hover:text-blue-600 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        
                        <button
                          onClick={() => removeFromCart(item._id)}
                          className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bill Summary */}
                {billPreview && (
                  <div className="border-t pt-4 mb-4">
                    <h4 className="font-medium text-gray-800 mb-3">Bill Summary</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>₹{billPreview.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>GST (18%):</span>
                        <span>₹{billPreview.gst.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-lg border-t pt-2">
                        <span>Total:</span>
                        <span className="text-blue-600">₹{billPreview.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Payment Method */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'cash', icon: Banknote, label: 'Cash' },
                      { value: 'card', icon: CreditCard, label: 'Card' },
                      { value: 'upi', icon: Smartphone, label: 'UPI' },
                      { value: 'online', icon: CreditCard, label: 'Online' }
                    ].map((method) => (
                      <button
                        key={method.value}
                        onClick={() => setPaymentMethod(method.value as any)}
                        className={`p-3 border rounded-lg flex items-center justify-center space-x-2 transition-colors ${
                          paymentMethod === method.value
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <method.icon className="h-4 w-4" />
                        <span className="text-sm">{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any special instructions..."
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Action Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={handleBilling}
                    disabled={loading || !customerPhone || cart.length === 0}
                    className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Generate Bill & Send Notification</span>
                      </>
                    )}
                  </button>
                  
                  <button
                    onClick={clearCart}
                    className="w-full py-2 px-4 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Clear Cart
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
          <CheckCircle className="h-5 w-5" />
          <span>Bill created successfully! Notification is ready for the customer.</span>
        </div>
      )}

      {error && (
        <div className="fixed top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      )}

      {/* Digital Receipt Modal */}
      {receiptModalData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="px-6 py-5 border-b border-gray-100 flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Bill #{receiptModalData.billNumber || 'Pending ID'}</p>
                <h3 className="text-xl font-semibold text-gray-900">Digital Receipt Created</h3>
              </div>
              <button
                onClick={() => setReceiptModalData(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Close receipt details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
              {receiptModalData.medicines.length > 0 ? (
                receiptModalData.medicines.map((medicine, index) => (
                  <div key={`${medicine.name}-${index}`} className="flex items-center justify-between rounded-xl border border-gray-100 p-4">
                    <div>
                      <p className="font-medium text-gray-900">{medicine.name}</p>
                      <p className="text-sm text-gray-500">
                        Qty {medicine.quantity} × ₹{medicine.price.toFixed(2)}
                      </p>
                    </div>
                    <p className="font-semibold text-gray-900">
                      ₹{(medicine.quantity * medicine.price).toFixed(2)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No medicines were included in this bill.</p>
              )}

              <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                <span className="text-lg font-semibold text-gray-900">Total Amount</span>
                <span className="text-2xl font-bold text-blue-600">
                  ₹{receiptModalData.totalAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex items-start space-x-3 bg-gray-50 border border-gray-100 rounded-xl p-4">
                <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5" />
                <p className="text-sm text-gray-600">
                  Customer can check the notification in the MediSync patient portal.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setReceiptModalData(null)}
                className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
