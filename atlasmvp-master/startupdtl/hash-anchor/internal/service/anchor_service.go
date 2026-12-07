package service

import (
	"encoding/json"
	"fmt"
	"time"

	"hash-anchor/internal/database"
	"hash-anchor/internal/models"

	"github.com/google/uuid"
)

type AnchorService struct {
	db               *database.DB
	hashService      *HashService
	guardianService  *GuardianService
	eventService     *EventService
	repository       *database.Repository
}

func NewAnchorService(db *database.DB, hashService *HashService, guardianService *GuardianService, eventService *EventService) *AnchorService {
	return &AnchorService{
		db:              db,
		hashService:     hashService,
		guardianService: guardianService,
		eventService:    eventService,
		repository:      database.NewRepository(db),
	}
}

// AnchorESGRecord processes an ESG record and anchors it to Hedera
func (a *AnchorService) AnchorESGRecord(record *models.ESGRecord) (*models.AnchorResponse, error) {
	// Step 1: Compute SHA256 hash
	hash, err := a.hashService.ComputeHash(record)
	if err != nil {
		return nil, fmt.Errorf("failed to compute hash: %w", err)
	}

	// Step 2: Convert ESG data and metadata to JSON strings
	esgDataJSON, err := json.Marshal(record.ESGData)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal ESG data: %w", err)
	}

	metadataJSON := ""
	if record.Metadata != nil {
		metadataBytes, err := json.Marshal(record.Metadata)
		if err != nil {
			return nil, fmt.Errorf("failed to marshal metadata: %w", err)
		}
		metadataJSON = string(metadataBytes)
	}

	// Step 3: Create anchored record
	anchoredRecord := &models.AnchoredRecord{
		ID:         uuid.New().String(),
		CompanyID:  record.CompanyID,
		ReportDate: record.ReportDate,
		ESGData:    string(esgDataJSON),
		Metadata:   metadataJSON,
		Hash:       hash,
		CreatedAt:  time.Now(),
		UpdatedAt:  time.Now(),
	}

	// Step 4: Store in PostgreSQL
	if err := a.repository.CreateAnchoredRecord(anchoredRecord); err != nil {
		return nil, fmt.Errorf("failed to store record in database: %w", err)
	}

	// Step 5: Submit to Hedera Testnet
	hederaResponse, err := a.guardianService.SubmitToHedera(hash)
	if err != nil {
		// Log the error but don't fail the entire operation
		// The record is already stored in the database
		fmt.Printf("Warning: Failed to submit to Hedera: %v\n", err)
		
		// Return response with partial success
		return &models.AnchorResponse{
			ID:         anchoredRecord.ID,
			Hash:       hash,
			HederaTxID: "",
			BlockHash:  "",
			Status:     "partial_success",
			Message:    "Record stored in database but failed to submit to Hedera",
		}, nil
	}

	// Step 6: Update record with Hedera information
	anchoredRecord.HederaTxID = hederaResponse.TransactionID
	anchoredRecord.BlockHash = hederaResponse.BlockHash
	anchoredRecord.UpdatedAt = time.Now()

	if err := a.repository.UpdateHederaInfo(hash, hederaResponse.TransactionID, hederaResponse.BlockHash); err != nil {
		fmt.Printf("Warning: Failed to update Hedera info in database: %v\n", err)
	}

	// Step 7: Emit proof_created event
	go func() {
		// Parse ESG data from JSON string
		var esgData map[string]interface{}
		if err := json.Unmarshal([]byte(anchoredRecord.ESGData), &esgData); err != nil {
			fmt.Printf("Warning: Failed to parse ESG data for event: %v\n", err)
			esgData = make(map[string]interface{})
		}

		// Parse metadata from JSON string
		var metadata map[string]interface{}
		if anchoredRecord.Metadata != "" {
			if err := json.Unmarshal([]byte(anchoredRecord.Metadata), &metadata); err != nil {
				fmt.Printf("Warning: Failed to parse metadata for event: %v\n", err)
				metadata = make(map[string]interface{})
			}
		} else {
			metadata = make(map[string]interface{})
		}

		// Create and emit proof_created event
		event := a.eventService.CreateProofCreatedEvent(
			anchoredRecord.ID,
			anchoredRecord.CompanyID,
			hash,
			hederaResponse.TransactionID,
			hederaResponse.BlockHash,
			anchoredRecord.ReportDate,
			"success",
			esgData,
			metadata,
			"", // integration_id will be empty for direct hash-anchor calls
		)

		if err := a.eventService.EmitProofCreatedEvent(event); err != nil {
			fmt.Printf("Warning: Failed to emit proof_created event: %v\n", err)
		}
	}()

	// Step 8: Return success response
	return &models.AnchorResponse{
		ID:         anchoredRecord.ID,
		Hash:       hash,
		HederaTxID: hederaResponse.TransactionID,
		BlockHash:  hederaResponse.BlockHash,
		Status:     "success",
		Message:    "Record successfully anchored to Hedera Testnet",
	}, nil
}

// GetAnchoredRecord retrieves an anchored record by hash
func (a *AnchorService) GetAnchoredRecord(hash string) (*models.AnchoredRecord, error) {
	return a.repository.GetAnchoredRecordByHash(hash)
}

// GetAnchoredRecordsByCompany retrieves all anchored records for a company
func (a *AnchorService) GetAnchoredRecordsByCompany(companyID string) ([]*models.AnchoredRecord, error) {
	return a.repository.GetAnchoredRecordsByCompany(companyID)
}
