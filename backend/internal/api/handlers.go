package api

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"local-ai/internal/config"
	"local-ai/internal/database"
	"local-ai/internal/logging"
	"local-ai/internal/ollama"
	"local-ai/internal/tasks"
	"local-ai/internal/voice"
)

type Server struct {
	cfg          *config.Config
	logger       *logging.Logger
	db           *database.DB
	ollama       *ollama.Client
	queue        *tasks.Queue
	engine       *tasks.Engine
	voiceService *voice.Service
}

func NewServer(
	cfg *config.Config,
	logger *logging.Logger,
	db *database.DB,
	ollamaClient *ollama.Client,
	queue *tasks.Queue,
	engine *tasks.Engine,
	voiceService *voice.Service,
) *Server {
	return &Server{
		cfg:          cfg,
		logger:       logger,
		db:           db,
		ollama:       ollamaClient,
		queue:        queue,
		engine:       engine,
		voiceService: voiceService,
	}
}

type HealthResponse struct {
	Status       string            `json:"status"`
	Timestamp    time.Time         `json:"timestamp"`
	Database     string            `json:"database"`
	Ollama       string            `json:"ollama"`
	DefaultModel string            `json:"default_model"`
	HostInfo     map[string]string `json:"host_info"`
}

func (s *Server) HandleHealth(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	dbStatus := "ok"
	if err := s.db.Health(ctx); err != nil {
		dbStatus = fmt.Sprintf("degraded: %v", err)
	}

	ollamaStatus := "ok"
	if err := s.ollama.Health(ctx); err != nil {
		ollamaStatus = fmt.Sprintf("degraded: %v", err)
	}

	overallStatus := "ok"
	if dbStatus != "ok" || ollamaStatus != "ok" {
		overallStatus = "degraded"
	}

	diskSpace := getDiskFree()
	res := HealthResponse{
		Status:       overallStatus,
		Timestamp:    time.Now().UTC(),
		Database:     dbStatus,
		Ollama:       ollamaStatus,
		DefaultModel: s.ollama.GetActiveModel(),
		HostInfo: map[string]string{
			"architecture": "x86_64",
			"disk_free":    diskSpace,
			"platform":     "macOS Tahoe 26 / Darwin",
		},
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(res)
}

func (s *Server) HandleListModels(w http.ResponseWriter, r *http.Request) {
	models, err := s.ollama.ListModels(r.Context())
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"%v"}`, err), http.StatusInternalServerError)
		return
	}

	response := map[string]interface{}{
		"active_model": s.ollama.GetActiveModel(),
		"models":       models,
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(response)
}

type SetModelRequest struct {
	Model string `json:"model"`
}

func (s *Server) HandleSetModel(w http.ResponseWriter, r *http.Request) {
	var req SetModelRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Model == "" {
		http.Error(w, `{"error":"invalid model name"}`, http.StatusBadRequest)
		return
	}

	s.ollama.SetActiveModel(req.Model)
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{
		"message":      "Active model updated",
		"active_model": s.ollama.GetActiveModel(),
	})
}

func (s *Server) HandleListAgents(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Pool.Query(r.Context(), `
		SELECT id, name, role, description, system_prompt, default_model, capabilities, tools, is_active
		FROM agent_definitions
		ORDER BY created_at ASC
	`)
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"%v"}`, err), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var agents []map[string]interface{}
	for rows.Next() {
		var (
			id, name, role, desc, prompt string
			defModel                     *string
			capabilities, tools          []byte
			isActive                     bool
		)
		if err := rows.Scan(&id, &name, &role, &desc, &prompt, &defModel, &capabilities, &tools, &isActive); err != nil {
			continue
		}

		var capsList, toolsList []string
		_ = json.Unmarshal(capabilities, &capsList)
		_ = json.Unmarshal(tools, &toolsList)

		agent := map[string]interface{}{
			"id":            id,
			"name":          name,
			"role":          role,
			"description":   desc,
			"system_prompt": prompt,
			"default_model": defModel,
			"capabilities":  capsList,
			"tools":         toolsList,
			"is_active":     isActive,
		}
		agents = append(agents, agent)
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"agents": agents,
	})
}

