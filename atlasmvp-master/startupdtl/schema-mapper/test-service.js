const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testService() {
    console.log('🧪 Testing Schema Mapper Service...\n');

    try {
        // Test 1: Health Check
        console.log('1. Testing health check...');
        const healthResponse = await axios.get(`${BASE_URL}/health`);
        console.log('✅ Health check passed:', healthResponse.data);
        console.log('');

        // Test 2: Get ESG Schema
        console.log('2. Getting ESG schema...');
        const schemaResponse = await axios.get(`${BASE_URL}/schema/esg`);
        console.log('✅ ESG schema retrieved successfully');
        console.log('');

        // Test 3: Map JSON Data
        console.log('3. Testing JSON data mapping...');
        const mapResponse = await axios.post(`${BASE_URL}/map`, {
            data: {
                energy_consumption: '1500 kWh',
                carbon_emissions: '0.75 tonnes CO2e',
                supplier_name: 'Green Energy Solutions',
                reporting_period: '2023'
            }
        });
        console.log('✅ JSON mapping successful:');
        console.log(JSON.stringify(mapResponse.data, null, 2));
        console.log('');

        // Test 4: Validate Data
        console.log('4. Testing data validation...');
        const validateResponse = await axios.post(`${BASE_URL}/validate`, {
            data: mapResponse.data.data,
            schema_type: 'esg'
        });
        console.log('✅ Validation successful:', validateResponse.data.valid);
        console.log('');

        console.log('🎉 All tests passed! Service is working correctly.');

    } catch (error) {
        console.error('❌ Test failed:', error.response ? .data || error.message);
        process.exit(1);
    }
}

// Check if axios is available, if not, provide installation instructions
try {
    require.resolve('axios');
    testService();
} catch (error) {
    console.log('📦 Installing axios for testing...');
    console.log('Please run: npm install axios');
    console.log('Then run: node test-service.js');
}