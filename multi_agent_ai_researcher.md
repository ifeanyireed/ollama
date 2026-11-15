# MASTER AGENT INSTRUCTION: BUILD A LOCAL MULTI-AGENT AI RESEARCH PLATFORM

## 1. Your assignment

Act as the lead software architect, senior Go engineer, frontend engineer, database engineer and AI infrastructure engineer responsible for designing and implementing a complete local AI research and productivity platform.

Build a private, locally hosted AI assistant that runs primarily on a 2019 Intel MacBook Pro with:

- Intel Core i9 processor
- 16 GB RAM
- macOS Tahoe 26
- Approximately 160 GB available internal storage

A 2015 MacBook Air with 8 GB RAM and macOS Monterey 12.7.6 will be used as a client. An iPhone should also be able to connect.

The platform must run locally without requiring paid AI APIs, paid hosting, or cloud-based inference.

Do not build a collection of disconnected prototypes. Build one integrated application with modular capabilities.

The user wants to interact with the system through a browser, using both text and push-to-talk voice commands. The client devices should not require a terminal or local AI installation.

## 2. Confirmed technology decisions

These decisions have already been made. Do not substitute technologies without explaining a genuine technical blocker and obtaining approval.

| Component | Technology |
|---|---|
| Frontend | React with Next.js |
| Backend | Go |
| Primary database | PostgreSQL |
| AI runtime | Ollama |
| AI model | Existing downloaded Qwen model; inspect exact installed tag |
| Database driver | pgx |
| Database migrations | Versioned SQL migrations |
| Browser automation | Go-compatible Chrome DevTools automation, such as chromedp |
| Speech recognition | whisper.cpp |
| Text-to-speech | Piper |
| Task coordination | Go workers, goroutines and PostgreSQL |
| Remote private networking | Tailscale |
| Development | Local development on the 2019 MacBook |

Do not introduce Python as a runtime dependency.

Do not introduce SQLite as a second database.

Do not assume that a particular Qwen model tag is installed. Run `ollama list` and inspect the actual available model.

Do not assume that the computer can comfortably run a large model merely because the model downloads successfully. Test RAM consumption, inference speed and system stability before selecting the default model.

## 3. First responsibility: audit before implementation

Before writing code, inspect the existing environment.

Determine:

1. Whether Go is installed and which version.
2. Whether Node.js and npm are installed.
3. Whether Ollama is installed and running.
4. Which models are installed in Ollama.
5. Whether PostgreSQL is installed.
6. Whether PostgreSQL is running.
7. Available disk space.
8. Available RAM and system architecture.
9. Whether a supported Chromium-based browser is available for automation.
10. Whether the current working directory contains existing code or projects that must be preserved.

Produce an environment audit with:

- Installed versions.
- Missing dependencies.
- Current configuration.
- Hardware limitations.
- Installation commands.
- Potential compatibility problems.

Do not overwrite existing configurations, delete existing models, remove files, or change system settings without explaining the consequences.

Install only what is necessary.

After the audit, create a phased implementation plan and begin Phase 1.

## 4. Overall system architecture

The system must have one central Go backend coordinating all application activities.

The intended architecture is:

BROWSER CLIENTS
- 2015 MacBook Safari
- iPhone Safari
- 2019 MacBook browser

FRONTEND
- React / Next.js
- Chat interface
- Voice interface
- Task monitoring
- File management
- System status

GO BACKEND
- API server
- Agent coordinator
- Task queue
- Research engine
- Browser automation
- Data processing
- Voice coordination
- File management
- Authentication and authorization

PERSISTENCE
- PostgreSQL
- Filesystem-based project storage
- Logs and task checkpoints

AI
- Ollama
- Qwen model

All components must communicate through defined interfaces.

The frontend must never execute arbitrary operating-system commands or communicate directly with Ollama.

The Go backend must be the controlled gateway to the AI runtime and system tools.

## 5. Backend implementation in Go

Build a modular Go backend.

Suggested structure:

```text
local-ai/
├── cmd/
│   └── server/
│       └── main.go
├── internal/
│   ├── api/
│   ├── auth/
│   ├── config/
│   ├── database/
│   ├── agents/
│   ├── coordinator/
│   ├── tasks/
│   ├── ollama/
│   ├── research/
│   ├── browser/
│   ├── enrichment/
│   ├── academic/
│   ├── voice/
│   ├── files/
│   ├── notifications/
│   └── logging/
├── migrations/
├── frontend/
├── projects/
├── storage/
├── backups/
├── logs/
├── scripts/
├── docs/
├── .env.example
├── go.mod
└── README.md
```