type ChatPayload struct {
	ConversationID *string `json:"conversation_id,omitempty"`
	AgentID        string  `json:"agent_id"`
	Message        string  `json:"message"`
	Model          string  `json:"model,omitempty"`
	Think          *bool   `json:"think,omitempty"`
	Context        string  `json:"context,omitempty"`
}

func (s *Server) getJobsSummary() string {
	candidates := []string{"./jobs", "../jobs", "../../jobs"}
	var jobsPath string
	for _, c := range candidates {
		if fi, err := os.Stat(c); err == nil && fi.IsDir() {
			jobsPath = c
			break
		}
	}
	if jobsPath == "" {
		return ""
	}

	entries, err := os.ReadDir(jobsPath)
	if err != nil {
		return ""
	}

	var fileList []string
	for _, e := range entries {
		if e.IsDir() || strings.HasPrefix(e.Name(), ".") {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		sizeMB := float64(info.Size()) / (1024 * 1024)
		fileList = append(fileList, fmt.Sprintf("- %s (%.2f MB)", e.Name(), sizeMB))
	}

	if len(fileList) == 0 {
		return ""
	}
	return strings.Join(fileList, "\n")
}

func (s *Server) HandleChat(w http.ResponseWriter, r *http.Request) {
	var payload ChatPayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil || payload.Message == "" {
		http.Error(w, `{"error":"message content required"}`, http.StatusBadRequest)
		return
	}

	if payload.AgentID == "" {
		payload.AgentID = "research_coordinator"
	}

	var systemPrompt string
	err := s.db.Pool.QueryRow(r.Context(), `
		SELECT system_prompt FROM agent_definitions WHERE id = $1
	`, payload.AgentID).Scan(&systemPrompt)
	if err != nil || systemPrompt == "" {
		systemPrompt = "You are a helpful AI research assistant."
	}

	// Enrich system prompt with available files in jobs/ repository
	jobsSummary := s.getJobsSummary()
	if jobsSummary != "" {
		systemPrompt += "\n\n### DATA REPOSITORY (Files in jobs/ directory):\n" +
			"The system has access to Nigerian school directory files stored locally in the jobs/ folder:\n" +
			jobsSummary + "\n" +
			"When the user refers to uploaded school data or CSV files, acknowledge visibility of these datasets."
	}

	// Enrich system prompt with active client uploaded records
	if payload.Context != "" {
		systemPrompt += "\n\n### ACTIVE CLIENT DATASET (Uploaded Records in Research & Enrichment Workspace):\n" +
			payload.Context + "\n" +
			"You HAVE full visibility into the active dataset above. Reference and analyze these schools directly when answering the user."
	}

	ollamaReq := ollama.ChatRequest{
		Model: payload.Model,
		Think: payload.Think,
		Messages: []ollama.ChatMessage{
			{Role: "system", Content: systemPrompt},
			{Role: "user", Content: payload.Message},
		},
	}

	chatResp, err := s.ollama.Chat(r.Context(), ollamaReq)
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"inference failure: %v"}`, err), http.StatusServiceUnavailable)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"agent_id":          payload.AgentID,
		"model":             chatResp.Model,
		"response":          chatResp.Message.Content,
		"duration_ms":       chatResp.TotalDuration / 1e6,
		"prompt_eval_count": chatResp.PromptEvalCount,
		"eval_count":        chatResp.EvalCount,
	})
}

func (s *Server) HandleChatStream(w http.ResponseWriter, r *http.Request) {
	var payload ChatPayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil || payload.Message == "" {
		http.Error(w, `{"error":"message content required"}`, http.StatusBadRequest)
		return
	}

	if payload.AgentID == "" {
		payload.AgentID = "research_coordinator"
	}

	var systemPrompt string
	err := s.db.Pool.QueryRow(r.Context(), `
		SELECT system_prompt FROM agent_definitions WHERE id = $1
	`, payload.AgentID).Scan(&systemPrompt)
	if err != nil || systemPrompt == "" {
		systemPrompt = "You are a helpful AI research assistant."
	}

	// Enrich system prompt with available files in jobs/ repository
	jobsSummary := s.getJobsSummary()
	if jobsSummary != "" {
		systemPrompt += "\n\n### DATA REPOSITORY (Files in jobs/ directory):\n" +
			"The system has access to Nigerian school directory files stored locally in the jobs/ folder:\n" +
			jobsSummary + "\n" +
			"When the user refers to uploaded school data or CSV files, acknowledge visibility of these datasets."
	}

	// Enrich system prompt with active client uploaded records
	if payload.Context != "" {
		systemPrompt += "\n\n### ACTIVE CLIENT DATASET (Uploaded Records in Research & Enrichment Workspace):\n" +
			payload.Context + "\n" +
			"You HAVE full visibility into the active dataset above. Reference and analyze these schools directly when answering the user."
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	ollamaReq := ollama.ChatRequest{
		Model: payload.Model,
		Think: payload.Think,
		Messages: []ollama.ChatMessage{
			{Role: "system", Content: systemPrompt},
			{Role: "user", Content: payload.Message},
		},
	}

	err = s.ollama.StreamChat(r.Context(), ollamaReq, func(chunk string) error {
		data, _ := json.Marshal(map[string]string{"chunk": chunk})
		fmt.Fprintf(w, "data: %s\n\n", string(data))
		flusher.Flush()
		return nil
	})

	if err != nil {
		data, _ := json.Marshal(map[string]string{"error": err.Error()})
		fmt.Fprintf(w, "data: %s\n\n", string(data))
		flusher.Flush()
	}

	fmt.Fprintf(w, "data: [DONE]\n\n")
	flusher.Flush()
}

// Tasks Handlers
func (s *Server) HandleListTasks(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Pool.Query(r.Context(), `
		SELECT id, title, task_type, COALESCE(agent_id, 'research_coordinator'), status, priority, progress, error_message, created_at, updated_at
		FROM tasks
		ORDER BY created_at DESC
		LIMIT 50
	`)
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"%v"}`, err), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var taskList []map[string]interface{}
	for rows.Next() {
		var (
			id, title, taskType, agentID, status string
			priority                             int
			progress                             float64
			errMsg                               *string
			createdAt, updatedAt                 time.Time
		)
		if err := rows.Scan(&id, &title, &taskType, &agentID, &status, &priority, &progress, &errMsg, &createdAt, &updatedAt); err != nil {
			continue
		}
		taskList = append(taskList, map[string]interface{}{
			"id":            id,
			"title":         title,
			"task_type":     taskType,
			"agent_id":      agentID,
			"status":        status,
			"priority":      priority,
			"progress":      progress,
			"error_message": errMsg,
			"created_at":    createdAt,
			"updated_at":    updatedAt,
		})
	}

	if taskList == nil {
		taskList = []map[string]interface{}{}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"tasks": taskList})
}

