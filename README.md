## MediSync – Frontend & Backend

Lightweight monorepo containing a Vite React frontend and a Node/Express backend.

### Project structure
```
majorproject/
  frontend/        # Vite + React app (TypeScript, Tailwind)
  backend/         # Node + Express API server
  archive/         # Archived tests/docs (safe to delete)
  package.json     # Root scripts to run both apps together
```

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or connection URI)

### Quick start
1) Install dependencies
```
npm install
npm --prefix frontend install
npm --prefix backend install
```

2) Configure environment (backend)
```
cp backend/env-template.txt backend/.env
```
Then set required values in `backend/.env` (MongoDB URI, optional Twilio/WhatsApp keys).

3) Run both apps (dev)
```
npm run dev
```
- Frontend: http://localhost:5173/
- Backend:  http://localhost:5000/api/health

### Run individually
```
# Frontend only
npm --prefix frontend run dev

# Backend only
npm --prefix backend run dev
```

### Build frontend
```
npm --prefix frontend run build
```
Built files are emitted to `frontend/dist/`.

### Useful scripts (root package.json)
- `dev`: start backend (nodemon) and frontend (vite) concurrently
- `start`: start backend only
- `build`: build frontend
- `preview`: preview built frontend

### Notes
- If ports are busy, the dev script attempts to free 5000, 5173, 5174 before starting.
- SMS/WhatsApp features remain inactive until corresponding env vars are configured in `backend/.env`.

### Troubleshooting
- Verify MongoDB is running and `MONGODB_URI` is set.
- If the frontend shows network errors, confirm the backend is reachable at `http://localhost:5000`.


