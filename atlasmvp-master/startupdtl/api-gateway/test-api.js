#!/usr/bin/env node

/**
 * Simple API Gateway test script
 * Tests basic functionality without requiring all services to be running
 */

const axios = require('axios');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000';

async function testAPI() {
    console.log('🧪 Testing API Gateway...\n');

    try {
        // Test 1: Root endpoint
        console.log('1. Testing root endpoint...');
        const rootResponse = await axios.get(`${API_BASE_URL}/`);
        console.log('✅ Root endpoint working');
        console.log(`   Service: ${rootResponse.data.service}`);
        console.log(`   Version: ${rootResponse.data.version}\n`);

        // Test 2: Health check
        console.log('2. Testing health check...');
        const healthResponse = await axios.get(`${API_BASE_URL}/health`);
        console.log('✅ Health check working');
        console.log(`   Status: ${healthResponse.data.status}\n`);

        // Test 3: Detailed health check
        console.log('3. Testing detailed health check...');
        const detailedHealthResponse = await axios.get(`${API_BASE_URL}/health/detailed`);
        console.log('✅ Detailed health check working');
        console.log(`   Status: ${detailedHealthResponse.data.status}`);
        console.log(`   Services: ${detailedHealthResponse.data.summary.healthy}/${detailedHealthResponse.data.summary.total} healthy\n`);

        // Test 4: Authentication - Login
        console.log('4. Testing authentication...');
        const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
            email: 'admin@esgplatform.com',
            password: 'admin123'
        });
        console.log('✅ Authentication working');
        console.log(`   User: ${loginResponse.data.user.email}`);
        console.log(`   Role: ${loginResponse.data.user.role}\n`);

        const accessToken = loginResponse.data.accessToken;

        // Test 5: GraphQL endpoint (basic query)
        console.log('5. Testing GraphQL endpoint...');
        const graphqlResponse = await axios.post(`${API_BASE_URL}/graphql`, {
            query: `
        query {
          me {
            id
            email
            role
          }
        }
      `
        }, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        console.log('✅ GraphQL endpoint working');
        console.log(`   User ID: ${graphqlResponse.data.data.me.id}`);
        console.log(`   User Email: ${graphqlResponse.data.data.me.email}\n`);

        // Test 6: GraphQL - Get companies
        console.log('6. Testing GraphQL companies query...');
        const companiesResponse = await axios.post(`${API_BASE_URL}/graphql`, {
            query: `
        query {
          companies {
            id
            name
            isin
            sector
            country
          }
        }
      `
        }, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        console.log('✅ GraphQL companies query working');
        console.log(`   Companies found: ${companiesResponse.data.data.companies.length}\n`);

        console.log('🎉 All tests passed! API Gateway is working correctly.');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.response) {
            console.error('   Status:', error.response.status);
            console.error('   Data:', error.response.data);
        }
        process.exit(1);
    }
}

// Run tests
testAPI();