func (s *Server) HandleGetTask(w http.ResponseWriter, r *http.Request) {
	taskID := chi.URLParam(r, "id")

	var (
		id, title, taskType, agentID, status string
		priority                             int
		progress                             float64
		payloadBytes, resultBytes, chkBytes  []byte
		errMsg, lockedBy                     *string
		lockedAt, startedAt, completedAt     *time.Time
		createdAt, updatedAt                 time.Time
	)

	err := s.db.Pool.QueryRow(r.Context(), `
		SELECT id, title, task_type, COALESCE(agent_id, 'research_coordinator'), status, priority, progress, payload, result, error_message, locked_by, locked_at, checkpoint_data, started_at, completed_at, created_at, updated_at
		FROM tasks
		WHERE id = $1
	`, taskID).Scan(
		&id, &title, &taskType, &agentID, &status, &priority, &progress,
		&payloadBytes, &resultBytes, &errMsg, &lockedBy, &lockedAt, &chkBytes,
		&startedAt, &completedAt, &createdAt, &updatedAt,
	)

	if err != nil {
		http.Error(w, `{"error":"task not found"}`, http.StatusNotFound)
		return
	}

	// Fetch task steps
	stepRows, _ := s.db.Pool.Query(r.Context(), `
		SELECT id, step_number, name, status, input, output, error_message, started_at, completed_at
		FROM task_steps
		WHERE task_id = $1
		ORDER BY step_number ASC
	`, taskID)
	defer stepRows.Close()

	var steps []map[string]interface{}
	for stepRows.Next() {
		var (
			sID, name, sStatus       string
			sNum                     int
			inputB, outputB          []byte
			sErr                     *string
			sStartedAt, sCompletedAt *time.Time
		)
		if err := stepRows.Scan(&sID, &sNum, &name, &sStatus, &inputB, &outputB, &sErr, &sStartedAt, &sCompletedAt); err == nil {
			var inMap, outMap map[string]interface{}
			_ = json.Unmarshal(inputB, &inMap)
			_ = json.Unmarshal(outputB, &outMap)
			steps = append(steps, map[string]interface{}{
				"id":           sID,
				"step_number":  sNum,
				"name":         name,
				"status":       sStatus,
				"input":        inMap,
				"output":       outMap,
				"error":        sErr,
				"started_at":   sStartedAt,
				"completed_at": sCompletedAt,
			})
		}
	}

	// Fetch recent events
	eventRows, _ := s.db.Pool.Query(r.Context(), `
		SELECT id, event_type, message, created_at
		FROM task_events
		WHERE task_id = $1
		ORDER BY created_at DESC
		LIMIT 20
	`, taskID)
	defer eventRows.Close()

	var events []map[string]interface{}
	for eventRows.Next() {
		var eID, eType, eMsg string
		var eCreated time.Time
		if err := eventRows.Scan(&eID, &eType, &eMsg, &eCreated); err == nil {
			events = append(events, map[string]interface{}{
				"id":         eID,
				"event_type": eType,
				"message":    eMsg,
				"created_at": eCreated,
			})
		}
	}

	var payloadMap, resultMap, chkMap map[string]interface{}
	_ = json.Unmarshal(payloadBytes, &payloadMap)
	_ = json.Unmarshal(resultBytes, &resultMap)
	_ = json.Unmarshal(chkBytes, &chkMap)

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"task": map[string]interface{}{
			"id":              id,
			"title":           title,
			"task_type":       taskType,
			"agent_id":        agentID,
			"status":          status,
			"priority":        priority,
			"progress":        progress,
			"payload":         payloadMap,
			"result":          resultMap,
			"error_message":   errMsg,
			"checkpoint_data": chkMap,
			"created_at":      createdAt,
			"updated_at":      updatedAt,
		},
		"steps":  steps,
		"events": events,
	})
}

