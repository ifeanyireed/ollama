package tasks

import (
	"context"
	"time"
)

type Status string

const (
	StatusQueued    Status = "queued"
	StatusRunning   Status = "running"
	StatusPaused    Status = "paused"
	StatusCompleted Status = "completed"
	StatusFailed    Status = "failed"
	StatusCancelled Status = "cancelled"
)

type Task struct {
	ID             string                 `json:"id"`
	ParentTaskID   *string                `json:"parent_task_id,omitempty"`
	Title          string                 `json:"title"`
	TaskType       string                 `json:"task_type"`
	AgentID        string                 `json:"agent_id"`
	Status         Status                 `json:"status"`
	Priority       int                    `json:"priority"`
	Progress       float64                `json:"progress"`
	Payload        map[string]interface{} `json:"payload"`
	Result         map[string]interface{} `json:"result,omitempty"`
	ErrorMessage   *string                `json:"error_message,omitempty"`
	LockedBy       *string                `json:"locked_by,omitempty"`
	LockedAt       *time.Time             `json:"locked_at,omitempty"`
	CheckpointData map[string]interface{} `json:"checkpoint_data,omitempty"`
	IdempotencyKey *string                `json:"idempotency_key,omitempty"`
	StartedAt      *time.Time             `json:"started_at,omitempty"`
	CompletedAt    *time.Time             `json:"completed_at,omitempty"`
	CreatedAt      time.Time              `json:"created_at"`
	UpdatedAt      time.Time              `json:"updated_at"`
}

type Step struct {
	ID           string                 `json:"id"`
	TaskID       string                 `json:"task_id"`
	StepNumber   int                    `json:"step_number"`
	Name         string                 `json:"name"`
	Status       Status                 `json:"status"`
	Input        map[string]interface{} `json:"input,omitempty"`
	Output       map[string]interface{} `json:"output,omitempty"`
	ErrorMessage *string                `json:"error_message,omitempty"`
	StartedAt    *time.Time             `json:"started_at,omitempty"`
	CompletedAt  *time.Time             `json:"completed_at,omitempty"`
	CreatedAt    time.Time              `json:"created_at"`
}

type Event struct {
	ID        string                 `json:"id"`
	TaskID    string                 `json:"task_id"`
	EventType string                 `json:"event_type"`
	Message   string                 `json:"message"`
	Payload   map[string]interface{} `json:"payload,omitempty"`
	CreatedAt time.Time              `json:"created_at"`
}

type Checkpoint struct {
	ID             string                 `json:"id"`
	TaskID         string                 `json:"task_id"`
	StepNumber     int                    `json:"step_number"`
	CheckpointName string                 `json:"checkpoint_name"`
	State          map[string]interface{} `json:"state"`
	CreatedAt      time.Time              `json:"created_at"`
}

// StepExecutor defines the signature for a task step function.
type StepExecutor func(ctx context.Context, task *Task, state map[string]interface{}) (map[string]interface{}, error)
