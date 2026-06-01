#!/usr/bin/env bash
# TalentMind AI – Frontend startup script

set -e

echo "============================================"
echo "  TalentMind AI – Frontend"
echo "============================================"

# Check Node
if ! command -v node &>/dev/null; then
  echo "❌  Node.js not found. Please install Node.js 18+"
  exit 1
fi

NODE_VERSION=$(node -v)
echo "✅  Node.js $NODE_VERSION detected"

# Copy env
if [ ! -f ".env.local" ]; then
  if [ -f ".env.local.example" ]; then
    cp .env.local.example .env.local
    echo "✅  Created .env.local"
  fi
fi

# Install deps
echo "📦  Installing npm packages..."
npm install --legacy-peer-deps

echo ""
echo "🚀  Starting Next.js on http://localhost:3000"
echo ""

npm run dev
