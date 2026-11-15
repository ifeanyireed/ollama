# Database Schema & Relational Design

The platform uses **PostgreSQL 14** as its sole database engine. No SQLite or secondary databases are permitted.

## Relational Architecture

### 1. System & Configuration
- **`system_settings`**: Key-value JSONB store for global runtime tuning (e.g. concurrency limits, default prompts).
- **`model_registry`**: Catalogs installed Ollama models, context lengths, parameter sizes, and availability flags.
- **`agent_definitions`**: Seeded logical agents, role summaries, system prompts, default model associations, capabilities, and permitted tool lists.

### 2. Conversations & Real-Time Messaging
- **`conversations`**: Conversation sessions, titles, creation timestamps.
- **`messages`**: Dialogue history, agent attribution, token metrics, inference durations (ms), and optional audio paths for push-to-talk voice responses.

### 3. Task Management & Concurrency
- **`tasks`**: Persistent background jobs (`queued`, `running`, `paused`, `completed`, `failed`, `cancelled`), worker leases (`locked_by`, `locked_at`), progress percentages, and idempotency keys.
- **`task_steps`**: Granular sub-steps for research workflows.
- **`task_events`**: Live event stream for task tracking.
- **`task_checkpoints`**: Intermediate state checkpoints enabling resumption of interrupted or paused jobs without restarting from scratch.

### 4. Research & Enrichment
- **`research_projects`**: Grouped research directives (e.g. School Enrichment, Academic Research).
- **`research_batches`**: Batched jobs processing CSV records in manageable chunks.
- **`research_records`**: Enriched institution records (official website, phone, email, physical address, proprietor, confidence score, and verification status: `verified`, `not_verified`, `not_found`, `not_publicly_available`, `conflicting_sources`).
- **`research_sources`**: Authoritative source URLs, page titles, and snippets backing every extracted field.

### 5. Artifacts & Audit
- **`artifacts`** & **`artifact_versions`**: Filesystem-backed project files (CSV, Markdown, DOCX) indexed with checksums and version history.
- **`audit_logs`** & **`system_events`**: Operational history, security logs, and error telemetry.

## Migrations
Migrations are versioned SQL scripts located in `migrations/`:
- `migrations/001_initial_schema.sql`
- `migrations/002_seed_agents.sql`
