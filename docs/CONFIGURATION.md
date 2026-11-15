# Configuration Reference

All application settings are managed via environment variables and loaded through `.env` or system environment.

## Environment Variables

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `8000` | Port for the Go backend API server. |
| `MAX_CONCURRENCY` | `1` | Max simultaneous model inference requests (1 recommended for 16GB host). |
| `DB_HOST` | `localhost` | PostgreSQL host. |
| `DB_PORT` | `5432` | PostgreSQL port. |
| `DB_USER` | `ifeanyifelix` | PostgreSQL database user. |
| `DB_PASSWORD` | `""` | PostgreSQL password. |
| `DB_NAME` | `local_ai` | Primary database name. |
| `DB_SSLMODE` | `disable` | PostgreSQL SSL mode (`disable` for local socket). |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Local Ollama HTTP daemon endpoint. |
| `DEFAULT_MODEL` | `qwen3.8:27b` | Active LLM model tag in Ollama. |
| `STORAGE_DIR` | `./storage` | Directory for uploaded and exported files. |
| `LOG_DIR` | `./logs` | Directory for application logs. |
| `BACKUP_DIR` | `./backups` | Directory for automated PostgreSQL database backups. |
