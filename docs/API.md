# API Reference

The Go backend exposes REST and Server-Sent Events (SSE) endpoints on port 8000.

## Endpoints

### 1. Health & Telemetry
- `GET /health` or `GET /api/health`
  - Returns: `{ "status": "ok", "timestamp": "...", "database": "ok", "ollama": "ok", "default_model": "qwen3.8:27b", "host_info": {...} }`

### 2. Models
- `GET /api/models`
  - Returns installed models in Ollama and the active model.
- `POST /api/models/active`
  - Body: `{ "model": "qwen3.8:27b" }`
  - Updates the active model used across agents.

### 3. Agent Roster
- `GET /api/agents`
  - Returns all registered agents, system prompts, capabilities, and permitted tools from `agent_definitions`.

### 4. Chat & Streaming Inference
- `POST /api/chat`
  - Body: `{ "agent_id": "research_coordinator", "message": "Analyze curriculum..." }`
  - Returns JSON response with token count and duration.
- `POST /api/chat/stream`
  - Body: `{ "agent_id": "school_enrichment", "message": "Extract contacts..." }`
  - Returns: Server-Sent Events (`data: {"chunk": "..."}`) ending in `data: [DONE]`.

### 5. Task Management
- `GET /api/tasks`
  - Returns recent tasks, status, progress %, and errors.
- `POST /api/tasks`
  - Body: `{ "title": "School Sweep", "task_type": "school_enrichment", "priority": 10 }`
  - Queues an autonomous background task.
- `POST /api/tasks/{id}/pause`
  - Pauses execution and creates a state checkpoint.
- `POST /api/tasks/{id}/resume`
  - Resumes execution from the latest checkpoint.
- `POST /api/tasks/{id}/cancel`
  - Safely cancels the job.

### 6. Research Data
- `GET /api/research/projects`
  - Lists research projects.
- `GET /api/research/records?project_id={id}`
  - Returns enriched entity records with verification statuses and confidence scores.