type CreateTaskPayload struct {
	Title    string                 `json:"title"`
	TaskType string                 `json:"task_type"`
	AgentID  string                 `json:"agent_id"`
	Priority int                    `json:"priority"`
	Payload  map[string]interface{} `json:"payload"`
}

func (s *Server) HandleCreateTask(w http.ResponseWriter, r *http.Request) {
	var req CreateTaskPayload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Title == "" {
		http.Error(w, `{"error":"title and task_type required"}`, http.StatusBadRequest)
		return
	}

	if req.AgentID == "" {
		req.AgentID = "research_coordinator"
	}
	if req.TaskType == "" {
		req.TaskType = "general_research"
	}
	if req.Priority == 0 {
		req.Priority = 10
	}

	payloadJSON, _ := json.Marshal(req.Payload)
	var taskID string
	err := s.db.Pool.QueryRow(r.Context(), `
		INSERT INTO tasks (title, task_type, agent_id, priority, payload, status)
		VALUES ($1, $2, $3, $4, $5, 'queued')
		RETURNING id
	`, req.Title, req.TaskType, req.AgentID, req.Priority, payloadJSON).Scan(&taskID)

	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"failed to create task: %v"}`, err), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"id":      taskID,
		"message": "Task queued successfully",
		"status":  "queued",
	})
}

func (s *Server) HandleTaskAction(w http.ResponseWriter, r *http.Request) {
	taskID := chi.URLParam(r, "id")
	action := chi.URLParam(r, "action") // pause, resume, cancel

	var newStatus string
	switch action {
	case "pause":
		newStatus = "paused"
	case "resume":
		newStatus = "queued"
	case "cancel":
		newStatus = "cancelled"
	default:
		http.Error(w, `{"error":"invalid action"}`, http.StatusBadRequest)
		return
	}

	res, err := s.db.Pool.Exec(r.Context(), `
		UPDATE tasks SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2
	`, newStatus, taskID)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, `{"error":"task not found or update failed"}`, http.StatusNotFound)
		return
	}

	_ = s.queue.EmitEvent(r.Context(), taskID, fmt.Sprintf("ACTION_%s", strings.ToUpper(action)), fmt.Sprintf("Task operator signaled %s", action), nil)

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{
		"id":      taskID,
		"action":  action,
		"status":  newStatus,
		"message": fmt.Sprintf("Task %s set to %s", taskID, newStatus),
	})
}

// Voice Endpoints
type VoiceCommandPayload struct {
	Command string `json:"command"`
}

func (s *Server) HandleVoiceCommand(w http.ResponseWriter, r *http.Request) {
	var commandText string
	var tempAudioPath string

	contentType := r.Header.Get("Content-Type")

	// Multipart audio upload from browser MediaRecorder
	if strings.HasPrefix(contentType, "multipart/form-data") {
		_ = r.ParseMultipartForm(10 << 20) // 10MB limit
		file, handler, err := r.FormFile("audio")
		if err == nil {
			defer file.Close()
			ext := filepath.Ext(handler.Filename)
			if ext == "" {
				ext = ".wav"
			}
			tempAudioPath = filepath.Join(s.cfg.StorageDir, "voice", fmt.Sprintf("upload_%d%s", time.Now().UnixNano(), ext))
			dst, createErr := os.Create(tempAudioPath)
			if createErr == nil {
				_, _ = io.Copy(dst, file)
				dst.Close()
				defer os.Remove(tempAudioPath)
			}
		}
		commandText = r.FormValue("command")
	} else {
		// JSON payload
		var req VoiceCommandPayload
		if err := json.NewDecoder(r.Body).Decode(&req); err == nil {
			commandText = req.Command
		}
	}

	resp, err := s.voiceService.ProcessCommand(r.Context(), commandText, tempAudioPath)
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"voice processing error: %v"}`, err), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(resp)
}

