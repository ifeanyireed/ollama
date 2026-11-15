# Local Multi-Agent AI Research & Productivity Platform

A high-performance, private, locally hosted AI assistant and multi-agent research platform engineered for local execution on macOS (Intel Core i9, 16GB RAM) with zero cloud dependencies.

## Clean Directory Separation
```text
ollama/
├── backend/                  # Modular Go API, PostgreSQL persistence, Task & Voice Engines
│   ├── cmd/server/           # Application entrypoint
│   ├── internal/             # Domain packages (api, database, tasks, voice, ollama, etc.)
│   ├── migrations/           # Versioned PostgreSQL migrations
│   ├── bin/                  # Compiled binary (bin/server)
│   ├── storage/              # Local file artifacts & audio WAV files
│   ├── logs/                 # Runtime logs
│   ├── backups/              # Verified PostgreSQL database dumps
│   ├── go.mod / go.sum
│   └── .env
├── frontend/                 # Next.js 15 + React 19 + Tailwind v4 (Nexa Liquid-Glass UI)
│   ├── src/
│   │   ├── app/              # App router & pages
│   │   └── components/nexa/  # Nexa buttons, cards, badges, voice HUD, workspaces
│   ├── package.json
│   └── tsconfig.json
├── scripts/                  # Unified start, stop, and backup automation
│   ├── start.sh
│   ├── stop.sh
│   └── backup.sh
├── docs/                     # Architectural, operational, and security documentation
└── README.md
```

---

## Quick Start

### 1. Start the Go Backend
```bash
cd backend
./bin/server
# Or compile and run:
# go build -o bin/server ./cmd/server && ./bin/server
```
The Go server listens on `http://0.0.0.0:8000`.

### 2. Start the Nexa Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in Safari or Chrome.

### 3. Unified Background Startup
Or launch both in the background with a single command:
```bash
./scripts/start.sh
```

---

## Documentation
- [System Architecture](docs/ARCHITECTURE.md)
- [Installation Guide](docs/INSTALLATION.md)
- [Configuration Reference](docs/CONFIGURATION.md)
- [Database Schema & Migrations](docs/DATABASE.md)
- [Agent Definitions & Prompts](docs/AGENTS.md)
- [Security Guidelines](docs/SECURITY.md)
- [Backup & Disaster Recovery](docs/BACKUP_AND_RECOVERY.md)
- [REST & Streaming API Reference](docs/API.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Development Log](docs/DEVELOPMENT_LOG.md)
