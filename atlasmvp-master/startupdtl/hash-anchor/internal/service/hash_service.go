package service

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"

	"hash-anchor/internal/models"
)

type HashService struct{}

func NewHashService() *HashService {
	return &HashService{}
}

// ComputeHash computes SHA256 hash of the ESG record
func (h *HashService) ComputeHash(record *models.ESGRecord) (string, error) {
	// Convert the ESG record to JSON for hashing
	jsonData, err := json.Marshal(record)
	if err != nil {
		return "", fmt.Errorf("failed to marshal ESG record: %w", err)
	}

	// Compute SHA256 hash
	hash := sha256.Sum256(jsonData)
	hashString := hex.EncodeToString(hash[:])

	return hashString, nil
}

// ComputeHashFromJSON computes SHA256 hash from JSON string
func (h *HashService) ComputeHashFromJSON(jsonString string) (string, error) {
	// Compute SHA256 hash of the JSON string
	hash := sha256.Sum256([]byte(jsonString))
	hashString := hex.EncodeToString(hash[:])

	return hashString, nil
}
