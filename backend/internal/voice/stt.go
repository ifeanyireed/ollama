package voice

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"strings"
)

type STTEngine struct {
	binaryPath string
	modelPath  string
}

func NewSTTEngine(binaryPath, modelPath string) *STTEngine {
	if binaryPath == "" {
		// Detect if whisper-cli or whisper.cpp is in PATH
		for _, b := range []string{"whisper-cli", "whisper.cpp", "main", "whisper"} {
			if path, err := exec.LookPath(b); err == nil {
				binaryPath = path
				break
			}
		}
	}
	return &STTEngine{
		binaryPath: binaryPath,
		modelPath:  modelPath,
	}
}

// Transcribe transcribes an input audio file (.wav) using whisper.cpp
func (s *STTEngine) Transcribe(ctx context.Context, audioPath string) (string, error) {
	if s.binaryPath == "" {
		return "", fmt.Errorf("whisper.cpp binary not located. Run 'brew install whisper.cpp'")
	}

	args := []string{
		"-f", audioPath,
		"--output-txt",
		"-nt", // no timestamps
	}
	if s.modelPath != "" {
		args = append(args, "-m", s.modelPath)
	}

	cmd := exec.CommandContext(ctx, s.binaryPath, args...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("whisper.cpp error: %v (output: %s)", err, string(out))
	}

	// Read generated txt or clean stdout
	transcript := strings.TrimSpace(string(out))
	txtFile := audioPath + ".txt"
	if data, readErr := os.ReadFile(txtFile); readErr == nil {
		transcript = strings.TrimSpace(string(data))
		_ = os.Remove(txtFile)
	}

	return transcript, nil
}

func (s *STTEngine) IsAvailable() bool {
	return s.binaryPath != ""
}
