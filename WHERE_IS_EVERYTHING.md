# 📍 WHERE IS EVERYTHING - Complete Location Guide

## 🎯 Your Project Location

```
/Users/adarshshetty/Downloads/medisync/
```

---

## 📁 Frontend Location

### **Path**: `/Users/adarshshetty/Downloads/medisync/frontend/`

### **What's Inside**:
```
frontend/
├── 📁 src/
│   ├── 📁 components/
│   │   ├── BillingSystem.tsx
│   │   ├── DoctorSearch.tsx
│   │   ├── PharmacyDashboard.tsx
│   │   └── ...
│   ├── 📁 services/
│   │   └── api.ts
│   ├── 📁 pages/
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
└── README.md
```

### **Start Frontend**:
```bash
cd /Users/adarshshetty/Downloads/medisync/frontend
npm install
npm run dev
```

**Expected Output:**
```
✅ VITE v4.x.x ready in xxx ms
✅ Local: http://localhost:5173/
```

**Access**: http://localhost:5173

---

## 🔧 Backend Location

### **Path**: `/Users/adarshshetty/Downloads/medisync/backend/`

### **What's Inside**:
```
backend/
├── 📁 routes/
│   ├── auth.js
│   ├── billing.js              ✅ UPDATED - Email integration
│   ├── emails.js               ✅ NEW - Email API
│   ├── medicines.js
│   ├── pharmacies.js
│   ├── doctors.js
│   ├── notifications.js
│   └── users-auth.js
├── 📁 services/
│   ├── emailService.js         ✅ NEW - Email logic
│   ├── twilioWhatsAppService.js
│   ├── whatsappCloudService.js
│   └── unifiedNotificationService.js
├── 📁 data/
│   ├── doctors.json
│   └── users.json
├── 📁 config/
│   └── config.js
├── server.js                   ✅ UPDATED - Emails collection
├── package.json
├── .env
└── README.md
```

### **Start Backend**:
```bash
cd /Users/adarshshetty/Downloads/medisync/backend
npm install
npm run dev
```

**Expected Output:**
```
✅ Server running on port 5000
✅ Connected to MongoDB successfully!
✅ Collections initialized successfully!
```

**Access**: http://localhost:5000/api/health

---

## 🗄️ MongoDB Location

### **Connection**: `localhost:27017`

### **Database**: `medisync`

### **Start MongoDB**:
```bash
mongosh
```

**Expected Output:**
```
✅ Connecting to: mongodb://127.0.0.1:27017/?directConnection=true
```

---

## 📚 Documentation Location

### **Path**: `/Users/adarshshetty/Downloads/medisync/`

### **All Documentation Files**:
```
medisync/
├── START_HERE.md
├── QUICK_REFERENCE.md
├── EMAIL_QUICK_START.md
├── EMAIL_STORAGE_GUIDE.md
├── EMAIL_TESTING_GUIDE.md
├── SYSTEM_IDE_GUIDE.md
├── EMAIL_IMPLEMENTATION_SUMMARY.md
├── EMAIL_SYSTEM_OVERVIEW.md
├── EMAIL_CHECKLIST.md
├── SETUP_COMPLETE.md
├── FINAL_EMAIL_SUMMARY.md
├── README_EMAIL_STORAGE.md
├── INDEX.md
├── PROJECT_OVERVIEW.md
├── ALL_URLS_GUIDE.md
├── FIX_BLANK_PAGE.md
├── IDE_SETUP_COMPLETE.md
├── WHERE_IS_EVERYTHING.md (This file)
└── RUN_ALL.sh
```

---

## 🚀 How to Start Everything

### **Step 1: Open Terminal 1 - Backend**

```bash
cd /Users/adarshshetty/Downloads/medisync/backend
npm install
npm run dev
```

**Wait for:**
```
✅ Server running on port 5000
✅ Connected to MongoDB successfully!
```

---

### **Step 2: Open Terminal 2 - Frontend**

```bash
cd /Users/adarshshetty/Downloads/medisync/frontend
npm install
npm run dev
```

**Wait for:**
```
✅ VITE v4.x.x ready in xxx ms
✅ Local: http://localhost:5173/
```

---

### **Step 3: Open Terminal 3 - MongoDB**

```bash
mongosh
```

**Wait for:**
```
✅ Connecting to: mongodb://127.0.0.1:27017/?directConnection=true
```

---

### **Step 4: Open Browser**

Go to: **http://localhost:5173**

**Expected:** MediSync login page loads ✅

---

## 🎯 Quick Copy-Paste Commands

### **Terminal 1 - Backend**
```bash
cd /Users/adarshshetty/Downloads/medisync/backend && npm install && npm run dev
```

### **Terminal 2 - Frontend**
```bash
cd /Users/adarshshetty/Downloads/medisync/frontend && npm install && npm run dev
```

### **Terminal 3 - MongoDB**
```bash
mongosh
```

