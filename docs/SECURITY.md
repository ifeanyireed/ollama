# Security Guidelines & Threat Model

This platform is private, single-tenant, and hosted locally on the 2019 MacBook Pro. However, strict security boundaries are enforced:

## 1. Local Network Isolation
- **Loopback Binding**: PostgreSQL and Ollama must only bind to `localhost` / `127.0.0.1` and never be directly exposed to the public internet.
- **Go Gateway Pattern**: Browser clients communicate exclusively with the Go backend (ports 8000 / 3000). The frontend never communicates directly with Ollama.
- **Remote Access via Tailscale**: For remote access away from home, connections are routed through a private encrypted Tailscale mesh. No router port forwarding.

## 2. Agent Execution Constraints
- **Zero Shell Access**: AI agents are never given arbitrary shell or terminal execution privileges.
- **Tool Whitelisting**: Every agent action passes through typed Go handler functions with explicit parameter validation.
- **Confirmation for Destructive Actions**: Deleting records, cancelling active runs, or restoring database backups requires explicit user interaction.

## 3. Web Research & Scraping Integrity
- **Robots & Rate Limits**: Automated browser requests respect robots.txt restrictions and adhere to safe request pacing.
- **No CAPTCHA Bypassing**: Under no circumstances does the system attempt to solve, probe, or bypass CAPTCHAs, bot protection, or authentication walls.
- **Audit Logging**: All sensitive mutations and administrative actions are logged to the `audit_logs` table.
