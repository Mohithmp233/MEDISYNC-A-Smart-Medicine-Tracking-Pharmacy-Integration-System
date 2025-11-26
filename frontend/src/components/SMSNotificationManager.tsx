import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  BarChart3, 
  Users, 
  Phone, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  FileText,
  TrendingUp,
  Smartphone,
  Search
} from 'lucide-react';

interface SMSNotificationManagerProps {
  pharmacyId: string;
  pharmacyName: string;
}

interface SMSAnalytics {
  period: string;
  totalSMS: number;
  successRate: number;
  deliveryStats: Array<{
    _id: string;
    count: number;
    totalAmount: number;
  }>;
  dailyVolume: Array<{
    _id: string;
    smsCount: number;
    totalAmount: number;
  }>;
  failedSMS: Array<{
    billNumber: string;
    customerPhone: string;
    smsError: string;
    createdAt: string;
  }>;
  summary: {
    delivered: number;
    failed: number;
    pending: number;
    undelivered: number;
  };
}

interface CustomerNotification {
  customerPhone: string;
  bills: Array<{
    billNumber: string;
    totalAmount: number;
    smsStatus: string;
    smsSentAt: string;
    createdAt: string;
  }>;
  customNotifications: Array<{
    message: string;
    notificationType: string;
    smsStatus: string;
    createdAt: string;
  }>;
}

