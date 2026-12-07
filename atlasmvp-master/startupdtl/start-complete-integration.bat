@echo off
echo Starting Complete ESG Integration Services...
echo.

echo Starting PostgreSQL (if not running)...
echo Please ensure PostgreSQL is running on localhost:5432
echo.

echo Starting Hash Anchor Service (Port 8080)...
start "Hash Anchor Service" cmd /k "cd hash-anchor && go run main.go"

timeout /t 5 /nobreak > nul

echo Starting Reporting Engine (Port 8000)...
start "Reporting Engine" cmd /k "cd reporting-engine && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000"

timeout /t 5 /nobreak > nul

echo Starting Data Validator API with Hash Anchor Integration (Port 5000)...
start "Data Validator API" cmd /k "cd data-validator && python start_api_server.py"

timeout /t 3 /nobreak > nul

echo Starting Schema Mapper (Port 3001)...
start "Schema Mapper" cmd /k "cd schema-mapper && npm start"

timeout /t 3 /nobreak > nul

echo Starting Atlas ERP Connector (Port 3000)...
start "Atlas ERP Connector" cmd /k "cd atlas-erp-connector && npm start"

timeout /t 5 /nobreak > nul

echo.
echo All services are starting up...
echo.
echo Service URLs:
echo - Atlas ERP Connector: http://localhost:3000
echo - Schema Mapper: http://localhost:3001
echo - Data Validator API: http://localhost:5000
echo - Reporting Engine: http://localhost:8000
echo - Hash Anchor Service: http://localhost:8080
echo.
echo To test the complete integration pipeline, run:
echo   cd atlas-erp-connector
echo   node test-integration.js
echo.
echo To test the hash anchor integration, run:
echo   cd data-validator
echo   python test_hash_anchor_integration.py
echo.
echo To test the hash anchor to reporting engine integration, run:
echo   python test_hash_anchor_reporting_integration.py
echo.
pause




