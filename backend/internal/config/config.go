package config

import (
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	Port           string
	DBHost         string
	DBPort         string
	DBUser         string
	DBPassword     string
	DBName         string
	DBSSLMode      string
	OllamaBaseURL  string
	DefaultModel   string
	StorageDir     string
	LogDir         string
	BackupDir      string
	AllowedOrigins []string
	MaxConcurrency int
}

func Load() *Config {
	_ = godotenv.Load()

	maxConcurrency, err := strconv.Atoi(getEnv("MAX_CONCURRENCY", "1"))
	if err != nil || maxConcurrency < 1 {
		maxConcurrency = 1
	}

	return &Config{
		Port:           getEnv("PORT", "8000"),
		DBHost:         getEnv("DB_HOST", "localhost"),
		DBPort:         getEnv("DB_PORT", "5432"),
		DBUser:         getEnv("DB_USER", "ifeanyifelix"),
		DBPassword:     getEnv("DB_PASSWORD", ""),
		DBName:         getEnv("DB_NAME", "local_ai"),
		DBSSLMode:      getEnv("DB_SSLMODE", "disable"),
		OllamaBaseURL:  getEnv("OLLAMA_BASE_URL", "http://127.0.0.1:11434"),
		DefaultModel:   getEnv("DEFAULT_MODEL", "qwen3.8:27b"),
		StorageDir:     getEnv("STORAGE_DIR", "./storage"),
		LogDir:         getEnv("LOG_DIR", "./logs"),
		BackupDir:      getEnv("BACKUP_DIR", "./backups"),
		AllowedOrigins: []string{"http://localhost:3000", "http://127.0.0.1:3000"},
		MaxConcurrency: maxConcurrency,
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
