#!/usr/bin/env bash
# TalentMind AI – Start both backend and frontend

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║          TalentMind AI  🧠                 ║"
echo "║   Intelligent Candidate Discovery          ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Check .env in backend
if [ ! -f "backend/.env" ]; then
  if [ -f "backend/.env.example" ]; then
    cp backend/.env.example backend/.env
    echo "⚠️   Created backend/.env — set your OPENROUTER_API_KEY!"
    echo ""
  fi
fi

# Start backend in background
echo "▶  Starting backend (port 8000)..."
cd backend
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
cd ..

sleep 3

# Start frontend
echo "▶  Starting frontend (port 3000)..."
cd frontend
if [ ! -f ".env.local" ]; then
  echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
fi
npm install --legacy-peer-deps --silent
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅  TalentMind AI is running!"
echo ""
echo "   Frontend:  http://localhost:3000"
echo "   Backend:   http://localhost:8000"
echo "   API Docs:  http://localhost:8000/docs"
echo ""
echo "   Press Ctrl+C to stop both servers"
echo ""

# Wait and cleanup
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT INT TERM
wait