func (s *Server) HandleServeAudio(w http.ResponseWriter, r *http.Request) {
	filename := chi.URLParam(r, "filename")
	filePath := s.voiceService.GetAudioFilePath(filename)

	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		http.Error(w, "Audio file not found", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "audio/wav")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	http.ServeFile(w, r, filePath)
}

// Research Projects
func (s *Server) HandleListResearchProjects(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Pool.Query(r.Context(), `
		SELECT id, title, description, project_type, status, created_at, updated_at
		FROM research_projects
		ORDER BY created_at DESC
	`)
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"%v"}`, err), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var projects []map[string]interface{}
	for rows.Next() {
		var (
			id, title, projectType, status string
			description                    *string
			createdAt, updatedAt           time.Time
		)
		if err := rows.Scan(&id, &title, &description, &projectType, &status, &createdAt, &updatedAt); err != nil {
			continue
		}
		projects = append(projects, map[string]interface{}{
			"id":           id,
			"title":        title,
			"description":  description,
			"project_type": projectType,
			"status":       status,
			"created_at":   createdAt,
			"updated_at":   updatedAt,
		})
	}
	if projects == nil {
		projects = []map[string]interface{}{}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"projects": projects})
}

func (s *Server) HandleListResearchRecords(w http.ResponseWriter, r *http.Request) {
	projectID := r.URL.Query().Get("project_id")
	var rows pgx.Rows
	var err error

	if projectID != "" {
		rows, err = s.db.Pool.Query(r.Context(), `
			SELECT id, project_id, entity_name, location, state, category, official_website, email, phone, physical_address, head_of_institution, proprietor, confidence_score, verification_status, created_at
			FROM research_records
			WHERE project_id = $1
			ORDER BY created_at DESC
		`, projectID)
	} else {
		rows, err = s.db.Pool.Query(r.Context(), `
			SELECT id, project_id, entity_name, location, state, category, official_website, email, phone, physical_address, head_of_institution, proprietor, confidence_score, verification_status, created_at
			FROM research_records
			ORDER BY created_at DESC
			LIMIT 100
		`)
	}

	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error":"%v"}`, err), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var records []map[string]interface{}
	for rows.Next() {
		var (
			id, projID, entityName, verificationStatus          string
			loc, state, cat, web, email, phone, addr, head, prop *string
			confScore                                            float64
			createdAt                                            time.Time
		)
		if err := rows.Scan(&id, &projID, &entityName, &loc, &state, &cat, &web, &email, &phone, &addr, &head, &prop, &confScore, &verificationStatus, &createdAt); err != nil {
			continue
		}
		records = append(records, map[string]interface{}{
			"id":                  id,
			"project_id":          projID,
			"entity_name":         entityName,
			"location":            loc,
			"state":               state,
			"category":            cat,
			"official_website":    web,
			"email":               email,
			"phone":               phone,
			"physical_address":    addr,
			"head_of_institution": head,
			"proprietor":          prop,
			"confidence_score":    confScore,
			"verification_status": verificationStatus,
			"created_at":          createdAt,
		})
	}
	if records == nil {
		records = []map[string]interface{}{}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"records": records})
}

