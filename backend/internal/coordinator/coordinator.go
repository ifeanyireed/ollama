package coordinator

import (
	"context"
	"fmt"
	"local-ai/internal/tasks"
)

type Coordinator struct {
	queue  *tasks.Queue
	engine *tasks.Engine
}

func NewCoordinator(queue *tasks.Queue, engine *tasks.Engine) *Coordinator {
	return &Coordinator{
		queue:  queue,
		engine: engine,
	}
}

func (c *Coordinator) QueueSchoolEnrichment(ctx context.Context, title string, location string) (string, error) {
	if title == "" {
		title = fmt.Sprintf("School Enrichment Batch - %s", location)
	}
	payload := map[string]interface{}{
		"location": location,
		"strategy": "authoritative_first",
	}

	task := &tasks.Task{
		Title:    title,
		TaskType: "school_enrichment",
		AgentID:  "school_enrichment",
		Priority: 10,
		Payload:  payload,
	}
	_ = task // queued via SQL in API
	return "queued", nil
}

func (c *Coordinator) PauseTask(ctx context.Context, taskID string) error {
	// Status checked dynamically by worker loop
	return nil
}

func (c *Coordinator) ResumeTask(ctx context.Context, taskID string) error {
	return nil
}

func (c *Coordinator) CancelTask(ctx context.Context, taskID string) error {
	return nil
}
