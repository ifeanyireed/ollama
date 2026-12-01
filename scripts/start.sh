#!/usr/bin/env bash
# Unified Service Startup Script
# Local AI Multi-Agent Research Platform

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "=========================================================="
echo " Starting Local AI Multi-Agent Platform (Intel i9 / 16GB)"
echo "=========================================================="

# 1. Verify PostgreSQL
echo "[1/4] Checking PostgreSQL..."
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "Starting PostgreSQL via Homebrew..."
    brew services start postgresql@14
    sleep 2
fi
echo "✓ PostgreSQL is online."

# 2. Verify Ollama
echo "[2/4] Checking Ollama..."
if ! curl -s http://127.0.0.1:11434/ >/dev/null 2>&1; then
    echo "Starting Ollama..."
    open /Applications/Ollama.app || ollama serve &
    sleep 3
fi
echo "✓ Ollama AI runtime is online."

# 3. Build & Launch Go Backend
echo "[3/4] Starting Go Backend on port 8000..."
cd "$ROOT_DIR/backend"
mkdir -p logs bin storage backups storage/voice
if [ ! -f "bin/server" ] || [ -n "$(find . -name "*.go" -newer bin/server 2>/dev/null)" ]; then
    echo "Compiling latest Go binary..."
    go build -o bin/server ./cmd/server
fi

# Run in background if not already running
if ! lsof -i :8000 >/dev/null 2>&1; then
    nohup ./bin/server > logs/server.log 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > logs/server.pid
    echo "✓ Go Backend running (PID: $SERVER_PID, Port: 8000)."
else
    echo "✓ Go Backend is already listening on port 8000."
fi

# 4. Start Next.js Frontend
echo "[4/4] Starting Frontend UI on port 3000..."
cd "$ROOT_DIR/frontend"
mkdir -p "$ROOT_DIR/backend/logs"
if ! lsof -i :3000 >/dev/null 2>&1; then
    nohup npm run dev > "$ROOT_DIR/backend/logs/frontend.log" 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > "$ROOT_DIR/backend/logs/frontend.pid"
    echo "✓ Frontend running (PID: $FRONTEND_PID, Port: 3000)."
else
    echo "✓ Frontend is already listening on port 3000."
fi

echo ""
echo "=========================================================="
echo "🎉 Platform Ready!"
echo "Local Dashboard:      http://localhost:3000"
echo "Mobile / 2015 Safari: http://$(ipconfig getifaddr en0 2>/dev/null || echo '<YOUR-LOCAL-IP>'):3000"
echo "Go REST API:          http://localhost:8000"
echo "Logs:                 backend/logs/server.log & backend/logs/frontend.log"
echo "=========================================================="
