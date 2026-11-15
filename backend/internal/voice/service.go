package voice

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"local-ai/internal/database"
	"local-ai/internal/ollama"
	"local-ai/internal/tasks"
)

type Service struct {
	stt         *STTEngine
	tts         *TTSEngine
	interpreter *Interpreter
	storageDir  string
}

func NewService(db *database.DB, queue *tasks.Queue, ollamaClient *ollama.Client, storageDir string) *Service {
	voiceDir := filepath.Join(storageDir, "voice")
	_ = os.MkdirAll(voiceDir, 0755)

	return &Service{
		stt:         NewSTTEngine("", ""),
		tts:         NewTTSEngine("", "", voiceDir),
		interpreter: NewInterpreter(db, queue, ollamaClient),
		storageDir:  voiceDir,
	}
}

type CommandResponse struct {
	Transcript     string                 `json:"transcript"`
	SpokenResponse string                 `json:"spoken_response"`
	AudioURL       string                 `json:"audio_url,omitempty"`
	CommandType    string                 `json:"command_type"`
	TaskID         *string                `json:"task_id,omitempty"`
	RequiresAuth   bool                   `json:"requires_confirm"`
	ActionExecuted bool                   `json:"action_executed"`
	Payload        map[string]interface{} `json:"payload,omitempty"`
}

// ProcessCommand handles spoken audio or typed text, runs intent analysis, and creates spoken audio
func (s *Service) ProcessCommand(ctx context.Context, textCommand string, audioFile string) (*CommandResponse, error) {
	transcript := textCommand

	// 1. If audio file provided and text is empty, transcribe via whisper.cpp
	if transcript == "" && audioFile != "" {
		t, err := s.stt.Transcribe(ctx, audioFile)
		if err != nil {
			return nil, fmt.Errorf("transcription failed: %w", err)
		}
		transcript = t
	}

	if transcript == "" {
		return nil, fmt.Errorf("no command received")
	}

	// 2. Interpret command & trigger action in coordinator/queue
	result, err := s.interpreter.ProcessInstruction(ctx, transcript)
	if err != nil {
		return nil, fmt.Errorf("intent processing error: %w", err)
	}

	// 3. Generate spoken audio using TTS
	audioPath, err := s.tts.Synthesize(ctx, result.SpokenResponse)
	var audioURL string
	if err == nil && audioPath != "" {
		audioURL = "/api/voice/audio/" + filepath.Base(audioPath)
	}

	return &CommandResponse{
		Transcript:     transcript,
		SpokenResponse: result.SpokenResponse,
		AudioURL:       audioURL,
		CommandType:    result.CommandType,
		TaskID:         result.TaskID,
		RequiresAuth:   result.RequiresConfirm,
		ActionExecuted: result.ActionExecuted,
		Payload:        result.Payload,
	}, nil
}

// GetAudioFilePath returns the absolute path to a saved voice wav file
func (s *Service) GetAudioFilePath(filename string) string {
	return filepath.Join(s.storageDir, filepath.Base(filename))
}