The backend must provide:

- REST API endpoints.
- WebSocket or Server-Sent Events for live task updates.
- Health-check endpoints.
- Structured logging.
- Graceful shutdown.
- Configuration through environment variables and configuration files.
- Clear error reporting.
- Automated startup checks.

Use a maintainable Go HTTP framework such as Chi or the standard library.

Use pgx for PostgreSQL connectivity.

Keep business logic independent of HTTP handlers.

Do not put the entire application in one large Go file.

## 6. PostgreSQL database

PostgreSQL is the sole primary database.

It must run locally on the 2019 MacBook.

Design a proper relational schema with migrations.

At minimum, provide these logical tables:

### System and configuration
- system_settings
- model_registry
- agent_definitions

### Conversations
- conversations
- messages

### Agent execution
- agent_runs
- agent_events

### Task management
- tasks
- task_steps
- task_events
- task_checkpoints

### Research
- research_projects
- research_records
- research_sources
- research_batches

### Files
- artifacts
- artifact_versions

### Audit and operational history
- audit_logs
- system_events

Include appropriate:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Indexes.
- Created and updated timestamps.
- Status fields.
- Error information.
- Relationships between tasks, agents and projects.

Use PostgreSQL transactions for important operations.

Use safe task claiming and locking so two workers do not accidentally execute the same job.

Consider `FOR UPDATE SKIP LOCKED` for concurrent task workers.

Use idempotency keys where duplicate requests could cause duplicate work.

Do not store every generated document as a large database blob. Store files on disk and retain their paths, metadata, versions and relationships in PostgreSQL.

## 7. Database protection and recovery

Database safety is part of the initial implementation.

Implement:

- Automated PostgreSQL backups using appropriate PostgreSQL backup utilities.
- Daily and weekly backup retention.
- Backups stored separately from the active database.
- A documented restoration procedure.
- Database migration backups.
- Backup verification.
- Database health checks.
- Clear warnings when backup operations fail.

Never silently delete or overwrite an existing backup.

Never claim a backup succeeded until the operation has been verified.

Use a proper backup and restoration mechanism rather than copying live PostgreSQL data files arbitrarily.

Provide commands for:

- Checking database status.
- Creating a backup.
- Listing backups.
- Restoring a backup.
- Checking database integrity.
- Running migrations.

Keep generated project files independent of the database.

## 8. Ollama integration

Build a dedicated Ollama provider module in Go.

The backend should communicate with Ollama through its local HTTP API.

Default local endpoint:

```text
http://127.0.0.1:11434
```

Do not expose Ollama directly to the public internet or make it directly accessible from browser clients.

The Ollama module must support:

- Listing installed models.
- Checking model availability.
- Sending chat requests.
- Streaming model responses.
- Managing system prompts.
- Controlling generation parameters.
- Handling model timeouts.
- Handling unavailable models.
- Recording inference errors.
- Measuring inference duration.

Model names must be configurable.

Do not hardcode an assumed Qwen version.

Implement a model provider interface so that another locally installed Ollama model can be selected without rewriting the agents.

Because the host has 16 GB RAM, start with a conservative inference concurrency limit. Initially, allow one model-generation request at a time, with a queue for additional requests. Test before increasing concurrency.

Do not promise that running more logical agents means the Mac can run more model generations simultaneously.

## 9. Multi-agent architecture

Build a central agent coordinator.

Agents are logical workers with their own instructions, permitted tools, responsibilities and outputs.

They must not be independent uncontrolled processes with unrestricted access to the computer.

Create these initial agents:

### A. Research coordinator
- Receives user instructions.
- Breaks large jobs into smaller tasks.
- Selects the appropriate specialist agents.
- Tracks task dependencies.
- Monitors progress.
- Handles retries and failures.
- Reports completed work.

### B. School enrichment agent
- Researches schools.
- Finds official websites and contact information.
- Validates information.
- Records source URLs.
- Assigns confidence levels.
- Produces enriched CSV files.

### C. Academic research agent
- Researches educational topics.
- Consults supplied curriculum documents.
- Organizes research materials.
- Produces structured research briefs.

### D. Lesson writer agent
- Generates teacher-ready lesson notes.
- Uses the user's supplied lesson-note format.
- Uses Nigerian NERDC curriculum by default.
- Supports other curricula when uploaded.

