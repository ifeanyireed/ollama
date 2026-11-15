# Installation & Setup Guide

The project is structured into two clean directories:
- `backend/`: Go server, PostgreSQL migrations, Ollama client, Task engine, Voice pipeline.
- `frontend/`: Next.js 15, React 19, Tailwind CSS v4, Nexa Liquid-Glass UI.

---

## Step 1: Initialize Database & Schema
```bash
# Ensure local_ai database exists
createdb -h localhost local_ai

# Apply relational schema and seed default agents
cd backend
psql -h localhost -d local_ai -f migrations/001_initial_schema.sql
psql -h localhost -d local_ai -f migrations/002_seed_agents.sql
```

---

## Step 2: Build & Start Go Server
```bash
cd backend
go build -o bin/server ./cmd/server
./bin/server
```
The Go API server listens on `http://0.0.0.0:8000`.

---

## Step 3: Install & Start Frontend (Nexa Styling)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in Safari or Chrome.

---

## Unified Management
To run all background services together:
```bash
# Start PostgreSQL, Ollama, Go backend, and Next.js frontend
./scripts/start.sh

# Stop all services
./scripts/stop.sh

# Create verified database backup
./scripts/backup.sh
```
