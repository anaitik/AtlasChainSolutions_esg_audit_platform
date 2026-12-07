package handler

import (
	"net/http"

	"hash-anchor/internal/models"
	"hash-anchor/internal/service"

	"github.com/gin-gonic/gin"
)

type AnchorHandler struct {
	anchorService *service.AnchorService
}

func NewAnchorHandler(anchorService *service.AnchorService) *AnchorHandler {
	return &AnchorHandler{
		anchorService: anchorService,
	}
}

// AnchorESGRecord handles POST /anchor endpoint
func (h *AnchorHandler) AnchorESGRecord(c *gin.Context) {
	var record models.ESGRecord
	
	if err := c.ShouldBindJSON(&record); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "invalid_request",
			"message": "Invalid ESG record format",
			"details": err.Error(),
		})
		return
	}

	// Process the ESG record
	response, err := h.anchorService.AnchorESGRecord(&record)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "processing_failed",
			"message": "Failed to process ESG record",
			"details": err.Error(),
		})
		return
	}

	// Return success response
	statusCode := http.StatusOK
	if response.Status == "partial_success" {
		statusCode = http.StatusAccepted
	}

	c.JSON(statusCode, response)
}

// GetAnchoredRecord handles GET /anchor/:hash endpoint
func (h *AnchorHandler) GetAnchoredRecord(c *gin.Context) {
	hash := c.Param("hash")
	if hash == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "missing_hash",
			"message": "Hash parameter is required",
		})
		return
	}

	record, err := h.anchorService.GetAnchoredRecord(hash)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error":   "record_not_found",
			"message": "Anchored record not found",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, record)
}

// GetAnchoredRecordsByCompany handles GET /anchor/company/:company_id endpoint
func (h *AnchorHandler) GetAnchoredRecordsByCompany(c *gin.Context) {
	companyID := c.Param("company_id")
	if companyID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "missing_company_id",
			"message": "Company ID parameter is required",
		})
		return
	}

	records, err := h.anchorService.GetAnchoredRecordsByCompany(companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "query_failed",
			"message": "Failed to query anchored records",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"company_id": companyID,
		"records":    records,
		"count":      len(records),
	})
}

// HealthCheck handles GET /health endpoint
func (h *AnchorHandler) HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":    "healthy",
		"service":   "hash-anchor",
		"version":   "1.0.0",
		"timestamp": "2024-01-01T00:00:00Z",
	})
}
