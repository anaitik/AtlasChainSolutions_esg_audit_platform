@echo off
REM ESG Platform API Gateway Startup Script for Windows

echo 🚀 Starting ESG Platform API Gateway...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo ⚠️  .env file not found. Creating from env.example...
    copy env.example .env
    echo 📝 Please edit .env file with your configuration before starting the service.
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
)

echo 🎯 Starting API Gateway...

REM Start the service
if "%1"=="dev" (
    echo 🔧 Starting in development mode...
    npm run dev
) else (
    echo 🏭 Starting in production mode...
    npm start
)

pause
