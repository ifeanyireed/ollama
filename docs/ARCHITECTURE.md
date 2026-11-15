# System Architecture

## Overview
The Local Multi-Agent Research Platform is structured as a **Modular Monolith** designed for high reliability, fast local iteration, and low operational overhead. It eliminates external cloud AI costs and guarantees total data privacy.

## Core Components

### 1. Go Backend (`cmd/server`, `internal/`)
- **API Server (`internal/api`)**: High-performance HTTP router built with Chi. Handles REST requests, Server-Sent Events (SSE) for streaming model tokens, CORS policies, and request tracking.
- **Ollama Provider (`internal/ollama`)**: Controlled HTTP client interfacing with `http://127.0.0.1:11434`. Implements strict concurrency gating (default: 1 concurrent model inference) to protect the 16GB host RAM against out-of-memory crashes.
- **Database Layer (`internal/database`)**: High-throughput connection pooling via `github.com/jackc/pgx/v5/pgxpool`.
- **Task Coordinator & Queue (`internal/coordinator`, `internal/tasks`)**: PostgreSQL-backed job queue leveraging row locking (`FOR UPDATE SKIP LOCKED`), checkpoints, retries, and worker heartbeat leases.
- **Research Engine (`internal/research`, `internal/browser`, `internal/enrichment`)**: Manages batch entity processing, search engine queries, headless Chrome CDP automation, and verification pipelines.
- **Academic Engine (`internal/academic`)**: Manages educational curriculum alignment (NERDC default), lesson note synthesis, and pedagogical reviews.
- **Voice Pipeline (`internal/voice`)**: Future integration point with local `whisper.cpp` (STT) and `Piper` (TTS).

### 2. PostgreSQL 14 Database
- Relational schema with referential integrity.
- JSONB columns for flexible agent payloads, checkpoints, and enriched metadata.
- Indexed status columns for queue performance.

### 3. Frontend Application (`frontend/`)
- Built on Next.js 16 + React 19 + Tailwind CSS v4.
- Implements the **Nexa Liquid-Glass** visual design system from `nexa_ng`.
- Works on Safari (MacBook 2015, iPhone) and modern desktop browsers.