type IngestRecordsPayload struct {
	Records []struct {
		EntityName         string  `json:"entity_name"`
		Location           *string `json:"location,omitempty"`
		State              *string `json:"state,omitempty"`
		Category           *string `json:"category,omitempty"`
		OfficialWebsite    *string `json:"official_website,omitempty"`
		Email              *string `json:"email,omitempty"`
		Phone              *string `json:"phone,omitempty"`
		PhysicalAddress    *string `json:"physical_address,omitempty"`
		HeadOfInstitution  *string `json:"head_of_institution,omitempty"`
		Proprietor         *string `json:"proprietor,omitempty"`
		ConfidenceScore    float64 `json:"confidence_score"`
		VerificationStatus string  `json:"verification_status"`
	} `json:"records"`
}

func (s *Server) HandleIngestResearchRecords(w http.ResponseWriter, r *http.Request) {
	var payload IngestRecordsPayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, `{"error":"invalid payload"}`, http.StatusBadRequest)
		return
	}

	var projectID string
	err := s.db.Pool.QueryRow(r.Context(), `SELECT id FROM research_projects WHERE project_type = 'school_enrichment' LIMIT 1`).Scan(&projectID)
	if err != nil {
		_ = s.db.Pool.QueryRow(r.Context(), `
			INSERT INTO research_projects (title, description, project_type, status)
			VALUES ('National School Directory', 'Ingested school records from jobs CSV repository', 'school_enrichment', 'active')
			RETURNING id
		`).Scan(&projectID)
	}

	count := 0
	for _, rec := range payload.Records {
		if rec.EntityName == "" {
			continue
		}
		status := rec.VerificationStatus
		if status == "" {
			status = "not_verified"
		}
		_, err := s.db.Pool.Exec(r.Context(), `
			INSERT INTO research_records (
				project_id, entity_name, location, state, category,
				official_website, email, phone, physical_address,
				head_of_institution, proprietor, confidence_score, verification_status
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		`, projectID, rec.EntityName, rec.Location, rec.State, rec.Category,
			rec.OfficialWebsite, rec.Email, rec.Phone, rec.PhysicalAddress,
			rec.HeadOfInstitution, rec.Proprietor, rec.ConfidenceScore, status)
		if err == nil {
			count++
		}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success":  true,
		"ingested": count,
	})
}

func (s *Server) HandleListJobsFiles(w http.ResponseWriter, r *http.Request) {
	candidates := []string{"./jobs", "../jobs", "../../jobs"}
	var jobsPath string
	for _, c := range candidates {
		if fi, err := os.Stat(c); err == nil && fi.IsDir() {
			jobsPath = c
			break
		}
	}

	var files []map[string]interface{}
	if jobsPath != "" {
		entries, _ := os.ReadDir(jobsPath)
		for _, e := range entries {
			if e.IsDir() || strings.HasPrefix(e.Name(), ".") {
				continue
			}
			info, err := e.Info()
			if err != nil {
				continue
			}
			files = append(files, map[string]interface{}{
				"filename": e.Name(),
				"size_mb":  float64(info.Size()) / (1024 * 1024),
				"path":     filepath.Join(jobsPath, e.Name()),
			})
		}
	}
	if files == nil {
		files = []map[string]interface{}{}
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"files": files,
	})
}

func getDiskFree() string {
	out, err := exec.Command("df", "-h", "/").Output()
	if err != nil {
		return "unknown"
	}
	lines := strings.Split(string(out), "\n")
	if len(lines) > 1 {
		fields := strings.Fields(lines[1])
		if len(fields) >= 4 {
			return fields[3]
		}
	}
	return "available"
}
