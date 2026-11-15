# Troubleshooting Guide

## 1. "Unable to find application named 'Ollama'"
- **Cause**: macOS LaunchServices database hasn't indexed the newly extracted application bundle by name immediately after running `curl ... | sh`.
- **Solution**: Open the application bundle by absolute path:
  ```bash
  open /Applications/Ollama.app
  ```
  Or run headless in terminal:
  ```bash
  ollama serve
  ```

## 2. PostgreSQL Connection Refused on Port 5432
- **Cause**: The PostgreSQL Homebrew service is stopped.
- **Solution**:
  ```bash
  brew services restart postgresql@14
  pg_isready -h localhost -p 5432
  ```

## 3. High RAM Usage / Model Swapping
- **Context**: The host machine is an Intel MacBook Pro with 16 GB of physical RAM. The installed model `qwen3.8:27b` is 17.7 GB on disk.
- **Recommendation**: While `qwen3.8:27b` works for complex asynchronous tasks, for rapid chat and interactive research sweeps, pull and set a lightweight model:
  ```bash
  ollama pull qwen2.5:7b
  ```
  Then switch active model in the System Telemetry tab or via API:
  ```bash
  curl -X POST http://localhost:8000/api/models/active -H "Content-Type: application/json" -d '{"model":"qwen2.5:7b"}'
  ```

## 4. Connecting from iPhone or 2015 MacBook Air
- **Step 1**: Confirm the host MacBook and client devices are connected to the same Wi-Fi router.
- **Step 2**: Obtain the MacBook's local IP address:
  ```bash
  ipconfig getifaddr en0
  ```
  *(Example output: `192.168.1.45`)*
- **Step 3**: Open Safari on the iPhone or 2015 MacBook and navigate to:
  ```
  http://192.168.1.45:3000
  ```
- **Step 4**: When using Push-to-Talk voice, grant Safari microphone access permissions when prompted.
