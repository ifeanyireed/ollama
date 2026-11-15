package tasks

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Queue struct {
	pool *pgxpool.Pool
}

func NewQueue(pool *pgxpool.Pool) *Queue {
	return &Queue{pool: pool}
}

// RecoverInterruptedTasks resets tasks that were marked running when the server terminated
func (q *Queue) RecoverInterruptedTasks(ctx context.Context) (int64, error) {
	tag, err := q.pool.Exec(ctx, `
		UPDATE tasks
		SET status = 'queued',
		    locked_by = NULL,
		    locked_at = NULL,
		    updated_at = CURRENT_TIMESTAMP
		WHERE status = 'running'
	`)
	if err != nil {
		return 0, fmt.Errorf("failed to recover interrupted tasks: %w", err)
	}
	return tag.RowsAffected(), nil
}

// ClaimNextTask atomically locks and claims the next available queued task
func (q *Queue) ClaimNextTask(ctx context.Context, workerID string) (*Task, error) {
	tx, err := q.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var (
		id, title, taskType, agentID, status string
		priority                             int
		progress                             float64
		payloadBytes, chkBytes               []byte
		idempKey                             *string
		createdAt, updatedAt                 time.Time
	)

	query := `
		SELECT id, title, task_type, COALESCE(agent_id, 'research_coordinator'), status, priority, progress, payload, checkpoint_data, idempotency_key, created_at, updated_at
		FROM tasks
		WHERE status = 'queued'
		ORDER BY priority DESC, created_at ASC
		FOR UPDATE SKIP LOCKED
		LIMIT 1
	`

	err = tx.QueryRow(ctx, query).Scan(
		&id, &title, &taskType, &agentID, &status, &priority, &progress,
		&payloadBytes, &chkBytes, &idempKey, &createdAt, &updatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil // No queued tasks
		}
		return nil, fmt.Errorf("failed to claim task: %w", err)
	}

	now := time.Now().UTC()
	_, err = tx.Exec(ctx, `
		UPDATE tasks
		SET status = 'running',
		    locked_by = $1,
		    locked_at = $2,
		    started_at = COALESCE(started_at, $2),
		    updated_at = $2
		WHERE id = $3
	`, workerID, now, id)
	if err != nil {
		return nil, fmt.Errorf("failed to update claimed task status: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	var payload map[string]interface{}
	_ = json.Unmarshal(payloadBytes, &payload)
	var chkData map[string]interface{}
	_ = json.Unmarshal(chkBytes, &chkData)

	return &Task{
		ID:             id,
		Title:          title,
		TaskType:       taskType,
		AgentID:        agentID,
		Status:         StatusRunning,
		Priority:       priority,
		Progress:       progress,
		Payload:        payload,
		CheckpointData: chkData,
		IdempotencyKey: idempKey,
		LockedBy:       &workerID,
		LockedAt:       &now,
		StartedAt:      &now,
		CreatedAt:      createdAt,
		UpdatedAt:      now,
	}, nil
}

// UpdateProgress updates the numerical progress percentage of a running task
func (q *Queue) UpdateProgress(ctx context.Context, taskID string, progress float64) error {
	_, err := q.pool.Exec(ctx, `
		UPDATE tasks
		SET progress = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2 AND status = 'running'
	`, progress, taskID)
	return err
}

// SaveCheckpoint records a checkpoint state into task_checkpoints and updates task.checkpoint_data
func (q *Queue) SaveCheckpoint(ctx context.Context, taskID string, stepNumber int, name string, state map[string]interface{}) error {
	stateBytes, err := json.Marshal(state)
	if err != nil {
		return err
	}

	tx, err := q.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	_, err = tx.Exec(ctx, `
		INSERT INTO task_checkpoints (task_id, step_number, checkpoint_name, state)
		VALUES ($1, $2, $3, $4)
	`, taskID, stepNumber, name, stateBytes)
	if err != nil {
		return fmt.Errorf("failed to insert checkpoint: %w", err)
	}

	_, err = tx.Exec(ctx, `
		UPDATE tasks
		SET checkpoint_data = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, stateBytes, taskID)
	if err != nil {
		return fmt.Errorf("failed to update task checkpoint data: %w", err)
	}

	return tx.Commit(ctx)
}

// EmitEvent appends an audit event to the task's timeline
func (q *Queue) EmitEvent(ctx context.Context, taskID string, eventType string, message string, payload map[string]interface{}) error {
	payloadBytes, _ := json.Marshal(payload)
	_, err := q.pool.Exec(ctx, `
		INSERT INTO task_events (task_id, event_type, message, payload)
		VALUES ($1, $2, $3, $4)
	`, taskID, eventType, message, payloadBytes)
	return err
}

// RecordStep records the execution of a sub-step
func (q *Queue) RecordStep(ctx context.Context, step *Step) error {
	inputBytes, _ := json.Marshal(step.Input)
	outputBytes, _ := json.Marshal(step.Output)
	_, err := q.pool.Exec(ctx, `
		INSERT INTO task_steps (task_id, step_number, name, status, input, output, error_message, started_at, completed_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
	`, step.TaskID, step.StepNumber, step.Name, string(step.Status), inputBytes, outputBytes, step.ErrorMessage, step.StartedAt, step.CompletedAt)
	return err
}

// CompleteTask marks a task successfully completed with result payload
func (q *Queue) CompleteTask(ctx context.Context, taskID string, result map[string]interface{}) error {
	resultBytes, _ := json.Marshal(result)
	now := time.Now().UTC()
	_, err := q.pool.Exec(ctx, `
		UPDATE tasks
		SET status = 'completed',
		    progress = 100.00,
		    result = $1,
		    locked_by = NULL,
		    locked_at = NULL,
		    completed_at = $2,
		    updated_at = $2
		WHERE id = $3
	`, resultBytes, now, taskID)
	return err
}

// FailTask marks a task as failed with an error message
func (q *Queue) FailTask(ctx context.Context, taskID string, errMsg string) error {
	now := time.Now().UTC()
	_, err := q.pool.Exec(ctx, `
		UPDATE tasks
		SET status = 'failed',
		    error_message = $1,
		    locked_by = NULL,
		    locked_at = NULL,
		    completed_at = $2,
		    updated_at = $2
		WHERE id = $3
	`, errMsg, now, taskID)
	return err
}

// CheckIfPausedOrCancelled checks if a task has been flagged for pause or cancellation
func (q *Queue) CheckStatus(ctx context.Context, taskID string) (Status, error) {
	var status string
	err := q.pool.QueryRow(ctx, "SELECT status FROM tasks WHERE id = $1", taskID).Scan(&status)
	if err != nil {
		return "", err
	}
	return Status(status), nil
}
