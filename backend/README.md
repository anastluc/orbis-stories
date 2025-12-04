# Orbis Stories Backend API

Python Flask backend proxy for fetching data from external APIs (PolisORBIS, BCause, DemocraticReflection).

This backend solves CORS issues and provides a unified API for the frontend.

## Setup

1. **Create virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables:**
   ```bash
   # Copy the example .env file
   cp .env.example .env

   # Edit .env and set your BCause auth token
   nano .env  # or use any text editor
   ```

   **Important:** Set `BCAUSE_AUTH_TOKEN` in `.env` file:
   ```
   BCAUSE_AUTH_TOKEN=your-actual-bearer-token-here
   ```

4. **Run development server:**
   ```bash
   python app.py
   ```

   The server will start on `http://localhost:5000`

   You should see:
   ```
   BCause Auth Token: ✓ Set
   ```

   If you see `✗ Not Set`, the BCause API will not work.

## API Endpoints

### Health Check
- `GET /health` - Check if server is running

### PolisORBIS

- `GET /api/polis/conversations/<conversation_id>` - Fetch conversation metadata
- `GET /api/polis/comments/<conversation_id>` - Fetch comments
- `GET /api/polis/math/<conversation_id>` - Fetch PCA/math data
- `GET /api/polis/full/<conversation_id>` - Fetch all data in one request (recommended)

**Example:**
```bash
curl http://localhost:5000/api/polis/full/7w2ycbfmdd
```

### BCause

- `GET /api/bcause/discussions` - Fetch all discussions
- `GET /api/bcause/contributions/<discussion_id>` - Fetch contributions
- `GET /api/bcause/participants/<discussion_id>` - Fetch participants
- `GET /api/bcause/full/<discussion_id>` - Fetch all data in one request (recommended)

**Example:**
```bash
curl http://localhost:5000/api/bcause/full/YOUR_DISCUSSION_ID
```

**Authentication:**
BCause API requires Bearer token authentication. Set the `BCAUSE_AUTH_TOKEN` environment variable:

```bash
export BCAUSE_AUTH_TOKEN="your-token-here"
```

Or update `app.py` directly (line 25)

### DemocraticReflection

- `GET /api/dr/experiments/<experiment_id>` - Fetch experiment data
  - *Note: Currently returns mock data - implement actual DR API integration*

## Production Deployment

### Using Gunicorn

```bash
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Using Docker

```bash
docker build -t orbis-backend .
docker run -p 5000:5000 orbis-backend
```

## CORS

CORS is enabled for all origins in development. For production, configure specific origins in `app.py`:

```python
CORS(app, origins=['https://your-frontend-domain.com'])
```

## Environment Variables

Create a `.env` file for configuration:

```
FLASK_ENV=development
FLASK_DEBUG=True
POLIS_BASE_URL=https://polisorbis.copernicani.it/api/v3
BCAUSE_BASE_URL=https://api.bcause.example.com
DR_BASE_URL=https://api.democraticreflection.example.com
```

## Development

The server uses Flask's built-in development server. It will auto-reload on code changes.

## Logging

Logs are printed to stdout. Adjust logging level in `app.py`:

```python
logging.basicConfig(level=logging.DEBUG)
```
