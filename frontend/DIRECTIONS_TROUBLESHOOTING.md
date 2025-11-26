# Directions Functionality Troubleshooting Guide

If the "Get Directions" feature is not working in your pharmacy map, follow these steps to resolve the issue.

## 🚨 **Common Issues & Solutions**

### **1. "Get Directions" Button Not Responding**

**Symptoms:**
- Clicking "Get Directions" does nothing
- No error messages appear
- Map doesn't show any route

**Solutions:**
1. **Check Browser Console:**
   - Press F12 to open Developer Tools
   - Go to Console tab
   - Look for error messages related to Google Maps API

2. **Verify API Key Configuration:**
   - Ensure your `.env` file has `VITE_GOOGLE_MAPS_API_KEY=your_actual_key`
   - Check that the API key is not the placeholder value

3. **Enable Required APIs:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Select your project
   - Go to "APIs & Services" > "Library"
   - Enable these APIs:
     - ✅ Maps JavaScript API
     - ✅ Places API
     - ✅ Geocoding API
     - ✅ **Directions API** (Most Important!)

### **2. "Directions service access denied" Error**

**Cause:** API key restrictions or missing Directions API

**Solutions:**
1. **Check API Key Restrictions:**
   - In Google Cloud Console, go to "APIs & Services" > "Credentials"
   - Click on your API key
   - Ensure it's not restricted to specific IPs that don't include your development machine

2. **Verify API Quotas:**
   - Check if you've exceeded the free tier limits
   - Directions API: 2,500 requests per day (free tier)

3. **Enable Billing:**
   - Google Maps APIs require a billing account
   - Even if you're within free tier limits

### **3. "Please enable location services" Error**

**Cause:** User location not detected

**Solutions:**
1. **Click "My Location" First:**
   - Always click the green "My Location" button before getting directions
   - This sets your starting point for the route

2. **Check Browser Permissions:**
   - Ensure your browser allows location access
   - Look for location permission prompts
   - Check if location is blocked in browser settings

3. **Use HTTPS:**
   - Geolocation requires HTTPS in production
   - Localhost works for development

### **4. "Map is not loaded yet" Error**

**Cause:** Google Maps not fully initialized

**Solutions:**
1. **Wait for Map to Load:**
   - Wait a few seconds after the page loads
   - Look for the map to fully render with pharmacy markers

2. **Check Internet Connection:**
   - Ensure stable internet connection
   - Google Maps requires internet to load

### **5. "No route found" Error**

**Cause:** Invalid coordinates or unreachable destination

**Solutions:**
1. **Verify Pharmacy Coordinates:**
   - Check if pharmacy lat/lng values are valid
   - Ensure coordinates are within reasonable bounds

2. **Check Distance:**
   - Very long distances might not have routes
   - Try with nearby pharmacies first

## 🔧 **Debugging Steps**

### **Step 1: Check Console Errors**
```javascript
// Open browser console (F12) and look for:
// - Google Maps API errors
// - Directions service errors
// - Network request failures
```

### **Step 2: Verify API Key**
```bash
# Check your .env file
VITE_GOOGLE_MAPS_API_KEY=AIzaSyC... # Should start with AIzaSy
```

### **Step 3: Test API Endpoints**
```bash
# Test if your API key works (replace YOUR_API_KEY)
curl "https://maps.googleapis.com/maps/api/directions/json?origin=Delhi&destination=Mumbai&key=YOUR_API_KEY"
```

### **Step 4: Check Network Tab**
1. Open Developer Tools > Network tab
2. Click "Get Directions"
3. Look for failed requests to Google APIs

## 📱 **Testing Checklist**

- [ ] API key is configured and valid
- [ ] All required APIs are enabled
- [ ] Billing account is set up
- [ ] User location is detected (green marker appears)
- [ ] Map is fully loaded with pharmacy markers
- [ ] Browser console shows no errors
- [ ] Network requests to Google APIs succeed

## 🚀 **Quick Fix Commands**

### **If using demo mode:**
The demo version shows alerts instead of real directions. Switch to "Real Maps" mode.

### **If API key is missing:**
1. Get API key from [Google Cloud Console](https://console.cloud.google.com/)
2. Create `.env` file in frontend directory
3. Add: `VITE_GOOGLE_MAPS_API_KEY=your_key_here`
4. Restart development server

### **If APIs are disabled:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to "APIs & Services" > "Library"
3. Search and enable:
   - Maps JavaScript API
   - Places API
   - Geocoding API
   - **Directions API**

## 📞 **Still Having Issues?**

1. **Check the setup guide:** `GOOGLE_MAPS_SETUP.md`
2. **Review error messages** in browser console
3. **Verify API quotas** in Google Cloud Console
4. **Test with a simple location** first (e.g., "Delhi" to "Mumbai")

## 💡 **Pro Tips**

- **Always click "My Location" first** before getting directions
- **Use the "Clear Route" button** to remove old directions
- **Check browser console** for detailed error messages
- **Test with demo mode** to verify UI functionality
- **Ensure stable internet connection** for API calls

---

**Remember:** The Directions API is a paid service with usage limits. Monitor your usage in Google Cloud Console to avoid unexpected charges.
