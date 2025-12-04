# Orbis Stories - Quick Start Guide

## Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Firebase project (for authentication and data storage)

## Step 1: Backend Setup

The backend proxy is required to fetch data from external APIs (solves CORS issues).

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
# venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Edit .env and set your BCause auth token
nano .env  # or use any text editor
```

**Important:** Edit `.env` and set `BCAUSE_AUTH_TOKEN`:
```env
BCAUSE_AUTH_TOKEN=your-actual-bearer-token-here
```

```bash
# Start backend server
python app.py
```

✅ Backend should now be running on **http://localhost:5000**

You should see in the logs:
```
BCause Auth Token: ✓ Set
```

Test it: http://localhost:5000/health

## Step 2: Frontend Setup

```bash
# Navigate back to project root
cd ..

# Install dependencies
npm install

# Create .env file from template
cp .env.example .env

# Edit .env with your Firebase credentials
nano .env  # or use any text editor
```

**Important:** Make sure your `.env` file has the correct Firebase credentials:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=orbis-stories  # Must match Firebase project
VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

```bash
# Start frontend development server
npm run dev
```

✅ Frontend should now be running on **http://localhost:5173**

## Step 3: Firebase Rules Deployment

Deploy Firestore and Storage security rules:

```bash
# Login to Firebase
firebase login

# Deploy rules
firebase deploy --only firestore:rules,storage
```

## Step 4: Test PolisORBIS Import

1. Open http://localhost:5173
2. Sign up / Sign in
3. Create a new project
4. Navigate to **Project Admin**
5. Click **PolisORBIS** tab
6. Enter conversation ID: `7w2ycbfmdd`
7. Click **Import Conversations**

✅ You should see the import progress and success message!

## Running Both Servers

You need **two terminal windows**:

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python app.py
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

## Troubleshooting

### Backend not starting?

- Check Python version: `python3 --version` (should be 3.11+)
- Check if virtual environment is activated (you should see `(venv)` in terminal)
- Check if port 5000 is already in use

### Frontend can't connect to backend?

- Verify backend is running on http://localhost:5000
- Check browser console for errors
- Verify CORS is not blocked

### Import fails?

- Check backend logs in the terminal
- Verify conversation ID is correct
- Test backend directly: http://localhost:5000/api/polis/full/7w2ycbfmdd

### Firebase errors?

- Verify `.env` file has correct credentials
- Check Firebase Console for enabled authentication methods
- Deploy Firestore rules: `firebase deploy --only firestore:rules`

## Production Deployment

See [ARCHITECTURE.md](./ARCHITECTURE.md) for production deployment instructions.

## Next Steps

Once everything is running:

1. **Import Data:** Use the Admin panel to import from PolisORBIS
2. **Browse Resources:** Check the Resource Pool to see imported data
3. **Create Stories:** Use the Story Editor to create presentations
4. **Preview:** Test the Story Player
5. **Export:** Download standalone HTML files

## Development Tips

- Backend auto-reloads on code changes (Flask debug mode)
- Frontend auto-reloads on code changes (Vite HMR)
- Check browser console and terminal for logs
- Use Chrome DevTools Network tab to debug API calls

## Common Commands

```bash
# Backend
cd backend
python app.py                    # Start server
pip install -r requirements.txt  # Install deps

# Frontend
npm run dev                      # Start dev server
npm run build                    # Build for production
npm run preview                  # Preview production build

# Firebase
firebase deploy --only firestore:rules  # Deploy Firestore rules
firebase deploy --only storage          # Deploy Storage rules
firebase deploy --only hosting          # Deploy frontend
```
