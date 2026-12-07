"""Script to generate RSA key pair for digital signatures."""

import os
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.backends import default_backend


def generate_key_pair():
    """Generate RSA key pair for digital signatures."""
    
    # Create keys directory if it doesn't exist
    os.makedirs("keys", exist_ok=True)
    
    # Generate private key
    private_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
        backend=default_backend()
    )
    
    # Get public key
    public_key = private_key.public_key()
    
    # Serialize private key
    private_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption()
    )
    
    # Serialize public key
    public_pem = public_key.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo
    )
    
    # Write keys to files
    with open("keys/private_key.pem", "wb") as f:
        f.write(private_pem)
    
    with open("keys/public_key.pem", "wb") as f:
        f.write(public_pem)
    
    print("RSA key pair generated successfully!")
    print("Private key: keys/private_key.pem")
    print("Public key: keys/public_key.pem")
    print("\nNote: Keep the private key secure and never share it!")


if __name__ == "__main__":
    generate_key_pair()

