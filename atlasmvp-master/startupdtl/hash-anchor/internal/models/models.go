package models

import (
	"time"
)

// ESGRecord represents the input ESG JSON record
type ESGRecord struct {
	CompanyID   string                 `json:"company_id" binding:"required"`
	ReportDate  string                 `json:"report_date" binding:"required"`
	ESGData     map[string]interface{} `json:"esg_data" binding:"required"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
}

// AnchoredRecord represents the record stored in the database
type AnchoredRecord struct {
	ID            string    `json:"id" db:"id"`
	CompanyID     string    `json:"company_id" db:"company_id"`
	ReportDate    string    `json:"report_date" db:"report_date"`
	ESGData       string    `json:"esg_data" db:"esg_data"` // JSON string
	Metadata      string    `json:"metadata" db:"metadata"` // JSON string
	Hash          string    `json:"hash" db:"hash"`
	HederaTxID    string    `json:"hedera_tx_id" db:"hedera_tx_id"`
	BlockHash     string    `json:"block_hash" db:"block_hash"`
	CreatedAt     time.Time `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time `json:"updated_at" db:"updated_at"`
}

// AnchorResponse represents the API response
type AnchorResponse struct {
	ID         string `json:"id"`
	Hash       string `json:"hash"`
	HederaTxID string `json:"hedera_tx_id"`
	BlockHash  string `json:"block_hash"`
	Status     string `json:"status"`
	Message    string `json:"message"`
}
