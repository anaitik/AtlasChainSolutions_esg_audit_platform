package main

import (
	"log"
	"os"

	"hash-anchor/internal/config"
	"hash-anchor/internal/database"
	"hash-anchor/internal/handler"
	"hash-anchor/internal/service"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using system environment variables")
	}

	// Load configuration
	cfg := config.Load()

	// Initialize database
	db, err := database.Initialize(cfg.DatabaseURL)
	if err != nil {
		log.Fatal("Failed to initialize database:", err)
	}
	defer db.Close()

	// Initialize services
	hashService := service.NewHashService()
	guardianService := service.NewGuardianService(cfg.GuardianConfig)
	eventService := service.NewEventService(cfg.ReportingEngineURL)
	anchorService := service.NewAnchorService(db, hashService, guardianService, eventService)

	// Initialize handlers
	anchorHandler := handler.NewAnchorHandler(anchorService)

	// Setup routes
	router := gin.Default()
	router.POST("/anchor", anchorHandler.AnchorESGRecord)
	router.GET("/anchor/:hash", anchorHandler.GetAnchoredRecord)
	router.GET("/anchor/company/:company_id", anchorHandler.GetAnchoredRecordsByCompany)
	router.GET("/health", anchorHandler.HealthCheck)

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Starting hash-anchor service on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}
