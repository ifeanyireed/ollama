package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"local-ai/internal/api"
	"local-ai/internal/config"
	"local-ai/internal/database"
	"local-ai/internal/logging"
	"local-ai/internal/ollama"
	"local-ai/internal/tasks"
	"local-ai/internal/voice"
)

func main() {
	cfg := config.Load()

	logger, err := logging.New(cfg.LogDir)
	if err != nil {
		log.Fatalf("Failed to initialize logger: %v", err)
	}
	defer logger.Close()

	logger.Info("Starting Local AI Multi-Agent Platform (Intel i9 / 16GB)",
		"port", cfg.Port,
		"db", cfg.DBName,
		"ollama_url", cfg.OllamaBaseURL,
		"default_model", cfg.DefaultModel,
	)

	// Context for startup
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	// 1. Connect PostgreSQL Connection Pool
	db, err := database.Connect(ctx, cfg)
	if err != nil {
		logger.Error("PostgreSQL connection error", "error", err)
		log.Printf("[WARN] Running with degraded database connection: %v\n", err)
	} else {
		logger.Info("PostgreSQL connection pool online", "pool", "active")
		defer db.Close()
	}

	// 2. Initialize Ollama AI Provider
	ollamaClient := ollama.NewClient(cfg.OllamaBaseURL, cfg.MaxConcurrency, cfg.DefaultModel)
	if err := ollamaClient.Health(ctx); err != nil {
		logger.Warn("Ollama service health check warning", "error", err)
	} else {
		logger.Info("Ollama AI runtime verified online", "url", cfg.OllamaBaseURL)
	}

	// 3. Initialize Autonomous Task Queue & Worker Engine (Phase 3)
	taskQueue := tasks.NewQueue(db.Pool)
	taskEngine := tasks.NewEngine(taskQueue, logger.Logger, 2)
	taskEngine.Start(context.Background())
	defer taskEngine.Stop()

	// 4. Initialize Local Voice Pipeline (Phase 6)
	voiceService := voice.NewService(db, taskQueue, ollamaClient, cfg.StorageDir)
	logger.Info("Voice pipeline initialized (whisper.cpp STT & Piper/macOS TTS ready)")

	// 5. Initialize API Server
	apiServer := api.NewServer(cfg, logger, db, ollamaClient, taskQueue, taskEngine, voiceService)
	router := apiServer.Routes()

	httpServer := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 30 * time.Second,
		ReadTimeout:       10 * time.Minute,
		WriteTimeout:      10 * time.Minute,
		IdleTimeout:       120 * time.Second,
	}

	// Server shutdown channel
	stopChan := make(chan os.Signal, 1)
	signal.Notify(stopChan, os.Interrupt, syscall.SIGTERM)

	go func() {
		fmt.Printf("\n🚀 Local AI Multi-Agent Platform Go Backend listening on http://0.0.0.0:%s\n", cfg.Port)
		if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("HTTP server failure", "error", err)
		}
	}()

	<-stopChan
	logger.Info("Shutting down server gracefully...")

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()

	if err := httpServer.Shutdown(shutdownCtx); err != nil {
		logger.Error("Server forced shutdown", "error", err)
	}

	logger.Info("Server stopped cleanly.")
}
