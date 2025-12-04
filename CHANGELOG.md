# Changelog

## 2024-11-29 - PolisORBIS & BCause Integration

### 🐛 Fixes

**Fixed Firestore undefined value error**
- Issue: `FirebaseError: Function addDoc() called with invalid data. Unsupported field value: undefined`
- Solution: Added `removeUndefined()` helper function to recursively strip undefined values before saving to Firestore
- Location: `src/components/AdminImportPanel.tsx`
- Impact: All imports now work correctly without Firestore errors

### ✨ New Features

**BCause API Integration (Fully Implemented)**

Backend (`backend/app.py`):
- ✅ `GET /api/bcause/discussions` - Fetch all discussions
- ✅ `GET /api/bcause/contributions/<discussion_id>` - Fetch contributions with voting
- ✅ `GET /api/bcause/participants/<discussion_id>` - Fetch participants
- ✅ `GET /api/bcause/full/<discussion_id>` - Combined endpoint (recommended)
- ✅ Bearer token authentication support

Frontend (`src/adapters/bcause.ts`):
- ✅ Full BCause adapter implementation
- ✅ Fetches contributions (positions, arguments for/against)
- ✅ Fetches participant data
- ✅ Generates analysis with sentiment, upvote stats, top contributions
- ✅ Bulk import with graceful error handling
- ✅ Integrated into Admin Import UI

**Data Structure:**
```typescript
{
  id: discussionId,
  title: "Discussion title",
  contributions: [
    { id, text, type: 'position' | 'argument_for' | 'argument_against', upvotes, authorId }
  ],
  positions: [...],
  argumentsFor: [...],
  argumentsAgainst: [...],
  participants: [{ id, pseudo }],
  metadata: {
    source: 'BCause',
    totalContributions,
    totalParticipants,
    positionsCount,
    argumentsForCount,
    argumentsAgainstCount
  }
}
```

### 📝 API Documentation

**BCause API Endpoints:**

Base URL: `https://bcause-ai-enhancement.services/orbis-bcause-api`

Backend Proxy URL: `http://localhost:5000/api/bcause`

**Authentication:**
Create `.env` file in `backend/` directory:
```bash
cd backend
cp .env.example .env
nano .env  # Edit and set BCAUSE_AUTH_TOKEN
```

Contents of `.env`:
```env
BCAUSE_AUTH_TOKEN=your-actual-bearer-token-here
```

The backend will automatically load this on startup.

### 🧪 Testing

**PolisORBIS (Working):**
1. Go to Project Admin → PolisORBIS tab
2. Enter conversation ID: `7w2ycbfmdd`
3. Click "Import Conversations"
4. ✅ Data successfully imported to Firestore

**BCause (Ready to Test):**
1. Set `BCAUSE_AUTH_TOKEN` environment variable
2. Restart backend: `cd backend && python app.py`
3. Go to Project Admin → BCause tab
4. Enter discussion ID from your BCause instance
5. Click "Import Discussions"
6. Data will be fetched and saved to Firestore

### 📊 Import Progress

Both PolisORBIS and BCause importers now show:
- ⏳ Progress indicator while fetching
- ✅ Success count with detailed message
- ❌ Error messages with failure count
- 📝 Detailed console logging for debugging

### 🔧 Technical Improvements

1. **Undefined Value Handler**
   - Recursively removes undefined values from nested objects/arrays
   - Prevents Firestore errors
   - Used in both PolisORBIS and BCause importers

2. **Error Handling**
   - Graceful handling of partial failures
   - Continues importing even if some IDs fail
   - Detailed error logging to console

3. **Backend Proxy**
   - Solves CORS issues
   - Unified API endpoints
   - Single request for all data (`/full/` endpoints)

### 📖 Documentation Updated

- `backend/README.md` - Added BCause endpoints and authentication
- `ARCHITECTURE.md` - Backend proxy architecture
- `QUICKSTART.md` - Step-by-step setup guide

### 🚀 Next Steps

**To Enable BCause:**
1. Obtain Bearer token from BCause admin
2. Set `BCAUSE_AUTH_TOKEN` environment variable
3. Restart backend
4. Test import with a discussion ID

**To Implement DR:**
- Add DR API endpoints to `backend/app.py`
- Create `src/adapters/democratic-reflection.ts` adapter
- Follow same pattern as PolisORBIS/BCause
