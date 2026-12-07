package config

import (
	"os"
)

type Config struct {
	DatabaseURL        string
	ReportingEngineURL string
	GuardianConfig     GuardianConfig
}

type GuardianConfig struct {
	Network     string
	AccountID   string
	PrivateKey  string
	TopicID     string
}

func Load() *Config {
	return &Config{
		DatabaseURL:        getEnv("DATABASE_URL", "postgres://user:password@localhost/hash_anchor?sslmode=disable"),
		ReportingEngineURL: getEnv("REPORTING_ENGINE_URL", "http://localhost:8000"),
		GuardianConfig: GuardianConfig{
			Network:    getEnv("HEDERA_NETWORK", "testnet"),
			AccountID:  getEnv("HEDERA_ACCOUNT_ID", ""),
			PrivateKey: getEnv("HEDERA_PRIVATE_KEY", ""),
			TopicID:    getEnv("HEDERA_TOPIC_ID", ""),
		},
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