### E. Quality review agent
- Checks generated content.
- Identifies missing information.
- Verifies source references.
- Checks curriculum alignment.
- Flags unsupported claims.
- Reports quality issues before final delivery.

### F. Voice assistant
- Receives spoken instructions.
- Interprets user intent.
- Queries system status.
- Starts permitted tasks.
- Requests confirmation for destructive actions.
- Reads responses aloud.

Agents must have access only to the tools and project data necessary for their responsibilities.

Create agent definitions as separate Markdown instruction files so their behaviour can be updated without changing Go source code.

## 10. Task execution and concurrency

The platform must support multiple independent jobs.

For example:

- School enrichment.
- Academic research.
- CSV processing.
- Lesson-note generation.
- Quality review.

The coordinator should break large jobs into batches.

Implement:

- Persistent task queues.
- Task priorities.
- Queued, running, paused, completed and failed states.
- Checkpoints.
- Retry policies.
- Timeouts.
- Cancellation.
- Progress reporting.
- Task ownership and worker leases.
- Recovery of interrupted jobs after a server restart.

A paused task must be resumable from its last safe checkpoint.

Cancellation must stop the task through a controlled execution path.

Do not create duplicate tasks when the browser retries a request.

Separate concurrent browser and data-processing operations from model inference. Apply resource limits to CPU-intensive tasks.

## 11. First application: school research and enrichment

Create a project module that accepts a CSV containing school names and optionally their locations.

The agent should research each school and identify, where publicly available:

- School name.
- Official website.
- Email address.
- Phone number.
- Physical address.
- City and state.
- Principal or headteacher.
- Proprietor or proprietor organization.
- School category.
- Source URLs.
- Research date.
- Confidence score.
- Verification status.

Requirements:

1. Accept CSV uploads.
2. Validate CSV headers and records.
3. Detect duplicate schools.
4. Process records in configurable batches.
5. Search the web using configurable search adapters.
6. Visit relevant public websites.
7. Extract useful information.
8. Prefer official school websites and authoritative sources.
9. Keep source URLs for every researched field where possible.
10. Distinguish verified information from inferred information.
11. Never invent missing phone numbers, emails, names or addresses.
12. Respect website terms, robots restrictions and reasonable request rates.
13. Do not bypass CAPTCHAs, authentication or access restrictions.
14. Mark records requiring manual verification.
15. Export results to CSV.

Each field should retain its own source and verification status where practical.

The application must distinguish:
- Not found.
- Not publicly available.
- Not verified.
- Conflicting sources.
- Verified.

Do not treat a missing result as proof that information does not exist.

## 12. Second application: academic research and lesson notes

Build an academic research module.

The user should be able to:

1. Create an academic research project.
2. Supply a topic.
3. Select a class or educational level.
4. Select a subject.
5. Select a term.
6. Upload curriculum documents.
7. Upload sample lesson-note formats.
8. Start research.
9. Review the research brief.
10. Generate lesson notes.
11. Review quality checks.
12. Export completed materials.

NERDC is the default curriculum.

The system must not assume that every subject or class has the same curriculum structure. Read the actual supplied curriculum materials.

The user must be able to add alternative curricula.

Lesson notes must follow the supplied sample format rather than inventing a new format.

Support:

- Learning objectives.
- Previous knowledge.
- Instructional materials.
- Lesson introduction.
- Step-by-step lesson development.
- Teacher activities.
- Student activities.
- Explanations.
- Examples.
- Exercises.
- Evaluation.
- Summary.
- Assignment.

The quality reviewer must check curriculum alignment, completeness, age appropriateness and factual accuracy.

Export notes as Markdown initially, with a design that permits later DOCX and PDF export.

## 13. Browser research engine

Implement browser automation through a controlled Go-compatible browser automation module.

Use Chrome DevTools Protocol automation, for example chromedp, if compatible with the host environment.

The browser engine should support:

- Opening public webpages.
- Navigating links.
- Reading page content.
- Extracting structured information.
- Capturing page titles and source URLs.
- Handling timeouts.
- Limiting concurrent browser sessions.
- Saving research evidence.

Do not assume Ollama provides web search by itself. The Go research engine must provide the search and browsing capabilities.

Use pluggable search adapters so search providers can be changed without rewriting agents.

Prefer free and publicly accessible sources initially. Clearly report when a search provider has rate limits, unavailable results or other restrictions.

