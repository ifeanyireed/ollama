#!/usr/bin/env bash
# Unified Service Shutdown Script
# Local AI Multi-Agent Research Platform

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "Stopping Local AI Platform services..."

# Stop Go Server
if [ -f "$ROOT_DIR/backend/logs/server.pid" ]; then
    PID=$(cat "$ROOT_DIR/backend/logs/server.pid")
    if kill -0 "$PID" 2>/dev/null; then
        echo "Stopping Go Server (PID: $PID)..."
        kill -15 "$PID" 2>/dev/null || true
    fi
    rm -f "$ROOT_DIR/backend/logs/server.pid"
fi

# Stop Frontend
if [ -f "$ROOT_DIR/backend/logs/frontend.pid" ]; then
    PID=$(cat "$ROOT_DIR/backend/logs/frontend.pid")
    if kill -0 "$PID" 2>/dev/null; then
        echo "Stopping Frontend (PID: $PID)..."
        kill -15 "$PID" 2>/dev/null || true
    fi
    rm -f "$ROOT_DIR/backend/logs/frontend.pid"
fi

# Clean up any orphaned processes on port 8000 / 3000
lsof -ti:8000 | xargs kill -9 2>/dev/null || true
lsof -ti:3000 | xargs kill -9 2>/dev/null || true

echo "✓ All application services stopped."
