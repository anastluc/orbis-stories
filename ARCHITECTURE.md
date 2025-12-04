# Orbis Stories - Architecture

## Overview

Orbis Stories is a full-stack application for creating Instagram-style stories from external data sources (PolisORBIS, BCause, DemocraticReflection).

```
┌─────────────┐         ┌─────────────┐         ┌──────────────────┐
│   Frontend  │────────▶│   Backend   │────────▶│  External APIs   │
│  (React)    │         │  (Flask)    │         │                  │
│             │         │             │         │  - PolisORBIS    │
│  Port 5173  │◀────────│  Port 5000  │◀────────│  - BCause        │
│             │         │             │         │  - DR            │
└─────────────┘         └─────────────┘         └──────────────────┘
      │                        │
      │                        │
      ▼                        ▼
┌─────────────┐         ┌─────────────┐
│  Firebase   │         │   Cache     │
│             │         │  (Optional) │
│  - Auth     │         └─────────────┘
│  - Firestore│
│  - Storage  │
└─────────────┘
```

## Frontend (React + TypeScript + Vite)

**Location:** `/`

**Tech Stack:**
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Firebase SDK
- React Router

**Key Directories:**
- `src/adapters/` - API adapters that communicate with backend
- `src/components/` - Reusable UI components
- `src/pages/` - Route pages
- `src/services/` - Firebase and business logic
- `src/hooks/` - Custom React hooks

**Development:**
```bash
npm run dev  # Runs on http://localhost:5173
```

## Backend (Python + Flask)

**Location:** `/backend`

**Tech Stack:**
- Python 3.11
- Flask
- Flask-CORS
- Requests

**Purpose:**
- Acts as a proxy to external APIs to solve CORS issues
- Provides a unified REST API for all data sources
- Can add caching, rate limiting, and data transformation

**Development:**
```bash
cd backend
python app.py  # Runs on http://localhost:5000
```

**Production:**
```bash
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## Data Flow

### Importing PolisORBIS Data

1. **User Input:** User enters conversation ID in Admin panel
2. **Frontend:** Calls `/api/polis/full/{conversation_id}` on backend
3. **Backend:** Fetches data from three PolisORBIS endpoints:
   - `/api/v3/conversations?conversation_id={id}`
   - `/api/v3/comments?conversation_id={id}&...`
   - `/api/v3/math/pca2?conversation_id={id}&...`
4. **Backend:** Combines all data and returns to frontend
5. **Frontend:** Processes data and creates Resource in Firestore
6. **Firestore:** Stores resource with all metadata

### Creating a Story

1. User navigates to Story Editor
2. Drags resources from Resource Pool to canvas
3. Adds text elements and configures styles
4. Frontend auto-saves slides to Firestore
5. User previews in Story Player
6. User exports to standalone HTML file

## API Endpoints

### Backend API

**Health:**
- `GET /health`

**PolisORBIS:**
- `GET /api/polis/full/{conversation_id}` - Get all data (recommended)
- `GET /api/polis/conversations/{conversation_id}` - Metadata only
- `GET /api/polis/comments/{conversation_id}` - Comments only
- `GET /api/polis/math/{conversation_id}` - PCA data only

**BCause:**
- `GET /api/bcause/discussions/{discussion_id}` - (TODO: implement)

**DemocraticReflection:**
- `GET /api/dr/experiments/{experiment_id}` - (TODO: implement)

## Deployment

### Development (Local)

1. **Start Backend:**
   ```bash
   cd backend
   chmod +x start.sh
   ./start.sh
   ```

2. **Start Frontend:**
   ```bash
   npm run dev
   ```

3. **Access:** http://localhost:5173

### Production

**Backend:**
- Deploy to Heroku, Railway, or any Python hosting
- Use Gunicorn as WSGI server
- Set environment variables for API URLs

**Frontend:**
- Build: `npm run build`
- Deploy to Firebase Hosting, Vercel, or Netlify
- Update backend URL in adapter configuration

**Firebase:**
- Deploy rules: `firebase deploy --only firestore:rules,storage`
- Configure authentication providers

## Environment Variables

**Frontend (.env):**
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_BACKEND_URL=http://localhost:5000  # Backend API URL
```

**Backend (.env):**
```
FLASK_ENV=development
FLASK_DEBUG=True
POLIS_BASE_URL=https://polisorbis.copernicani.it/api/v3
```

## Security Considerations

1. **CORS:** Backend properly configured for frontend origin
2. **API Keys:** Never expose in frontend, use backend proxy
3. **Firebase Rules:** Enforce user-based access control
4. **Rate Limiting:** Consider adding to backend for external APIs
5. **Input Validation:** Backend validates all conversation IDs

## Performance

- Backend caching can be added for frequently accessed data
- Frontend uses React.memo and useMemo for optimization
- Firestore queries are optimized with proper indexing
- Images served from Firebase Storage CDN

## Monitoring

- Backend logs all requests to stdout
- Frontend logs important operations to console
- Firebase Analytics can track user behavior
- Consider adding Sentry for error tracking
