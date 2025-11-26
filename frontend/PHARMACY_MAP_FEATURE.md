# Pharmacy Map Feature

This feature provides an interactive way for users to find nearby pharmacies using maps integration.

## Features

### 🗺️ Interactive Map Interface
- **Real-time Map**: Google Maps integration showing pharmacy locations
- **Custom Markers**: Pharmacy-specific markers with information
- **Location Services**: Get user's current location for nearby search
- **Search Functionality**: Search for pharmacies by location or medicine

### 🔍 Advanced Filtering
- **Rating Filter**: Filter by minimum rating (3+, 4+, 4.5+ stars)
- **Distance Filter**: Set maximum search radius (5km to 50km)
- **Open Status**: Show only currently open pharmacies
- **Services**: Filter by available services (delivery, consultation, etc.)

### 📱 User Experience
- **Responsive Design**: Works on desktop and mobile devices
- **Pharmacy Details**: Comprehensive information about each pharmacy
- **Contact Integration**: Direct phone calls and directions
- **Real-time Updates**: Live status and availability information

## Components

### 1. PharmacyMap.tsx
Full-featured Google Maps integration component with:
- Interactive map with custom markers
- Real-time location services
- Advanced search and filtering
- Directions and navigation
- Pharmacy information modals

### 2. PharmacyMapDemo.tsx
Demo version for testing without API key:
- Mock map interface
- Sample pharmacy data
- All UI functionality working
- Clear setup instructions

### 3. maps.ts
Configuration file for:
- API key management
- Map styling and customization
- Marker icon definitions
- Default settings

## Usage

### For Users
1. Navigate to "Find Pharmacies" tab
2. Use the toggle to switch between Demo and Real Maps
3. Search for pharmacies by location or medicine
4. Filter results using advanced options
5. Click on pharmacy markers for detailed information
6. Get directions or call pharmacies directly

### For Developers
1. **Demo Mode**: Test UI without API key
2. **Real Maps**: Full Google Maps integration
3. **Customization**: Modify map styles and markers
4. **Integration**: Connect with backend pharmacy data

## Setup

### Quick Start (Demo Mode)
1. No configuration needed
2. All features work with sample data
3. Perfect for development and testing

### Full Integration (Real Maps)
1. Get Google Maps API key
2. Enable required APIs (Maps, Places, Geocoding, Directions)
3. Configure environment variables
4. Follow setup guide in `GOOGLE_MAPS_SETUP.md`

## Sample Data

The demo includes 5 sample pharmacies with:
- **MediCare Pharmacy**: City Center location
- **HealthPlus Medical Store**: Downtown area
- **Apollo Pharmacy**: Suburb location
- **City Medical Center**: Central District
- **Wellness Pharmacy**: Medical District

Each pharmacy includes:
- Contact information
- Operating hours
- Available medicines
- Services offered
- Ratings and reviews
- Distance from user

## Technical Details

### Dependencies
- `@googlemaps/js-api-loader`: Google Maps API integration
- `@types/google.maps`: TypeScript definitions
- `lucide-react`: Icon components
- `react`: Core React functionality

### Browser Support
- Modern browsers with ES6+ support
- Geolocation API for location services
- HTTPS required for production (geolocation)

### Performance
- Lazy loading of map components
- Efficient marker management
- Optimized re-renders
- Responsive design patterns

## Future Enhancements

### Planned Features
- **Real-time Updates**: Live pharmacy status
- **Medicine Search**: Find specific medicines at nearby pharmacies
- **Appointment Booking**: Schedule consultations
- **Reviews & Ratings**: User-generated content
- **Offline Support**: Cached pharmacy data

### Integration Opportunities
- **Backend APIs**: Connect with real pharmacy databases
- **Payment Systems**: Online medicine ordering
- **Notifications**: Stock alerts and reminders
- **Analytics**: Usage tracking and insights

## Support

### Common Issues
1. **Map Not Loading**: Check API key configuration
2. **Location Services**: Ensure HTTPS and permissions
3. **Search Errors**: Verify API quotas and restrictions

### Resources
- [Google Maps JavaScript API](https://developers.google.com/maps/documentation/javascript)
- [Google Cloud Console](https://console.cloud.google.com/)
- [Setup Guide](./GOOGLE_MAPS_SETUP.md)
- [Troubleshooting](./TROUBLESHOOTING.md)

## Contributing

To contribute to this feature:
1. Test in demo mode first
2. Follow existing code patterns
3. Add proper TypeScript types
4. Include error handling
5. Test on multiple devices
6. Update documentation

---

**Note**: This feature is designed to be both user-friendly and developer-friendly, providing a solid foundation for pharmacy discovery while maintaining flexibility for future enhancements.