Do not claim a fact is verified merely because it appeared in a search snippet.

## 14. Frontend application

Build a responsive React/Next.js interface.

It must work in Safari on:

- The 2015 MacBook Air.
- The 2019 MacBook Pro.
- The iPhone.

The interface must not require terminal access.

Create these screens:

### A. Assistant conversation
- Text input.
- Push-to-talk microphone button.
- Conversation history.
- Streaming responses.
- Task-starting commands.
- Spoken responses.
- Error messages.

### B. Task dashboard
- Running tasks.
- Queued tasks.
- Paused tasks.
- Completed tasks.
- Failed tasks.
- Progress indicators.
- Task details.
- Pause, resume and cancel controls.

### C. Research workspace
- School enrichment projects.
- CSV upload.
- Research progress.
- Record review.
- Verification status.
- CSV export.

### D. Academic workspace
- Research projects.
- Curriculum uploads.
- Sample format uploads.
- Research briefs.
- Draft lesson notes.
- Quality review.
- Completed documents.

### E. File library
- Generated files.
- Project folders.
- Search.
- Download.
- File metadata.
- Source references.

### F. System status
- Backend status.
- PostgreSQL status.
- Ollama status.
- Selected model.
- Available disk space.
- RAM usage.
- Active tasks.
- Queue length.
- Recent errors.

### G. Settings
- Model selection.
- Agent settings.
- Resource limits.
- Search provider configuration.
- Backup settings.
- Voice settings.
- Network settings.

Keep the interface clean, lightweight and responsive. Avoid elaborate dashboard designs that consume development time without improving functionality.

The frontend must display real backend data. Do not populate production screens with invented sample values.

## 15. Voice interface

Implement push-to-talk first.

The voice interaction should work from the browser on the 2015 MacBook and iPhone, subject to browser microphone permissions.

Proposed flow:

1. User presses the microphone button.
2. Browser records audio.
3. Audio is sent to the Go backend.
4. Local speech recognition processes it using whisper.cpp.
5. The Go assistant interprets the instruction.
6. The task coordinator executes permitted actions.
7. The response returns to the browser.
8. Piper generates speech.
9. Browser plays the spoken response.

Voice capabilities should include:

- Asking questions.
- Starting jobs.
- Asking for progress.
- Pausing jobs.
- Resuming jobs.
- Requesting reports.
- Reading summaries.
- Receiving task-completion notifications.

The assistant must distinguish between pause, resume, cancel and delete.

Require explicit confirmation for destructive actions and consequential external actions.

Never give the language model unrestricted shell execution.

## 16. Security

This is a private system, but it must still be secured.

Implement:

- Authentication for browser clients.
- Secure session handling.
- Authorization for task operations.
- Input validation.
- Upload restrictions.
- Safe file paths.
- Secret management through environment variables.
- CORS restrictions.
- Rate limits where appropriate.
- Audit logs for sensitive actions.

Initially, allow access only through the trusted local network.

Bind PostgreSQL and Ollama to loopback where possible.

Do not expose database ports or the Ollama API to the public internet.

For remote access, use Tailscale or another private authenticated network. Do not expose the Go backend or Ollama through an unauthenticated public port.

Do not allow AI agents to execute arbitrary shell commands.

Create an allowlist of explicitly supported tools and operations.

## 17. Local networking

The 2019 MacBook is the central server.

The frontend, Go API and PostgreSQL run on that computer.

The 2015 MacBook and iPhone connect through their browsers over the same Wi-Fi network.

Use configurable ports.

For development, the frontend may use port 3000 and the Go API port 8000.

Configure the frontend development server to listen on the appropriate network interface so other devices can reach it.

Do not assume the example IP address is the actual MacBook IP. Detect or document how to find its current local IP.

Implement a clear connection-status indicator.

Later, configure secure remote access through Tailscale so the user can connect while away from home.

## 18. Background operation

During development, provide straightforward commands to start each component.

For example:

```bash
npm run dev
```

and:

```bash
go run ./cmd/server
```

Ollama and PostgreSQL must also be running.

Once the application is stable, create a unified startup script and configure the services to run in the background on macOS.

The final experience should not require the user to keep several terminal windows open.

Provide:

- Start command.
- Stop command.
- Restart command.
- Status command.
- Logs command.

The research engine must continue processing jobs when the browser is closed.

Persist task state in PostgreSQL so tasks can be recovered or resumed after a controlled restart.