export default function SMSNotificationManager({ pharmacyId, pharmacyName }: SMSNotificationManagerProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'send' | 'analytics' | 'customers'>('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Custom notification form
  const [customNotification, setCustomNotification] = useState({
    customerPhone: '',
    message: '',
    notificationType: 'custom'
  });

  // Bulk notification form
  const [bulkNotification, setBulkNotification] = useState({
    customerPhones: '',
    message: '',
    notificationType: 'bulk'
  });

  // Analytics data
  const [analytics, setAnalytics] = useState<SMSAnalytics | null>(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState('30');

  // Customer search
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotifications, setCustomerNotifications] = useState<CustomerNotification | null>(null);

  // Send custom notification
  const sendCustomNotification = async () => {
    if (!customNotification.customerPhone || !customNotification.message) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/billing/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...customNotification,
          pharmacyId
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Custom notification sent successfully!');
        setCustomNotification({ customerPhone: '', message: '', notificationType: 'custom' });
        setTimeout(() => setSuccess(''), 5000);
      } else {
        setError(data.error || 'Failed to send notification');
      }
    } catch (error) {
      setError('An error occurred while sending notification');
      console.error('Send notification error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Send bulk notifications
  const sendBulkNotifications = async () => {
    if (!bulkNotification.customerPhones || !bulkNotification.message) {
      setError('Please fill in all required fields');
      return;
    }

    const phones = bulkNotification.customerPhones
      .split(',')
      .map(phone => phone.trim())
      .filter(phone => phone.length > 0);

    if (phones.length === 0) {
      setError('Please enter valid phone numbers');
      return;
    }

    if (phones.length > 100) {
      setError('Maximum 100 recipients allowed per bulk send');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/billing/send-bulk-notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerPhones: phones,
          message: bulkNotification.message,
          notificationType: bulkNotification.notificationType,
          pharmacyId
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(`Bulk notification sent: ${data.successful} successful, ${data.failed} failed`);
        setBulkNotification({ customerPhones: '', message: '', notificationType: 'bulk' });
        setTimeout(() => setSuccess(''), 5000);
      } else {
        setError(data.error || 'Failed to send bulk notifications');
      }
    } catch (error) {
      setError('An error occurred while sending bulk notifications');
      console.error('Send bulk notifications error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load SMS analytics
  const loadAnalytics = async () => {
    try {
      const response = await fetch(`/api/billing/sms-analytics/${pharmacyId}?period=${analyticsPeriod}`);
      const data = await response.json();

      if (response.ok) {
        setAnalytics(data);
      } else {
        setError(data.error || 'Failed to load analytics');
      }
    } catch (error) {
      setError('An error occurred while loading analytics');
      console.error('Load analytics error:', error);
    }
  };

  // Load customer notifications
  const loadCustomerNotifications = async () => {
    if (!customerPhone) {
      setError('Please enter a customer phone number');
      return;
    }

    try {
      const response = await fetch(`/api/billing/customer-notifications/${customerPhone}`);
      const data = await response.json();

      if (response.ok) {
        setCustomerNotifications(data);
      } else {
        setError(data.error || 'Failed to load customer notifications');
      }
    } catch (error) {
      setError('An error occurred while loading customer notifications');
      console.error('Load customer notifications error:', error);
    }
  };

  // Load analytics on component mount and period change
  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalytics();
    }
  }, [activeTab, analyticsPeriod]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'undelivered':
        return <AlertCircle className="h-4 w-4 text-orange-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'text-green-600 bg-green-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'undelivered':
        return 'text-orange-600 bg-orange-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 text-white p-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-2">📱 SMS Notification Manager</h2>
        <p className="text-green-100">Manage real-time SMS notifications and track delivery status</p>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'send', label: 'Send Notifications', icon: Send },
              { id: 'analytics', label: 'SMS Analytics', icon: TrendingUp },
              { id: 'customers', label: 'Customer History', icon: Users }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800">SMS Notification Overview</h3>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-3">
                    <MessageSquare className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-sm text-blue-600">Total SMS Sent</p>
                      <p className="text-2xl font-bold text-blue-800">
                        {analytics?.totalSMS || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-sm text-green-600">Success Rate</p>
                      <p className="text-2xl font-bold text-green-800">
                        {analytics?.successRate || 0}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <div className="flex items-center space-x-3">
                    <Clock className="h-8 w-8 text-yellow-600" />
                    <div>
                      <p className="text-sm text-yellow-600">Pending</p>
                      <p className="text-2xl font-bold text-yellow-800">
                        {analytics?.summary?.pending || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <div className="flex items-center space-x-3">
                    <XCircle className="h-8 w-8 text-red-600" />
                    <div>
                      <p className="text-sm text-red-600">Failed</p>
                      <p className="text-2xl font-bold text-red-800">
                        {analytics?.summary?.failed || 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-800 mb-3">Quick Actions</h4>
                <div className="flex space-x-4">
                  <button
                    onClick={() => setActiveTab('send')}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Custom SMS</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span>View Analytics</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Send Notifications Tab */}
          {activeTab === 'send' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800">Send SMS Notifications</h3>
              
              {/* Custom Notification */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h4 className="font-medium text-gray-800 mb-4">Send Custom Notification</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Customer Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        type="tel"
                        value={customNotification.customerPhone}
                        onChange={(e) => setCustomNotification({
                          ...customNotification,
                          customerPhone: e.target.value
                        })}
                        placeholder="+91 98765 43210"
                        className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message *
                    </label>
                    <textarea
                      value={customNotification.message}
                      onChange={(e) => setCustomNotification({
                        ...customNotification,
                        message: e.target.value
                      })}
                      placeholder="Enter your message here..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <button
                    onClick={sendCustomNotification}
                    disabled={loading || !customNotification.customerPhone || !customNotification.message}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Send SMS</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Bulk Notifications */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h4 className="font-medium text-gray-800 mb-4">Send Bulk Notifications</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Customer Phone Numbers *
                    </label>
                    <textarea
                      value={bulkNotification.customerPhones}
                      onChange={(e) => setBulkNotification({
                        ...bulkNotification,
                        customerPhones: e.target.value
                      })}
                      placeholder="Enter phone numbers separated by commas (e.g., +91 98765 43210, +91 98765 43211)"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Maximum 100 recipients per bulk send
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message *
                    </label>
                    <textarea
                      value={bulkNotification.message}
                      onChange={(e) => setBulkNotification({
                        ...bulkNotification,
                        message: e.target.value
                      })}
                      placeholder="Enter your message here..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <button
                    onClick={sendBulkNotifications}
                    disabled={loading || !bulkNotification.customerPhones || !bulkNotification.message}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Users className="h-4 w-4" />
                        <span>Send Bulk SMS</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">SMS Analytics</h3>
                <select
                  value={analyticsPeriod}
                  onChange={(e) => setAnalyticsPeriod(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                </select>
              </div>

              {analytics && (
                <>
                  {/* Delivery Statistics */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                      <h4 className="font-medium text-gray-800 mb-4">Delivery Statistics</h4>
                      <div className="space-y-3">
                        {analytics.deliveryStats.map((stat) => (
                          <div key={stat._id} className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(stat._id)}
                              <span className="capitalize">{stat._id}</span>
                            </div>
                            <span className="font-medium">{stat.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                      <h4 className="font-medium text-gray-800 mb-4">Daily SMS Volume</h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {analytics.dailyVolume.map((day) => (
                          <div key={day._id} className="flex items-center justify-between text-sm">
                            <span>{new Date(day._id).toLocaleDateString()}</span>
                            <span className="font-medium">{day.smsCount} SMS</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Failed SMS Details */}
                  {analytics.failedSMS.length > 0 && (
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                      <h4 className="font-medium text-gray-800 mb-4">Recent Failed SMS</h4>
                      <div className="space-y-3">
                        {analytics.failedSMS.map((sms, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{sms.billNumber}</p>
                              <p className="text-xs text-gray-600">{sms.customerPhone}</p>
                              <p className="text-xs text-red-600">{sms.smsError}</p>
                            </div>
                            <span className="text-xs text-gray-500">
                              {new Date(sms.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Customer History Tab */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800">Customer Notification History</h3>
              
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <div className="flex space-x-4 mb-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Customer Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-4 text-gray-400" />
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <button
                    onClick={loadCustomerNotifications}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                  >
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </button>
                </div>

                {customerNotifications && (
                  <div className="space-y-6">
                    {/* Bill Notifications */}
                    <div>
                      <h4 className="font-medium text-gray-800 mb-3">Bill Notifications</h4>
                      <div className="space-y-2">
                        {customerNotifications.bills.map((bill, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{bill.billNumber}</p>
                              <p className="text-xs text-gray-600">
                                ₹{bill.totalAmount.toFixed(2)} • {new Date(bill.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(bill.smsStatus)}`}>
                                {bill.smsStatus}
                              </span>
                              {bill.smsSentAt && (
                                <span className="text-xs text-gray-500">
                                  {new Date(bill.smsSentAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Custom Notifications */}
                    {customerNotifications.customNotifications.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-800 mb-3">Custom Notifications</h4>
                        <div className="space-y-2">
                          {customerNotifications.customNotifications.map((notification, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                              <div>
                                <p className="text-sm">{notification.message}</p>
                                <p className="text-xs text-gray-600">
                                  {notification.notificationType} • {new Date(notification.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(notification.smsStatus)}`}>
                                {notification.smsStatus}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
          <CheckCircle className="h-5 w-5" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="fixed top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
