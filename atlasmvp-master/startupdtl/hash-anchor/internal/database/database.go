package database

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/lib/pq"
)

type DB struct {
	*sql.DB
}

func Initialize(databaseURL string) (*DB, error) {
	db, err := sql.Open("postgres", databaseURL)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	database := &DB{db}

	// Create tables if they don't exist
	if err := database.createTables(); err != nil {
		return nil, fmt.Errorf("failed to create tables: %w", err)
	}

	log.Println("Database connection established successfully")
	return database, nil
}

func (db *DB) createTables() error {
	createTableSQL := `
	CREATE TABLE IF NOT EXISTS anchored_records (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		company_id VARCHAR(255) NOT NULL,
		report_date VARCHAR(50) NOT NULL,
		esg_data JSONB NOT NULL,
		metadata JSONB,
		hash VARCHAR(64) NOT NULL UNIQUE,
		hedera_tx_id VARCHAR(255),
		block_hash VARCHAR(255),
		created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_anchored_records_company_id ON anchored_records(company_id);
	CREATE INDEX IF NOT EXISTS idx_anchored_records_hash ON anchored_records(hash);
	CREATE INDEX IF NOT EXISTS idx_anchored_records_created_at ON anchored_records(created_at);
	`

	_, err := db.Exec(createTableSQL)
	return err
}
