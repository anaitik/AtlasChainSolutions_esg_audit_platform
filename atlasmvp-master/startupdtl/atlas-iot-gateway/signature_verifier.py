"""Digital signature verification for IoT data."""

import json
import base64
import hashlib
from typing import Dict, Any, Optional, Tuple
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.exceptions import InvalidSignature
import structlog
from config import settings

logger = structlog.get_logger()


class SignatureVerifier:
    """Digital signature verifier for IoT events."""
    
    def __init__(self):
        self.public_key = self._load_public_key()
        self.verify_signatures = settings.verify_signatures
    
    def _load_public_key(self) -> Optional[rsa.RSAPublicKey]:
        """Load the public key for signature verification."""
        try:
            if not settings.verify_signatures:
                logger.info("Signature verification disabled")
                return None
                
            with open(settings.public_key_path, 'rb') as key_file:
                public_key = serialization.load_pem_public_key(key_file.read())
                logger.info("Public key loaded successfully")
                return public_key
        except FileNotFoundError:
            logger.warning("Public key file not found, signature verification disabled", 
                         path=settings.public_key_path)
            return None
        except Exception as e:
            logger.error("Failed to load public key", error=str(e))
            return None
    
    def _create_payload_hash(self, data: Dict[str, Any]) -> bytes:
        """
        Create a hash of the payload for signature verification.
        
        Args:
            data: IoT event data
            
        Returns:
            SHA-256 hash of the payload
        """
        # Remove signature from data if present
        payload_data = {k: v for k, v in data.items() if k != 'signature'}
        
        # Sort keys for consistent hashing
        sorted_payload = json.dumps(payload_data, sort_keys=True, separators=(',', ':'))
        
        # Create SHA-256 hash
        return hashlib.sha256(sorted_payload.encode('utf-8')).digest()
    
    def _decode_signature(self, signature: str) -> bytes:
        """
        Decode base64 signature.
        
        Args:
            signature: Base64 encoded signature
            
        Returns:
            Decoded signature bytes
        """
        try:
            return base64.b64decode(signature)
        except Exception as e:
            logger.error("Failed to decode signature", error=str(e))
            raise ValueError(f"Invalid signature format: {str(e)}")
    
    def verify_signature(self, data: Dict[str, Any], signature: str) -> Tuple[bool, Optional[str]]:
        """
        Verify digital signature of IoT data.
        
        Args:
            data: IoT event data
            signature: Base64 encoded signature
            
        Returns:
            Tuple of (is_valid, error_message)
        """
        if not self.verify_signatures:
            logger.debug("Signature verification disabled, skipping")
            return True, None
        
        if not self.public_key:
            logger.warning("No public key available, signature verification failed")
            return False, "No public key available for verification"
        
        if not signature:
            logger.warning("No signature provided")
            return False, "No signature provided"
        
        try:
            # Create payload hash
            payload_hash = self._create_payload_hash(data)
            
            # Decode signature
            signature_bytes = self._decode_signature(signature)
            
            # Verify signature
            self.public_key.verify(
                signature_bytes,
                payload_hash,
                padding.PSS(
                    mgf=padding.MGF1(hashes.SHA256()),
                    salt_length=padding.PSS.MAX_LENGTH
                ),
                hashes.SHA256()
            )
            
            logger.info("Signature verification successful", 
                       device_id=data.get("device_id"))
            return True, None
            
        except InvalidSignature:
            error_msg = "Invalid signature"
            logger.warning("Signature verification failed", 
                          device_id=data.get("device_id"), error=error_msg)
            return False, error_msg
        except Exception as e:
            error_msg = f"Signature verification error: {str(e)}"
            logger.error("Signature verification error", 
                        device_id=data.get("device_id"), error=error_msg)
            return False, error_msg
    
    def verify_iot_event(self, data: Dict[str, Any]) -> Tuple[bool, Optional[str]]:
        """
        Verify IoT event signature.
        
        Args:
            data: IoT event data with signature
            
        Returns:
            Tuple of (is_valid, error_message)
        """
        signature = data.get('signature')
        if not signature:
            if self.verify_signatures:
                return False, "Signature is required"
            else:
                return True, None
        
        return self.verify_signature(data, signature)


# Global signature verifier instance
signature_verifier = SignatureVerifier()

