#!/usr/bin/env python3
"""
Hash Anchor Integration Service for ESG Data Validator

This module handles the integration between the data-validator and hash-anchor service.
When validation status is "verified", it automatically sends the payload to hash-anchor
for on-chain proof creation and stores the returned transaction ID.
"""

import json
import logging
import os
import requests
from typing import Dict, Any, Optional
from datetime import datetime
import psycopg2
from psycopg2.extras import RealDictCursor

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class HashAnchorIntegration:
    """Integration service for hash-anchor functionality"""
    
    def __init__(self):
        self.hash_anchor_url = os.environ.get('HASH_ANCHOR_URL', 'http://localhost:8080')
        self.database_url = os.environ.get('DATABASE_URL', 'postgres://user:password@localhost:5432/hash_anchor?sslmode=disable')
        self.timeout = int(os.environ.get('HASH_ANCHOR_TIMEOUT', '30'))
        
        # Initialize database connection
        self.db_connection = None
        self._init_database()
    
    def _init_database(self):
        """Initialize database connection"""
        try:
            self.db_connection = psycopg2.connect(self.database_url)
            logger.info("Database connection established successfully")
        except psycopg2.Error as e:
            logger.error(f"Failed to connect to database: {e}")
            self.db_connection = None
    
    def process_verified_record(self, validation_result: Dict[str, Any], original_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Process a verified ESG record by sending it to hash-anchor for on-chain proof creation
        
        Args:
            validation_result: The validation result from ESGDataValidator
            original_data: The original ESG data that was validated
            
        Returns:
            Dict containing the integration result
        """
        integration_id = self._generate_integration_id()
        logger.info("Processing verified record for hash anchoring", extra={
            'integration_id': integration_id,
            'record_id': validation_result.get('record_id'),
            'score': validation_result.get('score'),
            'status': validation_result.get('status')
        })
        
        try:
            # Step 1: Prepare payload for hash-anchor
            anchor_payload = self._prepare_anchor_payload(validation_result, original_data)
            
            # Step 2: Send to hash-anchor service
            anchor_response = self._send_to_hash_anchor(anchor_payload, integration_id)
            
            # Step 3: Store transaction ID in database
            if anchor_response.get('success'):
                self._store_transaction_id(validation_result, anchor_response, integration_id)
            
            result = {
                'integration_id': integration_id,
                'success': anchor_response.get('success', False),
                'timestamp': datetime.now().isoformat(),
                'validation_result': validation_result,
                'anchor_response': anchor_response,
                'transaction_stored': anchor_response.get('success', False)
            }
            
            logger.info("Hash anchor integration completed", extra={
                'integration_id': integration_id,
                'success': result['success'],
                'hedera_tx_id': anchor_response.get('hedera_tx_id')
            })
            
            return result
            
        except Exception as e:
            logger.error("Hash anchor integration failed", extra={
                'integration_id': integration_id,
                'error': str(e)
            })
            
            return {
                'integration_id': integration_id,
                'success': False,
                'timestamp': datetime.now().isoformat(),
                'validation_result': validation_result,
                'error': str(e),
                'transaction_stored': False
            }
    
    def _prepare_anchor_payload(self, validation_result: Dict[str, Any], original_data: Dict[str, Any]) -> Dict[str, Any]:
        """Prepare the payload for hash-anchor service"""
        
        # Extract company ID from the data
        company_id = original_data.get('company_id') or original_data.get('company_name', 'unknown')
        
        # Extract report date
        report_date = original_data.get('report_date') or original_data.get('reporting_date', datetime.now().strftime('%Y-%m-%d'))
        
        # Prepare ESG data with validation information
        esg_data = {
            **original_data,
            'validation_score': validation_result.get('score'),
            'validation_status': validation_result.get('status'),
            'validation_timestamp': validation_result.get('details', {}).get('validation_timestamp'),
            'validation_details': validation_result.get('details', {})
        }
        
        # Prepare metadata
        metadata = {
            'source': 'esg_data_validator',
            'validation_id': validation_result.get('record_id'),
            'integration_timestamp': datetime.now().isoformat(),
            'validator_version': '1.0.0'
        }
        
        payload = {
            'company_id': company_id,
            'report_date': report_date,
            'esg_data': esg_data,
            'metadata': metadata
        }
        
        return payload
    
    def _send_to_hash_anchor(self, payload: Dict[str, Any], integration_id: str) -> Dict[str, Any]:
        """Send payload to hash-anchor service"""
        try:
            logger.info("Sending payload to hash-anchor service", extra={
                'integration_id': integration_id,
                'url': f"{self.hash_anchor_url}/anchor"
            })
            
            response = requests.post(
                f"{self.hash_anchor_url}/anchor",
                json=payload,
                timeout=self.timeout,
                headers={'Content-Type': 'application/json'}
            )
            
            if response.status_code in [200, 202]:  # 202 for partial success
                response_data = response.json()
                return {
                    'success': True,
                    'status': response_data.get('status'),
                    'message': response_data.get('message'),
                    'hash': response_data.get('hash'),
                    'hedera_tx_id': response_data.get('hedera_tx_id'),
                    'block_hash': response_data.get('block_hash'),
                    'anchor_id': response_data.get('id')
                }
            else:
                error_msg = f"Hash-anchor service returned status {response.status_code}"
                try:
                    error_data = response.json()
                    error_msg += f": {error_data.get('message', 'Unknown error')}"
                except:
                    error_msg += f": {response.text}"
                
                return {
                    'success': False,
                    'error': error_msg,
                    'status_code': response.status_code
                }
                
        except requests.exceptions.RequestException as e:
            logger.error("Request to hash-anchor failed", extra={
                'integration_id': integration_id,
                'error': str(e)
            })
            return {
                'success': False,
                'error': f"Request failed: {str(e)}"
            }
        except Exception as e:
            logger.error("Unexpected error sending to hash-anchor", extra={
                'integration_id': integration_id,
                'error': str(e)
            })
            return {
                'success': False,
                'error': f"Unexpected error: {str(e)}"
            }
    
    def _store_transaction_id(self, validation_result: Dict[str, Any], anchor_response: Dict[str, Any], integration_id: str):
        """Store the transaction ID and related information in the database"""
        if not self.db_connection:
            logger.warning("Database connection not available, skipping transaction storage")
            return
        
        try:
            with self.db_connection.cursor(cursor_factory=RealDictCursor) as cursor:
                # Create a table for tracking validation-to-anchor mappings if it doesn't exist
                create_table_sql = """
                CREATE TABLE IF NOT EXISTS validation_anchor_mappings (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    validation_record_id VARCHAR(255) NOT NULL,
                    validation_score INTEGER NOT NULL,
                    validation_status VARCHAR(50) NOT NULL,
                    anchor_hash VARCHAR(64),
                    hedera_tx_id VARCHAR(255),
                    block_hash VARCHAR(255),
                    anchor_status VARCHAR(50),
                    integration_id VARCHAR(255) NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                );
                
                CREATE INDEX IF NOT EXISTS idx_validation_anchor_mappings_record_id 
                ON validation_anchor_mappings(validation_record_id);
                CREATE INDEX IF NOT EXISTS idx_validation_anchor_mappings_hedera_tx_id 
                ON validation_anchor_mappings(hedera_tx_id);
                """
                
                cursor.execute(create_table_sql)
                
                # Insert the mapping record
                insert_sql = """
                INSERT INTO validation_anchor_mappings (
                    validation_record_id, validation_score, validation_status,
                    anchor_hash, hedera_tx_id, block_hash, anchor_status, integration_id
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """
                
                cursor.execute(insert_sql, (
                    validation_result.get('record_id'),
                    validation_result.get('score'),
                    validation_result.get('status'),
                    anchor_response.get('hash'),
                    anchor_response.get('hedera_tx_id'),
                    anchor_response.get('block_hash'),
                    anchor_response.get('status'),
                    integration_id
                ))
                
                self.db_connection.commit()
                
                logger.info(f"Transaction ID stored successfully", {
                    'integration_id': integration_id,
                    'validation_record_id': validation_result.get('record_id'),
                    'hedera_tx_id': anchor_response.get('hedera_tx_id')
                })
                
        except Exception as e:
            logger.error("Failed to store transaction ID", extra={
                'integration_id': integration_id,
                'error': str(e)
            })
            if self.db_connection:
                self.db_connection.rollback()
    
    def _generate_integration_id(self) -> str:
        """Generate a unique integration ID"""
        timestamp = int(datetime.now().timestamp() * 1000)
        import random
        random_suffix = random.randint(1000, 9999)
        return f"hash_int_{timestamp}_{random_suffix}"
    
    def get_anchor_status(self, validation_record_id: str) -> Optional[Dict[str, Any]]:
        """Get the anchor status for a validation record"""
        if not self.db_connection:
            return None
        
        try:
            with self.db_connection.cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT * FROM validation_anchor_mappings 
                    WHERE validation_record_id = %s 
                    ORDER BY created_at DESC 
                    LIMIT 1
                """, (validation_record_id,))
                
                result = cursor.fetchone()
                if result:
                    return dict(result)
                return None
                
        except Exception as e:
            logger.error("Failed to get anchor status", extra={
                'validation_record_id': validation_record_id,
                'error': str(e)
            })
            return None
    
    def test_connectivity(self) -> Dict[str, Any]:
        """Test connectivity to hash-anchor service and database"""
        results = {
            'hash_anchor': {'connected': False, 'error': None},
            'database': {'connected': False, 'error': None}
        }
        
        # Test hash-anchor connectivity
        try:
            response = requests.get(f"{self.hash_anchor_url}/health", timeout=5)
            results['hash_anchor']['connected'] = response.status_code == 200
            if response.status_code == 200:
                results['hash_anchor']['service_info'] = response.json()
        except Exception as e:
            results['hash_anchor']['error'] = str(e)
        
        # Test database connectivity
        try:
            if self.db_connection:
                with self.db_connection.cursor() as cursor:
                    cursor.execute("SELECT 1")
                    results['database']['connected'] = True
            else:
                results['database']['error'] = 'Database connection not initialized'
        except Exception as e:
            results['database']['error'] = str(e)
        
        return results
    
    def close(self):
        """Close database connection"""
        if self.db_connection:
            self.db_connection.close()
            logger.info("Database connection closed")


# Global instance
hash_anchor_integration = HashAnchorIntegration()