---

## 📊 Service Status

### **After Starting All Services**

| Service | Location | Port | URL | Status |
|---------|----------|------|-----|--------|
| Backend | `/backend/` | 5000 | http://localhost:5000/api/health | ✅ Running |
| Frontend | `/frontend/` | 5173 | http://localhost:5173 | ✅ Running |
| MongoDB | System | 27017 | localhost:27017 | ✅ Running |

---

## 🔍 Key Files to Know

### **Backend Key Files**
- `backend/server.js` - Main server file
- `backend/services/emailService.js` - Email logic
- `backend/routes/emails.js` - Email API endpoints
- `backend/routes/billing.js` - Billing with email integration
- `backend/package.json` - Backend dependencies

### **Frontend Key Files**
- `frontend/src/App.tsx` - Main app component
- `frontend/src/components/BillingSystem.tsx` - Billing UI
- `frontend/src/services/api.ts` - API client
- `frontend/package.json` - Frontend dependencies
- `frontend/vite.config.ts` - Vite configuration

### **Configuration Files**
- `backend/.env` - Backend environment variables
- `frontend/.env` - Frontend environment variables (if needed)
- `package.json` - Root dependencies

---

## 🧪 Test Everything

### **Test Backend Health**
```bash
curl http://localhost:5000/api/health
```

### **Test Email Service**
```bash
curl http://localhost:5000/api/emails/service/status
```

### **Generate Bill with Email**
```bash
curl -X POST http://localhost:5000/api/billing/simple-purchase \
  -H "Content-Type: application/json" \
  -d '{
    "customerPhone": "9480533031",
    "customerEmail": "john@example.com",
    "customerName": "John Doe",
    "medicines": [{"name": "Aspirin", "price": 50, "quantity": 2}],
    "pharmacyName": "MediSync Pharmacy"
  }'
```

### **Check Email Statistics**
```bash
curl http://localhost:5000/api/emails/stats
```

### **View Emails in MongoDB**
```bash
mongosh
use medisync
db.emails.find().pretty()
```

---

## 📂 Open in VS Code

### **From Terminal**
```bash
cd /Users/adarshshetty/Downloads/medisync
code .
```

### **From VS Code**
1. File → Open Folder
2. Navigate to: `/Users/adarshshetty/Downloads/medisync`
3. Click Open

---

## 🎯 Directory Tree

```
/Users/adarshshetty/Downloads/medisync/
│
├── 📁 backend/                          ← Backend Server (Port 5000)
│   ├── 📁 routes/
│   │   ├── emails.js                    ✅ NEW
│   │   ├── billing.js                   ✅ UPDATED
│   │   └── ...
│   ├── 📁 services/
│   │   ├── emailService.js              ✅ NEW
│   │   └── ...
│   ├── server.js                        ✅ UPDATED
│   ├── package.json
│   └── .env
│
├── 📁 frontend/                         ← Frontend App (Port 5173)
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   ├── 📁 services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── index.html
│
├── 📁 node_modules/                     ← Dependencies
│
├── 📚 DOCUMENTATION/                    ← 18 Guide Files
│   ├── START_HERE.md
│   ├── QUICK_REFERENCE.md
│   ├── EMAIL_STORAGE_GUIDE.md
│   ├── FIX_BLANK_PAGE.md
│   ├── IDE_SETUP_COMPLETE.md
│   ├── WHERE_IS_EVERYTHING.md           ← You are here
│   └── ...
│
├── package.json                         ← Root dependencies
├── .env                                 ← Environment variables
├── .gitignore
└── RUN_ALL.sh                           ← Startup script
```

---

## ✅ Verification Checklist

- [ ] Backend located at: `/Users/adarshshetty/Downloads/medisync/backend/`
- [ ] Frontend located at: `/Users/adarshshetty/Downloads/medisync/frontend/`
- [ ] MongoDB ready to start
- [ ] Terminal 1: Backend running on port 5000
- [ ] Terminal 2: Frontend running on port 5173
- [ ] Terminal 3: MongoDB connected
- [ ] Browser showing http://localhost:5173
- [ ] Login page visible ✅

---

## 🎉 Summary

### **Frontend**
- **Location**: `/Users/adarshshetty/Downloads/medisync/frontend/`
- **Port**: 5173
- **URL**: http://localhost:5173
- **Start**: `cd frontend && npm run dev`

### **Backend**
- **Location**: `/Users/adarshshetty/Downloads/medisync/backend/`
- **Port**: 5000
- **URL**: http://localhost:5000/api/health
- **Start**: `cd backend && npm run dev`

### **MongoDB**
- **Connection**: localhost:27017
- **Database**: medisync
- **Start**: `mongosh`

---

**Status**: ✅ **Everything Located**

**Next**: Follow the startup steps above and your system will run! 🚀

**Questions?** Check [START_HERE.md](./START_HERE.md) or [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