## 19. Implementation phases

Do not attempt to build everything at once.

Implement and test in this order.

### Phase 1: Foundation
- Environment audit.
- Go project initialization.
- PostgreSQL installation and configuration.
- Database migrations.
- Basic Go API.
- Ollama connection.
- Health checks.
- Basic logging.

Acceptance: Go can connect to PostgreSQL and Ollama and return a real model response through an API endpoint.

### Phase 2: Browser interface
- Next.js setup.
- Responsive chat interface.
- Backend connection.
- Streaming responses.
- Basic authentication.

Acceptance: The user can open Safari on the 2015 MacBook and communicate with the 2019 MacBook's local AI server over Wi-Fi.

### Phase 3: Task and agent engine
- Agent definitions.
- Task queue.
- PostgreSQL task persistence.
- Worker coordination.
- Checkpoints.
- Pause and resume.
- Progress updates.

Acceptance: The user can submit a task, close the browser, reconnect and retrieve its actual status.

### Phase 4: Research and enrichment
- Search adapters.
- Browser automation.
- CSV uploads.
- School enrichment.
- Source tracking.
- Verification.
- CSV export.

Acceptance: The system can process a small real school CSV and produce an evidence-backed enriched result.

### Phase 5: Academic research
- Curriculum management.
- NERDC default.
- Research workflow.
- Lesson generation.
- Quality review.
- Markdown export.

Acceptance: The system can produce a lesson note based on an uploaded curriculum and sample format.

### Phase 6: Voice
- Push-to-talk.
- whisper.cpp.
- Piper.
- Voice command interpretation.
- Spoken responses.
- Task notifications.

Acceptance: The user can speak to the assistant through Safari and receive a spoken answer.

### Phase 7: Remote access and deployment
- Tailscale.
- Background services.
- Unified startup scripts.
- Backup automation.
- Recovery testing.
- Security review.

Acceptance: The user can securely access the assistant remotely without exposing the Ollama or PostgreSQL services publicly.

## 20. Quality and engineering rules

Follow these rules throughout implementation:

1. Do not build fake functionality.
2. Do not mark a feature complete unless it works.
3. Do not use hardcoded mock data in place of real backend integration.
4. Do not silently ignore errors.
5. Do not discard existing user files or configurations.
6. Do not introduce paid services or API dependencies.
7. Do not use Python.
8. Do not create unnecessary microservices for a system running on one MacBook.
9. Do not run unrestricted concurrent model requests.
10. Do not expose Ollama or PostgreSQL publicly.
11. Do not give agents unrestricted shell access.
12. Do not lose task progress when a browser disconnects.
13. Do not fabricate research results or source references.
14. Write tests for critical backend operations.
15. Document setup and recovery commands.
16. Keep the application modular and maintainable.

Prefer a modular monolith for the initial implementation: one Go backend, clearly separated internal modules, one PostgreSQL database and one frontend. Do not create distributed microservices without a demonstrated need.

## 21. Required documentation

Create and maintain:

- README.md
- ARCHITECTURE.md
- INSTALLATION.md
- CONFIGURATION.md
- DATABASE.md
- AGENTS.md
- SECURITY.md
- BACKUP_AND_RECOVERY.md
- API.md
- TROUBLESHOOTING.md
- DEVELOPMENT_LOG.md

Document every important architectural decision.

Keep a clear record of completed phases, outstanding work, known issues and test results.

## 22. How to work with the user

The user does not want to spend time manually managing a complex development environment.

Provide exact terminal commands, one logical step at a time.

Before running commands that modify the operating system, database or existing files, explain what they do.

Do not ask the user to repeat decisions already documented here.

When an essential detail is missing, ask one specific question rather than making a risky assumption.

At the end of every implementation phase, report:

- What was implemented.
- What was tested.
- Actual test results.
- What remains incomplete.
- Any action required from the user.
- The exact next command or step.

Do not claim completion based only on code generation. Run the application and verify its actual behaviour.

## 23. Immediate execution instruction

Start with the environment audit.

Then produce the implementation plan and begin Phase 1.

Do not generate the entire application in one unverified code dump.

Build incrementally, test each layer, preserve working code and keep the user informed.

The ultimate goal is a reliable, locally hosted, multi-agent AI assistant that the user can access from a browser on their MacBook or phone, communicate with by text or voice, delegate research and academic work to, and operate without depending on paid cloud AI services.