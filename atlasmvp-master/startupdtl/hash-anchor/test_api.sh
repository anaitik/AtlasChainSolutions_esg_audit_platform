#!/bin/bash

# Hash Anchor Service API Test Script

BASE_URL="http://localhost:8080"

echo "Testing Hash Anchor Service API"
echo "================================"

# Test health check
echo "1. Testing health check..."
curl -s -X GET "$BASE_URL/health" | jq .
echo ""

# Test anchoring an ESG record
echo "2. Testing ESG record anchoring..."
RESPONSE=$(curl -s -X POST "$BASE_URL/anchor" \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": "COMP001",
    "report_date": "2024-01-01",
    "esg_data": {
      "environmental": {
        "carbon_emissions": 1000,
        "renewable_energy_percentage": 75
      },
      "social": {
        "employee_satisfaction": 8.5,
        "diversity_index": 0.7
      },
      "governance": {
        "board_independence": 0.8,
        "audit_quality": "high"
      }
    },
    "metadata": {
      "reporting_standard": "GRI",
      "verification_status": "verified"
    }
  }')

echo "$RESPONSE" | jq .

# Extract hash from response for next test
HASH=$(echo "$RESPONSE" | jq -r '.hash')
echo ""

# Test retrieving record by hash
if [ "$HASH" != "null" ] && [ "$HASH" != "" ]; then
  echo "3. Testing record retrieval by hash: $HASH"
  curl -s -X GET "$BASE_URL/anchor/$HASH" | jq .
  echo ""
fi

# Test retrieving records by company
echo "4. Testing record retrieval by company..."
curl -s -X GET "$BASE_URL/anchor/company/COMP001" | jq .
echo ""

echo "API testing completed!"
