#!/bin/bash

# Orbis Stories Backend - Start Script

echo "Starting Orbis Stories Backend API..."

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install/update dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo ""
    echo "⚠️  .env file not found!"
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo ""
    echo "✏️  Please edit .env and set your BCAUSE_AUTH_TOKEN"
    echo "   nano .env"
    echo ""
    read -p "Press Enter to continue after editing .env, or Ctrl+C to exit..."
fi

# Start Flask server
echo ""
echo "Starting Flask server on http://localhost:5000"
echo ""
python app.py
