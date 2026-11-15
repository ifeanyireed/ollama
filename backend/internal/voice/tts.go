package voice

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

type TTSEngine struct {
	piperPath  string
	piperModel string
	storageDir string
}

func NewTTSEngine(piperPath, piperModel, storageDir string) *TTSEngine {
	if piperPath == "" {
		if path, err := exec.LookPath("piper"); err == nil {
			piperPath = path
		}
	}
	_ = os.MkdirAll(storageDir, 0755)
	return &TTSEngine{
		piperPath:  piperPath,
		piperModel: piperModel,
		storageDir: storageDir,
	}
}

// Synthesize converts text to a .wav audio file and returns the output file path
func (t *TTSEngine) Synthesize(ctx context.Context, text string) (string, error) {
	filename := fmt.Sprintf("voice_reply_%d.wav", time.Now().UnixNano())
	outputPath := filepath.Join(t.storageDir, filename)

	// 1. Prefer Piper if binary and model are present
	if t.piperPath != "" && t.piperModel != "" {
		cmd := exec.CommandContext(ctx, t.piperPath, "--model", t.piperModel, "--output_file", outputPath)
		cmd.Stdin = os.Stdin
		// Pass text via stdin or argument
		if err := cmd.Run(); err == nil {
			return outputPath, nil
		}
	}

	// 2. High-quality macOS Native TTS fallback (say)
	if sayPath, err := exec.LookPath("say"); err == nil {
		// Output high-quality 22kHz 16-bit linear PCM WAV for universal Safari/iOS playback
		cmd := exec.CommandContext(ctx, sayPath, "-o", outputPath, "--data-format=LEI16@22050", text)
		out, err := cmd.CombinedOutput()
		if err != nil {
			return "", fmt.Errorf("macOS speech error: %v (output: %s)", err, string(out))
		}
		return outputPath, nil
	}

	return "", fmt.Errorf("no TTS engine available (neither Piper nor macOS say found)")
}
