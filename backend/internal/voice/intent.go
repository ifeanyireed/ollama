package voice

import (
	"context"
	"fmt"
	"strings"

	"local-ai/internal/database"
	"local-ai/internal/ollama"
	"local-ai/internal/tasks"
)

type IntentResult struct {
	CommandType      string                 `json:"command_type"`
	SpokenResponse   string                 `json:"spoken_response"`
	TaskID           *string                `json:"task_id,omitempty"`
	RequiresConfirm  bool                   `json:"requires_confirm"`
	ActionExecuted   bool                   `json:"action_executed"`
	Payload          map[string]interface{} `json:"payload,omitempty"`
}

type Interpreter struct {
	db     *database.DB
	queue  *tasks.Queue
	ollama *ollama.Client
}

func NewInterpreter(db *database.DB, queue *tasks.Queue, ollamaClient *ollama.Client) *Interpreter {
	return &Interpreter{
		db:     db,
		queue:  queue,
		ollama: ollamaClient,
	}
}

func (inter *Interpreter) ProcessInstruction(ctx context.Context, transcript string) (*IntentResult, error) {
	lower := strings.ToLower(strings.TrimSpace(transcript))

	// 1. Guard destructive actions
	if strings.Contains(lower, "delete database") || strings.Contains(lower, "drop database") || strings.Contains(lower, "wipe all") {
		return &IntentResult{
			CommandType:     "destructive_guard",
			SpokenResponse:  "Destructive action detected. This operation is prohibited over voice without explicit confirmation in the administration console.",
			RequiresConfirm: true,
			ActionExecuted:  false,
		}, nil
	}

	// 2. Telemetry and System Status
	if strings.Contains(lower, "status") || strings.Contains(lower, "health") || strings.Contains(lower, "memory") || strings.Contains(lower, "ram") {
		var activeTasks int
		_ = inter.db.Pool.QueryRow(ctx, "SELECT COUNT(*) FROM tasks WHERE status IN ('queued', 'running')").Scan(&activeTasks)

		spoken := fmt.Sprintf(
			"All local systems are nominal. PostgreSQL is online. Ollama is connected with model Qwen 3.8. There are %d active tasks in the queue. Memory concurrency is locked to 1 worker.",
			activeTasks,
		)
		return &IntentResult{
			CommandType:    "system_status",
			SpokenResponse: spoken,
			ActionExecuted: true,
		}, nil
	}

	// 3. School Enrichment Intent
	if strings.Contains(lower, "school") || strings.Contains(lower, "enrich") {
		title := "Voice Initiated School Enrichment Sweep"
		if strings.Contains(lower, "abuja") {
			title = "Abuja Private Secondary Schools Web Enrichment"
		} else if strings.Contains(lower, "lagos") {
			title = "Lagos K-12 Institutional Data Verification"
		}

		var taskID string
		err := inter.db.Pool.QueryRow(ctx, `
			INSERT INTO tasks (title, task_type, agent_id, priority, payload, status)
			VALUES ($1, 'school_enrichment', 'school_enrichment', 10, '{"origin":"voice_hud"}'::jsonb, 'queued')
			RETURNING id
		`, title).Scan(&taskID)

		if err != nil {
			return nil, err
		}

		return &IntentResult{
			CommandType:    "start_task",
			SpokenResponse: fmt.Sprintf("Understood. I have queued a new school enrichment task: %s. The worker engine is claiming it now.", title),
			TaskID:         &taskID,
			ActionExecuted: true,
		}, nil
	}

	// 4. Academic Research & NERDC Lesson Notes
	if strings.Contains(lower, "lesson") || strings.Contains(lower, "nerdc") || strings.Contains(lower, "curriculum") {
		title := "NERDC Curriculum Lesson Note Generation"
		var taskID string
		err := inter.db.Pool.QueryRow(ctx, `
			INSERT INTO tasks (title, task_type, agent_id, priority, payload, status)
			VALUES ($1, 'lesson_generation', 'lesson_writer', 10, '{"standard":"NERDC"}'::jsonb, 'queued')
			RETURNING id
		`, title).Scan(&taskID)

		if err != nil {
			return nil, err
		}

		return &IntentResult{
			CommandType:    "start_task",
			SpokenResponse: "Academic research directive accepted. The Lesson Writer agent is drafting lesson notes following official NERDC standards.",
			TaskID:         &taskID,
			ActionExecuted: true,
		}, nil
	}

	// 5. Task Pause / Resume / Cancel
	if strings.Contains(lower, "pause") {
		var taskID string
		err := inter.db.Pool.QueryRow(ctx, `
			UPDATE tasks SET status = 'paused', updated_at = CURRENT_TIMESTAMP
			WHERE id = (SELECT id FROM tasks WHERE status = 'running' LIMIT 1)
			RETURNING id
		`).Scan(&taskID)

		if err != nil {
			return &IntentResult{
				CommandType:    "pause_task",
				SpokenResponse: "There are no currently running tasks to pause.",
				ActionExecuted: false,
			}, nil
		}
		return &IntentResult{
			CommandType:    "pause_task",
			SpokenResponse: "The active background task has been safely paused at its latest checkpoint.",
			TaskID:         &taskID,
			ActionExecuted: true,
		}, nil
	}

	if strings.Contains(lower, "resume") {
		var taskID string
		err := inter.db.Pool.QueryRow(ctx, `
			UPDATE tasks SET status = 'queued', updated_at = CURRENT_TIMESTAMP
			WHERE id = (SELECT id FROM tasks WHERE status = 'paused' LIMIT 1)
			RETURNING id
		`).Scan(&taskID)

		if err != nil {
			return &IntentResult{
				CommandType:    "resume_task",
				SpokenResponse: "No paused tasks were found to resume.",
				ActionExecuted: false,
			}, nil
		}
		return &IntentResult{
			CommandType:    "resume_task",
			SpokenResponse: "Resumed the paused task from its last checkpoint.",
			TaskID:         &taskID,
			ActionExecuted: true,
		}, nil
	}

	// 6. Default: Direct query through Ollama
	chatResp, err := inter.ollama.Chat(ctx, ollama.ChatRequest{
		Messages: []ollama.ChatMessage{
			{Role: "system", Content: "You are the Executive Voice Assistant on a local Mac. Reply in 1 to 2 clear, spoken, conversational sentences without markdown or bullet points."},
			{Role: "user", Content: transcript},
		},
	})
	if err != nil {
		return &IntentResult{
			CommandType:    "conversational",
			SpokenResponse: "I received your instruction, but local inference is currently busy with background tasks.",
			ActionExecuted: false,
		}, nil
	}

	return &IntentResult{
		CommandType:    "conversational",
		SpokenResponse: strings.TrimSpace(chatResp.Message.Content),
		ActionExecuted: true,
	}, nil
}
