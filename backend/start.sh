#!/usr/bin/env bash
# TalentMind AI – Backend startup script

set -e

echo "============================================"
echo "  TalentMind AI – Backend"
echo "============================================"

# Check Python
if ! command -v python3 &>/dev/null; then
  echo "❌  Python 3 not found. Please install Python 3.10+"
  exit 1
fi

PYTHON_VERSION=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
echo "✅  Python $PYTHON_VERSION detected"

# Create venv if not exists
if [ ! -d ".venv" ]; then
  echo "📦  Creating virtual environment..."
  python3 -m venv .venv
fi

# Activate
source .venv/bin/activate

# Install deps
echo "📦  Installing dependencies..."
pip install -q --upgrade pip
pip install -q -r requirements.txt

# Copy env if not present
if [ ! -f ".env" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env
    echo "⚠️   Created .env from .env.example"
    echo "     → Please set OPENROUTER_API_KEY in backend/.env"
  fi
fi

# Warn if no API key
if [ -f ".env" ]; then
  KEY=$(grep OPENROUTER_API_KEY .env | cut -d= -f2)
  if [ -z "$KEY" ] || [ "$KEY" = "your_openrouter_api_key_here" ]; then
    echo ""
    echo "⚠️  WARNING: OPENROUTER_API_KEY is not set in backend/.env"
    echo "    Semantic analysis will use fallback mode."
    echo ""
  fi
fi

echo ""
echo "🚀  Starting FastAPI server on http://localhost:8000"
echo "    API Docs: http://localhost:8000/docs"
echo ""

uvicorn main:app --host 0.0.0.0 --port 8000 --reload
