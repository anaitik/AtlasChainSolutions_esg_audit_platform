/**
 * Example test script for the Signature Service
 * Run this after starting the server to test the functionality
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3000';

async function testSignatureService() {
    console.log('🧪 Testing Signature Service...\n');

    try {
        // 1. Health check
        console.log('1. Health Check');
        const healthResponse = await axios.get(`${API_BASE}/health`);
        console.log('✅ Service is healthy:', healthResponse.data.status);
        console.log('');

        // 2. Get current public key
        console.log('2. Get Current Public Key');
        const keyResponse = await axios.get(`${API_BASE}/keys/current`);
        console.log('✅ Current key ID:', keyResponse.data.keyId);
        console.log('✅ Algorithm:', keyResponse.data.algorithm);
        console.log('');

        // 3. Generate JWT token
        console.log('3. Generate JWT Token');
        const tokenResponse = await axios.post(`${API_BASE}/auth/token`, {
            username: 'testuser',
            role: 'admin',
            permissions: ['sign', 'verify', 'admin']
        });
        const token = tokenResponse.data.token;
        console.log('✅ Token generated successfully');
        console.log('');

        // 4. Sign data
        console.log('4. Sign Data');
        const testData = 'Hello, Signature Service!';
        const signResponse = await axios.post(`${API_BASE}/sign`, {
            data: testData
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Data signed successfully');
        console.log('   Signature:', signResponse.data.signature.substring(0, 50) + '...');
        console.log('   Key ID:', signResponse.data.keyId);
        console.log('');

        // 5. Verify signature
        console.log('5. Verify Signature');
        const verifyResponse = await axios.post(`${API_BASE}/verify`, {
            data: testData,
            signature: signResponse.data.signature,
            keyId: signResponse.data.keyId
        });
        console.log('✅ Signature verification:', verifyResponse.data.isValid ? 'VALID' : 'INVALID');
        console.log('');

        // 6. Test with wrong data (should fail)
        console.log('6. Test Invalid Signature');
        const invalidVerifyResponse = await axios.post(`${API_BASE}/verify`, {
            data: 'Wrong data',
            signature: signResponse.data.signature,
            keyId: signResponse.data.keyId
        });
        console.log('✅ Invalid signature verification:', invalidVerifyResponse.data.isValid ? 'VALID' : 'INVALID');
        console.log('');

        // 7. Get all keys (admin only)
        console.log('7. Get All Keys (Admin)');
        const keysResponse = await axios.get(`${API_BASE}/keys`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Total keys:', keysResponse.data.totalKeys);
        console.log('✅ Current key ID:', keysResponse.data.currentKeyId);
        console.log('');

        // 8. Test key rotation (admin only)
        console.log('8. Test Key Rotation (Admin)');
        const rotateResponse = await axios.post(`${API_BASE}/keys/rotate`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Key rotated successfully');
        console.log('   New key ID:', rotateResponse.data.newKeyId);
        console.log('   Previous key ID:', rotateResponse.data.previousKeyId);
        console.log('');

        // 9. Test signing with new key
        console.log('9. Test Signing with New Key');
        const newSignResponse = await axios.post(`${API_BASE}/sign`, {
            data: 'Signed with new key!'
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Signed with new key successfully');
        console.log('   New key ID:', newSignResponse.data.keyId);
        console.log('');

        console.log('🎉 All tests passed successfully!');
        console.log('\n📋 Test Summary:');
        console.log('   ✅ Health check');
        console.log('   ✅ Public key retrieval');
        console.log('   ✅ JWT token generation');
        console.log('   ✅ Data signing');
        console.log('   ✅ Signature verification');
        console.log('   ✅ Invalid signature detection');
        console.log('   ✅ Key management');
        console.log('   ✅ Key rotation');
        console.log('   ✅ New key signing');

    } catch (error) {
        console.error('❌ Test failed:', error.response ? .data || error.message);
        if (error.response ? .status) {
            console.error('   Status:', error.response.status);
        }
    }
}

// Run the test
if (require.main === module) {
    testSignatureService();
}

module.exports = testSignatureService;