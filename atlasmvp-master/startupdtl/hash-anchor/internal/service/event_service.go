package service

import (
	"bytes"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"
)

// EventService handles event emission for hash-anchor service
type EventService struct {
	reportingEngineURL string
	httpClient         *http.Client
}

// ProofCreatedEvent represents the event emitted when a proof is created
type ProofCreatedEvent struct {
	EventType     string                 `json:"event_type"`
	EventID       string                 `json:"event_id"`
	Timestamp     time.Time              `json:"timestamp"`
	RecordID      string                 `json:"record_id"`
	CompanyID     string                 `json:"company_id"`
	Hash          string                 `json:"hash"`
	HederaTxID    string                 `json:"hedera_tx_id"`
	BlockHash     string                 `json:"block_hash"`
	ReportDate    string                 `json:"report_date"`
	ESGData       map[string]interface{} `json:"esg_data"`
	Metadata      map[string]interface{} `json:"metadata"`
	AnchorStatus  string                 `json:"anchor_status"`
	IntegrationID string                 `json:"integration_id,omitempty"`
}

// NewEventService creates a new event service
func NewEventService(reportingEngineURL string) *EventService {
	return &EventService{
		reportingEngineURL: reportingEngineURL,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// EmitProofCreatedEvent emits a proof_created event to the reporting engine
func (es *EventService) EmitProofCreatedEvent(event *ProofCreatedEvent) error {
	log.Printf("Emitting proof_created event for record %s", event.RecordID)

	// Serialize event to JSON
	eventJSON, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("failed to marshal event: %w", err)
	}

	// Send event to reporting engine
	url := fmt.Sprintf("%s/events/proof_created", es.reportingEngineURL)
	req, err := http.NewRequest("POST", url, bytes.NewBuffer(eventJSON))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "hash-anchor/1.0.0")

	resp, err := es.httpClient.Do(req)
	if err != nil {
		log.Printf("Warning: Failed to emit event to reporting engine: %v", err)
		return fmt.Errorf("failed to send event: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		log.Printf("Warning: Reporting engine returned status %d for event emission", resp.StatusCode)
		return fmt.Errorf("reporting engine returned status %d", resp.StatusCode)
	}

	log.Printf("Successfully emitted proof_created event for record %s", event.RecordID)
	return nil
}

// CreateProofCreatedEvent creates a proof_created event from anchor response
func (es *EventService) CreateProofCreatedEvent(
	recordID, companyID, hash, hederaTxID, blockHash, reportDate, anchorStatus string,
	esgData, metadata map[string]interface{},
	integrationID string,
) *ProofCreatedEvent {
	return &ProofCreatedEvent{
		EventType:     "proof_created",
		EventID:       fmt.Sprintf("evt_%d_%s", time.Now().Unix(), recordID),
		Timestamp:     time.Now(),
		RecordID:      recordID,
		CompanyID:     companyID,
		Hash:          hash,
		HederaTxID:    hederaTxID,
		BlockHash:     blockHash,
		ReportDate:    reportDate,
		ESGData:       esgData,
		Metadata:      metadata,
		AnchorStatus:  anchorStatus,
		IntegrationID: integrationID,
	}
}

// TestConnectivity tests connectivity to the reporting engine
func (es *EventService) TestConnectivity() error {
	url := fmt.Sprintf("%s/health", es.reportingEngineURL)
	resp, err := es.httpClient.Get(url)
	if err != nil {
		return fmt.Errorf("failed to connect to reporting engine: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return fmt.Errorf("reporting engine health check failed with status %d", resp.StatusCode)
	}

	return nil
}




