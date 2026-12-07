# Signature Service

A Node.js service for ECDSA signature generation, verification, and key rotation with JWT authentication using the secp256k1 curve.

## Features

- 🔐 **ECDSA Signatures**: Generate and verify digital signatures using secp256k1 curve
- 🔑 **Key Management**: Automatic key generation, storage, and rotation
- 🛡️ **JWT Authentication**: Secure API access with JWT tokens
- 🔄 **Key Rotation**: Support for rotating signing keys
- 📊 **Logging**: Comprehensive logging with Winston
- 🚦 **Rate Limiting**: Built-in rate limiting for API protection
- 🔒 **Security**: Helmet.js security headers and CORS protection

## Quick Start

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd signature-service
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp env.example .env
# Edit .env with your configuration
```

4. Start the service:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The service will start on `http://localhost:3000` by default.

## API Endpoints

### Authentication

#### Generate JWT Token
```http
POST /auth/token
Content-Type: application/json

{
  "username": "user123",
  "role": "admin",
  "permissions": ["sign", "verify", "admin"]
}
```

#### Generate API Key (Admin Only)
```http
POST /auth/api-key
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "serviceName": "my-service",
  "permissions": ["sign", "verify"]
}
```

### Signature Operations

#### Generate Signature
```http
POST /sign
Authorization: Bearer <token>
Content-Type: application/json

{
  "data": "Hello, World!",
  "keyId": "optional-specific-key-id"
}
```

**Response:**
```json
{
  "success": true,
  "signature": "base64-encoded-signature",
  "keyId": "key-uuid",
  "algorithm": "ECDSA-SHA256",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "dataHash": "sha256-hash-of-data"
}
```

#### Verify Signature
```http
POST /verify
Content-Type: application/json

{
  "data": "Hello, World!",
  "signature": "base64-encoded-signature",
  "keyId": "key-uuid"
}
```

**Response:**
```json
{
  "success": true,
  "isValid": true,
  "keyId": "key-uuid",
  "algorithm": "ECDSA-SHA256",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "dataHash": "sha256-hash-of-data"
}
```

### Key Management

#### Get Current Public Key
```http
GET /keys/current
```

#### Get All Keys (Admin Only)
```http
GET /keys
Authorization: Bearer <admin-token>
```

#### Rotate Key (Admin Only)
```http
POST /keys/rotate
Authorization: Bearer <admin-token>
```

#### Delete Key (Admin Only)
```http
DELETE /keys/:keyId
Authorization: Bearer <admin-token>
```

### Health Check
```http
GET /health
```

## Usage Examples

### Node.js Client Example

```javascript
const axios = require('axios');

const API_BASE = 'http://localhost:3000';

// Generate token
async function getToken() {
  const response = await axios.post(`${API_BASE}/auth/token`, {
    username: 'testuser',
    role: 'user'
  });
  return response.data.token;
}

// Sign data
async function signData(data, token) {
  const response = await axios.post(`${API_BASE}/sign`, {
    data: data
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Verify signature
async function verifySignature(data, signature, keyId) {
  const response = await axios.post(`${API_BASE}/verify`, {
    data: data,
    signature: signature,
    keyId: keyId
  });
  return response.data;
}

// Example usage
async function example() {
  try {
    const token = await getToken();
    const signResult = await signData('Hello, World!', token);
    const verifyResult = await verifySignature(
      'Hello, World!',
      signResult.signature,
      signResult.keyId
    );
    
    console.log('Signature valid:', verifyResult.isValid);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}
```

### cURL Examples

```bash
# Get token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","role":"admin"}' | \
  jq -r '.token')

# Sign data
curl -X POST http://localhost:3000/sign \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"data":"Hello, World!"}'

# Verify signature
curl -X POST http://localhost:3000/verify \
  -H "Content-Type: application/json" \
  -d '{"data":"Hello, World!","signature":"<signature>","keyId":"<keyId>"}'
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `JWT_SECRET` | JWT signing secret | `your-super-secret-jwt-key-change-in-production` |
| `JWT_EXPIRY` | JWT token expiry | `24h` |
| `ALLOWED_ORIGINS` | CORS allowed origins | `*` |
| `RATE_LIMIT_MAX` | Rate limit per window | `100` |
| `LOG_LEVEL` | Logging level | `info` |

### Key Storage

Keys are automatically stored in the `./data/keys/` directory. Each key is stored as a JSON file with the following structure:

```json
{
  "privateKey": "-----BEGIN PRIVATE KEY-----...",
  "publicKey": "-----BEGIN PUBLIC KEY-----...",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "isActive": true
}
```

## Security Considerations

1. **JWT Secret**: Change the default JWT secret in production
2. **Key Storage**: Ensure the `./data/keys/` directory has proper file permissions
3. **HTTPS**: Use HTTPS in production environments
4. **Rate Limiting**: Adjust rate limits based on your use case
5. **CORS**: Configure allowed origins appropriately
6. **Logging**: Monitor logs for suspicious activity

## Development

### Scripts

- `npm start` - Start the production server
- `npm run dev` - Start the development server with nodemon
- `npm test` - Run tests (when implemented)

### Project Structure

```
src/
├── server.js              # Main server file
├── middleware/
│   └── auth.js            # JWT authentication middleware
├── routes/
│   └── signature.js       # API routes
└── services/
    └── keyManager.js      # ECDSA key management
```

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Support

For issues and questions, please create an issue in the repository.
