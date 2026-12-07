.PHONY: build run test clean docker-build docker-run docker-stop

# Build the application
build:
	go build -o bin/hash-anchor main.go

# Run the application
run:
	go run main.go

# Run tests
test:
	go test ./...

# Clean build artifacts
clean:
	rm -rf bin/

# Build Docker image
docker-build:
	docker build -t hash-anchor .

# Run with Docker Compose
docker-run:
	docker-compose up -d

# Stop Docker Compose services
docker-stop:
	docker-compose down

# View logs
logs:
	docker-compose logs -f hash-anchor

# Install dependencies
deps:
	go mod download
	go mod tidy

# Format code
fmt:
	go fmt ./...

# Lint code
lint:
	golangci-lint run

# Database migrations (if needed)
migrate:
	# Add migration commands here if using a migration tool

# Development setup
dev-setup:
	cp env.example .env
	@echo "Please edit .env file with your configuration"
