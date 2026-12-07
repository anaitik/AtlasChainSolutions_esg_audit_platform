const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

class KeyManager {
    constructor() {
        this.keys = new Map(); // keyId -> { privateKey, publicKey, createdAt, isActive }
        this.currentKeyId = null;
        this.keyStoragePath = path.join(process.cwd(), 'data', 'keys');
        this.initialized = false;
    }

    async init() {
        if (!this.initialized) {
            await this.initializeStorage();
            this.initialized = true;
        }
    }

    async initializeStorage() {
        try {
            await fs.mkdir(this.keyStoragePath, { recursive: true });
            await this.loadKeysFromStorage();

            // If no keys exist, generate the first one
            if (this.keys.size === 0) {
                await this.generateNewKey();
            }
        } catch (error) {
            console.error('Failed to initialize key storage:', error);
            throw error;
        }
    }

    async generateNewKey() {
        try {
            const keyPair = crypto.generateKeyPairSync('ec', {
                namedCurve: 'secp256k1',
                publicKeyEncoding: {
                    type: 'spki',
                    format: 'pem'
                },
                privateKeyEncoding: {
                    type: 'pkcs8',
                    format: 'pem'
                }
            });

            const keyId = crypto.randomUUID();
            const keyData = {
                privateKey: keyPair.privateKey,
                publicKey: keyPair.publicKey,
                createdAt: new Date().toISOString(),
                isActive: true
            };

            this.keys.set(keyId, keyData);
            this.currentKeyId = keyId;

            // Save to storage
            await this.saveKeyToStorage(keyId, keyData);

            console.log(`Generated new ECDSA key with ID: ${keyId}`);
            return { keyId, publicKey: keyPair.publicKey };
        } catch (error) {
            console.error('Failed to generate new key:', error);
            throw error;
        }
    }

    async saveKeyToStorage(keyId, keyData) {
        try {
            const keyPath = path.join(this.keyStoragePath, `${keyId}.json`);
            await fs.writeFile(keyPath, JSON.stringify(keyData, null, 2));
        } catch (error) {
            console.error(`Failed to save key ${keyId} to storage:`, error);
            throw error;
        }
    }

    async loadKeysFromStorage() {
        try {
            const files = await fs.readdir(this.keyStoragePath);
            const keyFiles = files.filter(file => file.endsWith('.json'));

            for (const file of keyFiles) {
                const keyId = file.replace('.json', '');
                const keyPath = path.join(this.keyStoragePath, file);
                const keyData = JSON.parse(await fs.readFile(keyPath, 'utf8'));

                this.keys.set(keyId, keyData);

                // Set the most recent active key as current
                if (keyData.isActive && (!this.currentKeyId || keyData.createdAt > this.keys.get(this.currentKeyId).createdAt)) {
                    this.currentKeyId = keyId;
                }
            }
        } catch (error) {
            console.error('Failed to load keys from storage:', error);
            throw error;
        }
    }

    getCurrentKey() {
        if (!this.currentKeyId || !this.keys.has(this.currentKeyId)) {
            throw new Error('No active key found');
        }
        return this.keys.get(this.currentKeyId);
    }

    getCurrentKeyId() {
        return this.currentKeyId;
    }

    getPublicKey(keyId = null) {
        const targetKeyId = keyId || this.currentKeyId;
        if (!targetKeyId || !this.keys.has(targetKeyId)) {
            throw new Error(`Key not found: ${targetKeyId}`);
        }
        return this.keys.get(targetKeyId).publicKey;
    }

    getPrivateKey(keyId = null) {
        const targetKeyId = keyId || this.currentKeyId;
        if (!targetKeyId || !this.keys.has(targetKeyId)) {
            throw new Error(`Key not found: ${targetKeyId}`);
        }
        return this.keys.get(targetKeyId).privateKey;
    }

    async rotateKey() {
        try {
            // Deactivate current key
            if (this.currentKeyId) {
                const currentKey = this.keys.get(this.currentKeyId);
                currentKey.isActive = false;
                await this.saveKeyToStorage(this.currentKeyId, currentKey);
            }

            // Generate new key
            const newKey = await this.generateNewKey();

            console.log(`Key rotated from ${this.currentKeyId} to ${newKey.keyId}`);
            return newKey;
        } catch (error) {
            console.error('Failed to rotate key:', error);
            throw error;
        }
    }

    async sign(data, keyId = null) {
        try {
            const privateKey = this.getPrivateKey(keyId);
            const sign = crypto.createSign('SHA256');
            sign.update(data);
            sign.end();

            const signature = sign.sign(privateKey, 'base64');
            const usedKeyId = keyId || this.currentKeyId;

            return {
                signature,
                keyId: usedKeyId,
                algorithm: 'ECDSA-SHA256',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Failed to sign data:', error);
            throw error;
        }
    }

    async verify(data, signature, keyId = null) {
        try {
            const publicKey = this.getPublicKey(keyId);
            const verify = crypto.createVerify('SHA256');
            verify.update(data);
            verify.end();

            const isValid = verify.verify(publicKey, signature, 'base64');
            const usedKeyId = keyId || this.currentKeyId;

            return {
                isValid,
                keyId: usedKeyId,
                algorithm: 'ECDSA-SHA256',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Failed to verify signature:', error);
            return {
                isValid: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    getAllKeys() {
        const keys = [];
        for (const [keyId, keyData] of this.keys.entries()) {
            keys.push({
                keyId,
                publicKey: keyData.publicKey,
                createdAt: keyData.createdAt,
                isActive: keyData.isActive
            });
        }
        return keys.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    async deleteKey(keyId) {
        try {
            if (!this.keys.has(keyId)) {
                throw new Error(`Key not found: ${keyId}`);
            }

            if (keyId === this.currentKeyId) {
                throw new Error('Cannot delete the current active key');
            }

            this.keys.delete(keyId);

            // Remove from storage
            const keyPath = path.join(this.keyStoragePath, `${keyId}.json`);
            await fs.unlink(keyPath);

            console.log(`Deleted key: ${keyId}`);
            return true;
        } catch (error) {
            console.error(`Failed to delete key ${keyId}:`, error);
            throw error;
        }
    }
}

module.exports = KeyManager;