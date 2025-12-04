# Orbis Stories

A React + Firebase web application for creating Instagram-style stories from external data sources (BCause, DemocraticReflection, PolisORBIS).

## Features

- **Multi-source Data Import**: Import discussions, events, and polls from BCause, Democratic Reflection, and PolisORBIS
- **AI Analysis Integration**: Fetch and store AI-generated analysis widgets from BCause
- **Tree-based Resource Management**: Organized view of discussions with expandable analysis types
- **Drag & Drop Story Editor**: Visual canvas with draggable/resizable elements
- **Resource Pool**: Horizontal strip showing fetched analyses ready to add to slides
- **Asset Management**: Upload and preview images, documents, and other media files
- **Story Management**: Create, edit, and delete stories with auto-save
- **Firebase Backend**: Authentication, Firestore database, and Storage
- **Python Proxy Server**: Backend API proxy for external data sources

## Tech Stack

### Frontend
- **Framework**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: React Context API + Custom Hooks
- **Database**: Firebase Firestore
- **Storage**: Firebase Storage
- **Auth**: Firebase Authentication (Email/Password + Google)

### Backend
- **Proxy Server**: Python Flask (CORS-enabled)
- **External APIs**: BCause, PolisORBIS, Democratic Reflection

## Architecture

### Data Flow

1. **Discussion Loading**: Add a discussion by ID → Fetches available analyses from external API → Stores in Firestore
2. **Analysis Fetching**: Click "Fetch" on an analysis → Retrieves data from external API → Creates resource in pool
3. **Story Creation**: Resources appear in horizontal strip → Drag to canvas → Position/resize elements
4. **Auto-save**: All changes automatically saved to Firestore

### Data Storage

```
Firestore Structure:
├── projects/{projectId}
│   ├── discussions/{discussionId}      # Loaded discussions with available analyses
│   │   ├── source: "BCause" | "DR" | "PolisORBIS"
│   │   ├── sourceId: external ID
│   │   ├── title: string
│   │   └── availableAnalyses: [
│   │       { type: string, label: string, status: "available" | "fetching" | "fetched", resourceId?: string }
│   │   ]
│   └── stories/{storyId}               # Story definitions
│       ├── title: string
│       ├── slides: [
│       │   { id, durationMs, transition, elements: [...] }
│       │ ]
│       └── timestamps
│
└── resources/{resourceId}               # Fetched analyses (top-level collection)
    ├── projectId: string
    ├── source: "BCause" | "DR" | "PolisORBIS"
    ├── type: "analysis"
    ├── title: string
    ├── metadata: { analysisType, discussionId, ... }
    └── raw: { data: { ...actual analysis data... } }
```

## Setup

### 1. Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Firebase account

### 2. Clone and Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..
```

### 3. Firebase Configuration

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication:
   - Email/Password provider
   - Google provider
3. Create a Firestore database (start in test mode, we'll add security rules)
4. Create a Storage bucket
5. Copy your Firebase configuration:

```bash
cp .env.example .env
```

Edit `.env` with your Firebase credentials:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Backend Configuration

Create `backend/.env`:

```env
# External API Keys
BCAUSE_AUTH_TOKEN=your_bcause_token

# API Base URLs (usually don't need to change these)
POLIS_BASE_URL=https://polisorbis.copernicani.it/api/v3
BCAUSE_BASE_URL=https://bcause-ai-enhancement.services/orbis-bcause-api
DR_BASE_URL=https://democratic-reflection-events.web.app/events
```

### 5. Deploy Firestore Security Rules

```bash
firebase deploy --only firestore:rules
```

### 6. Run Development Servers

**Terminal 1 - Frontend:**
```bash
npm run dev
```
Frontend available at `http://localhost:5173`

**Terminal 2 - Backend Proxy:**
```bash
cd backend
python app.py
```
Backend available at `http://localhost:5000`

### 7. Build for Production

```bash
npm run build
```

## Project Structure

```
orbis-stories/
├── src/
│   ├── adapters/              # External API adapters
│   │   ├── bcause.ts          # BCause API integration
│   │   ├── polis-orbis.ts     # PolisORBIS API integration
│   │   └── democratic-reflection.ts  # DR API integration
│   ├── components/
│   │   ├── editor/            # Story editor components
│   │   │   ├── Canvas.tsx     # Main editing canvas
│   │   │   ├── SlideList.tsx  # Slide thumbnail list
│   │   │   └── Inspector.tsx  # Element properties panel
│   │   ├── AdminImportPanel.tsx  # Tree-based resource import UI
│   │   ├── AssetUpload.tsx    # File upload component
│   │   └── ...
│   ├── contexts/              # React contexts
│   │   └── AuthContext.tsx    # Firebase auth provider
│   ├── hooks/                 # Custom React hooks
│   │   └── useStory.ts        # Story management hook
│   ├── lib/                   # Utilities and configs
│   │   └── firebase.ts        # Firebase initialization
│   ├── pages/                 # Page components
│   │   ├── ProjectAdmin.tsx   # Project management page
│   │   ├── StoryEditor.tsx    # Main story editor
│   │   └── ...
│   ├── services/              # Backend services
│   │   ├── resources.ts       # Resource CRUD operations
│   │   ├── stories.ts         # Story CRUD operations
│   │   ├── discussions.ts     # Discussion metadata management
│   │   └── storage.ts         # Firebase Storage operations
│   ├── types/                 # TypeScript definitions
│   │   └── index.ts
│   └── utils/                 # Utility functions
│       └── mockAnalyses.ts    # Mock data generator
├── backend/
│   └── app.py                 # Flask proxy server
├── firestore.rules            # Firestore security rules
└── package.json
```

