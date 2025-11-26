# MediSync Backend Server

A Node.js/Express backend server with MongoDB integration for the MediSync medicine tracking system.

## Features

- **User Authentication**: JWT-based authentication for pharmacy staff and patients
- **Medicine Management**: CRUD operations for medicines with expiry tracking
- **Pharmacy Management**: Pharmacy profiles with location services
- **User Management**: User profiles and administration
- **Data Validation**: Input validation using express-validator
- **MongoDB Integration**: Full MongoDB integration with proper schemas

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

## Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up MongoDB:**
   - Install MongoDB on your system
   - Start MongoDB service
   - Create a database named `medisync` (or update the connection string)

3. **Environment Configuration:**
   Create a `.env` file in the server directory with:
   ```env
   MONGODB_URI=mongodb://localhost:27017/medisync
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   PORT=5000
   NODE_ENV=development
   ```

## Usage

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

### Seed Database
```bash
node seedData.js
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/verify` - Verify JWT token

### Medicines
- `GET /api/medicines` - Get all medicines (with filters)
- `GET /api/medicines/:id` - Get medicine by ID
- `POST /api/medicines` - Create new medicine
- `PUT /api/medicines/:id` - Update medicine
- `DELETE /api/medicines/:id` - Delete medicine
- `GET /api/medicines/category/:category` - Get medicines by category
- `GET /api/medicines/expiring/soon` - Get expiring medicines

### Pharmacies
- `GET /api/pharmacies` - Get all pharmacies
- `GET /api/pharmacies/:id` - Get pharmacy by ID
- `POST /api/pharmacies` - Create new pharmacy
- `PUT /api/pharmacies/:id` - Update pharmacy
- `DELETE /api/pharmacies/:id` - Delete pharmacy
- `GET /api/pharmacies/nearby` - Find nearby pharmacies
- `GET /api/pharmacies/:id/stats` - Get pharmacy statistics

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/:id` - Get user by ID
- `GET /api/users` - Get all users (admin)
- `DELETE /api/users/:id` - Delete user (admin)
- `GET /api/users/stats/overview` - Get user statistics

## Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  email: String,
  password: String (hashed),
  userType: "pharmacy" | "user",
  name: String,
  phone: String,
  staffId: String (for pharmacy users),
  createdAt: Date,
  updatedAt: Date
}
```

### Medicines Collection
```javascript
{
  _id: ObjectId,
  name: String,
  genericName: String,
  category: String,
  description: String,
  dosage: String,
  expiryDate: Date,
  price: Number,
  stock: Number,
  pharmacyId: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### Pharmacies Collection
```javascript
{
  _id: ObjectId,
  name: String,
  location: {
    address: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  contact: {
    phone: String,
    email: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

## Sample Data

The `seedData.js` script creates sample data including:
- 2 pharmacies
- 4 users (2 patients, 2 pharmacy staff)
- 5 medicines across different categories

### Test Accounts
- **Patient**: john.doe@email.com / password123
- **Pharmacy**: pharmacist@medicare.com / password123

## Security Features

- Password hashing using bcrypt
- JWT token authentication
- Input validation and sanitization
- CORS configuration
- Error handling middleware

## Development Notes

- The server runs on port 5000 by default
- MongoDB connection is established on server startup
- Collections are automatically created with validation schemas
- All API responses include proper error handling
- Pagination is implemented for list endpoints

## Troubleshooting

1. **MongoDB Connection Issues:**
   - Ensure MongoDB service is running
   - Check connection string in config
   - Verify database permissions

2. **Port Already in Use:**
   - Change PORT in config or .env file
   - Kill existing process using the port

3. **Validation Errors:**
   - Check request body format
   - Verify required fields are provided
   - Ensure data types match schema requirements

## Contributing

1. Follow the existing code structure
2. Add proper error handling
3. Include input validation
4. Update documentation for new endpoints
5. Test thoroughly before submitting

## License

This project is part of the MediSync medicine tracking system.
