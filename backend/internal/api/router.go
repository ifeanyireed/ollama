package api

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

func (s *Server) Routes() http.Handler {
	r := chi.NewRouter()

	// Middlewares
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(10 * time.Minute))

	// CORS for Local Next.js UI & Multi-device Safari clients (iPhone / 2015 MacBook)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"*"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: false,
		MaxAge:           300,
	}))

	// Health check
	r.Get("/health", s.HandleHealth)
	r.Get("/api/health", s.HandleHealth)

	// API Endpoints
	r.Route("/api", func(r chi.Router) {
		// Model management
		r.Get("/models", s.HandleListModels)
		r.Post("/models/active", s.HandleSetModel)

		// Agent definitions
		r.Get("/agents", s.HandleListAgents)

		// Chat & Inference
		r.Post("/chat", s.HandleChat)
		r.Post("/chat/stream", s.HandleChatStream)

		// Tasks & Autonomous Worker Pool (Phase 3)
		r.Get("/tasks", s.HandleListTasks)
		r.Post("/tasks", s.HandleCreateTask)
		r.Get("/tasks/{id}", s.HandleGetTask)
		r.Post("/tasks/{id}/{action}", s.HandleTaskAction)

		// Voice Operations (Phase 6)
		r.Post("/voice/command", s.HandleVoiceCommand)
		r.Get("/voice/audio/{filename}", s.HandleServeAudio)

		// Research & Projects
		r.Get("/research/projects", s.HandleListResearchProjects)
		r.Get("/research/records", s.HandleListResearchRecords)
		r.Post("/research/ingest", s.HandleIngestResearchRecords)

		// Repository & Jobs Data Files
		r.Get("/jobs/files", s.HandleListJobsFiles)
	})

	return r
}
