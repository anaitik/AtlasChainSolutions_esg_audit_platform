package service

import (
	"testing"

	"hash-anchor/internal/models"
)

func TestHashServiceComputeHash(t *testing.T) {
	hashService := NewHashService()

	tests := []struct {
		name     string
		record   *models.ESGRecord
		wantErr  bool
	}{
		{
			name: "valid ESG record",
			record: &models.ESGRecord{
				CompanyID:  "COMP001",
				ReportDate: "2024-01-01",
				ESGData: map[string]interface{}{
					"environmental": map[string]interface{}{
						"carbon_emissions": 1000,
					},
				},
			},
			wantErr: false,
		},
		{
			name: "record with metadata",
			record: &models.ESGRecord{
				CompanyID:  "COMP002",
				ReportDate: "2024-01-01",
				ESGData: map[string]interface{}{
					"social": map[string]interface{}{
						"employee_satisfaction": 8.5,
					},
				},
				Metadata: map[string]interface{}{
					"reporting_standard": "GRI",
				},
			},
			wantErr: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			hash, err := hashService.ComputeHash(tt.record)
			if (err != nil) != tt.wantErr {
				t.Errorf("ComputeHash() error = %v, wantErr %v", err, tt.wantErr)
				return
			}
			if !tt.wantErr && hash == "" {
				t.Errorf("ComputeHash() returned empty hash")
			}
			if !tt.wantErr && len(hash) != 64 {
				t.Errorf("ComputeHash() returned hash of length %d, expected 64", len(hash))
			}
		})
	}
}

func TestHashServiceComputeHashFromJSON(t *testing.T) {
	hashService := NewHashService()

	tests := []struct {
		name      string
		jsonInput string
		wantErr   bool
	}{
		{
			name:      "valid JSON",
			jsonInput: `{"test": "data"}`,
			wantErr:   false,
		},
		{
			name:      "empty string",
			jsonInput: "",
			wantErr:   false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			hash, err := hashService.ComputeHashFromJSON(tt.jsonInput)
			if (err != nil) != tt.wantErr {
				t.Errorf("ComputeHashFromJSON() error = %v, wantErr %v", err, tt.wantErr)
				return
			}
			if !tt.wantErr && hash == "" {
				t.Errorf("ComputeHashFromJSON() returned empty hash")
			}
			if !tt.wantErr && len(hash) != 64 {
				t.Errorf("ComputeHashFromJSON() returned hash of length %d, expected 64", len(hash))
			}
		})
	}
}