## Key Components

### AdminImportPanel
Tree-structured UI for importing data:
- Expandable sources (BCause, DR, PolisORBIS)
- Expandable discussions within each source
- Individual "Fetch" buttons for each analysis type
- Status indicators (available/fetching/fetched)

### Story Editor
Full-featured visual editor:
- **SlideList**: Thumbnail view of all slides
- **Canvas**: 1920×1080 editing area with drag/drop
- **Inspector**: Element properties and slide settings
- **Resource Strip**: Horizontal bar showing available analyses

### Canvas Features
- Click to select elements
- Drag to move selected elements
- 8-handle resize system (corners + edges)
- Text editing with contentEditable
- Visual selection indicators

## API Integration

### BCause
- **Base URL**: `https://bcause-ai-enhancement.services/orbis-bcause-api`
- **Analysis Endpoint**: `/discussion/{id}/analysis`
- **Returns**: Report with multiple widget types (11 types including summary, themes, sentiment analysis, etc.)
- **Storage Format**: Each widget stored as separate resource with full data in `raw.data`

### PolisORBIS
- **Base URL**: `https://polisorbis.copernicani.it/api/v3`
- **Endpoints**: `/conversations`, `/comments`, `/math/pca2`
- **Analysis Types**: Opinion groups, consensus items, voting patterns

### Democratic Reflection
- **Base URL**: `https://democratic-reflection-events.web.app/events`
- **Files**: `analysis.json`, `transcript.json`, `reflections.csv`, `cards.json`
- **Note**: Current URL pattern returns HTML; may need Firebase Storage URLs

## Development Status

**Completed:**
- ✅ Project scaffold (Vite + React + TypeScript)
- ✅ Firebase Authentication (Email + Google)
- ✅ Project creation and management
- ✅ Tree-based import UI with discussion loading
- ✅ BCause integration with AI analysis widgets
- ✅ PolisORBIS integration
- ✅ Democratic Reflection integration (partial - needs correct file URLs)
- ✅ Resource pool with analysis fetching
- ✅ Story editor with drag & drop
- ✅ Element selection, dragging, and resizing
- ✅ Asset upload with preview/thumbnail grid
- ✅ Story list with delete functionality
- ✅ Auto-save with status indicator
- ✅ Python backend proxy server
- ✅ Firestore security rules

**In Progress:**
- 🔄 Democratic Reflection file access (needs correct URLs)

**Todo:**
- ⏳ Story player with Instagram-style transitions
- ⏳ Export to self-contained HTML bundles
- ⏳ Analysis data visualization components
- ⏳ Advanced search and filtering
- ⏳ Collaboration features
- ⏳ Tests and CI/CD setup

## Usage Guide

### 1. Create a Project
1. Sign in with Google or Email
2. Click "Create New Project"
3. Enter project name and description

### 2. Import Data
1. Go to Project Admin
2. Expand a source (BCause, DR, or PolisORBIS)
3. Click "+ Add Discussion/Event/Conversation"
4. Enter the external ID
5. Available analyses will appear automatically

### 3. Fetch Analyses
1. Expand a discussion to see available analyses
2. Click "Fetch" on any analysis type
3. Wait for fetching to complete (status turns green)
4. Analysis appears in Resource Pool

### 4. Create a Story
1. Click "Create New Story" in Project Admin
2. Add slides using the "+" button
3. Click analyses in the Resource Strip to add to canvas
4. Drag and resize elements
5. Add text using "+ Text" button
6. Story auto-saves

### 5. Upload Assets
1. Go to Project Admin → Upload Assets section
2. Drag & drop or click to upload images/files
3. View thumbnails in the asset grid below
4. Uploaded assets appear in Resource Pool

## Troubleshooting

### Backend Proxy Issues
If external APIs fail:
1. Check that backend is running on `http://localhost:5000`
2. Verify `.env` has correct API tokens
3. Check backend logs for specific error messages

### Firestore Permission Errors
If you get permission denied:
1. Deploy security rules: `firebase deploy --only firestore:rules`
2. Verify you're signed in as project owner
3. Check Firebase Console → Firestore → Rules

### DR File Access Issues
Democratic Reflection files currently return HTML:
- The provided URLs point to a web app, not direct files
- You may need Firebase Storage URLs or backend API endpoints
- Contact DR team for correct file access URLs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Open an issue on GitHub
- Contact the development team

---

**Built with ❤️ for democratic deliberation and civic engagement**
