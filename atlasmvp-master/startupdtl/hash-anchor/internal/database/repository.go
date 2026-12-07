package database

import (
	"database/sql"
	"fmt"
	"time"

	"hash-anchor/internal/models"
)

type Repository struct {
	db *DB
}

func NewRepository(db *DB) *Repository {
	return &Repository{db: db}
}

// CreateAnchoredRecord inserts a new anchored record into the database
func (r *Repository) CreateAnchoredRecord(record *models.AnchoredRecord) error {
	query := `
		INSERT INTO anchored_records (
			id, company_id, report_date, esg_data, metadata, 
			hash, hedera_tx_id, block_hash, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`

	_, err := r.db.Exec(
		query,
		record.ID,
		record.CompanyID,
		record.ReportDate,
		record.ESGData,
		record.Metadata,
		record.Hash,
		record.HederaTxID,
		record.BlockHash,
		record.CreatedAt,
		record.UpdatedAt,
	)

	return err
}

// GetAnchoredRecordByHash retrieves an anchored record by its hash
func (r *Repository) GetAnchoredRecordByHash(hash string) (*models.AnchoredRecord, error) {
	query := `
		SELECT id, company_id, report_date, esg_data, metadata,
			   hash, hedera_tx_id, block_hash, created_at, updated_at
		FROM anchored_records
		WHERE hash = $1
	`

	record := &models.AnchoredRecord{}
	err := r.db.QueryRow(query, hash).Scan(
		&record.ID,
		&record.CompanyID,
		&record.ReportDate,
		&record.ESGData,
		&record.Metadata,
		&record.Hash,
		&record.HederaTxID,
		&record.BlockHash,
		&record.CreatedAt,
		&record.UpdatedAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("record not found")
		}
		return nil, err
	}

	return record, nil
}

// UpdateHederaInfo updates the Hedera transaction ID and block hash
func (r *Repository) UpdateHederaInfo(hash, hederaTxID, blockHash string) error {
	query := `
		UPDATE anchored_records 
		SET hedera_tx_id = $1, block_hash = $2, updated_at = $3
		WHERE hash = $4
	`

	_, err := r.db.Exec(query, hederaTxID, blockHash, time.Now(), hash)
	return err
}

// GetAnchoredRecordsByCompany retrieves all anchored records for a company
func (r *Repository) GetAnchoredRecordsByCompany(companyID string) ([]*models.AnchoredRecord, error) {
	query := `
		SELECT id, company_id, report_date, esg_data, metadata,
			   hash, hedera_tx_id, block_hash, created_at, updated_at
		FROM anchored_records
		WHERE company_id = $1
		ORDER BY created_at DESC
	`

	rows, err := r.db.Query(query, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var records []*models.AnchoredRecord
	for rows.Next() {
		record := &models.AnchoredRecord{}
		err := rows.Scan(
			&record.ID,
			&record.CompanyID,
			&record.ReportDate,
			&record.ESGData,
			&record.Metadata,
			&record.Hash,
			&record.HederaTxID,
			&record.BlockHash,
			&record.CreatedAt,
			&record.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		records = append(records, record)
	}

	return records, nil
}
