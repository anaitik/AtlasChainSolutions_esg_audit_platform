#!/usr/bin/env node

/**
 * Startup script for the Signature Service
 * This script ensures proper initialization and provides helpful startup information
 */

const fs = require('fs');
const path = require('path');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
    console.log('⚠️  No .env file found. Creating one from env.example...');

    const envExamplePath = path.join(__dirname, 'env.example');
    if (fs.existsSync(envExamplePath)) {
        fs.copyFileSync(envExamplePath, envPath);
        console.log('✅ Created .env file from env.example');
        console.log('📝 Please review and update the .env file with your configuration');
    } else {
        console.log('❌ env.example file not found. Please create a .env file manually.');
        process.exit(1);
    }
}

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log('📁 Created logs directory');
}

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('📁 Created data directory');
}

console.log('🚀 Starting Signature Service...\n');

// Start the server
require('./src/server.js');