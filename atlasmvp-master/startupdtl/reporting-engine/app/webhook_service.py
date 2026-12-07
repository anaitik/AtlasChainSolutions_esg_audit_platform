"""
Webhook Service for Reporting Engine

This module handles webhook notifications to external services,
specifically for audit status changes and payment automation.
"""

import os
import json
import logging
from typing import Dict, Any, Optional
from datetime import datetime
import requests
from sqlalchemy.orm import Session
from app.models import Audit
from app.schemas import WebhookPayload

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class WebhookService:
    """Handles webhook notifications for audit status changes"""
    
    def __init__(self):
        self.payment_automator_url = os.environ.get('PAYMENT_AUTOMATOR_URL', 'http://localhost:7000')
        self.webhook_secret = os.environ.get('WEBHOOK_SECRET', 'your-webhook-secret-here')
        self.timeout = int(os.environ.get('WEBHOOK_TIMEOUT', '30'))
        
        # Configure requests session
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'User-Agent': 'reporting-engine/1.0.0',
            'X-Webhook-Secret': self.webhook_secret
        })
    
    def notify_audit_passed(self, audit: Audit) -> Dict[str, Any]:
        """
        Notify payment automator when audit is marked as passed
        
        Args:
            audit: The audit record that passed
            
        Returns:
            Dict containing notification result
        """
        webhook_id = self._generate_webhook_id()
        
        logger.info("Sending audit passed webhook", extra={
            'webhook_id': webhook_id,
            'audit_id': audit.id,
            'supplier_id': audit.supplier_id,
            'payment_amount': audit.payment_amount
        })
        
        try:
            # Prepare webhook payload
            payload = self._create_webhook_payload(audit)
            
            # Send webhook
            response = self._send_webhook(payload, webhook_id)
            
            result = {
                'webhook_id': webhook_id,
                'audit_id': audit.id,
                'success': response['success'],
                'timestamp': datetime.now().isoformat()
            }
            
            if response['success']:
                logger.info("Audit passed webhook sent successfully", extra={
                    'webhook_id': webhook_id,
                    'audit_id': audit.id
                })
            else:
                logger.error("Audit passed webhook failed", extra={
                    'webhook_id': webhook_id,
                    'audit_id': audit.id,
                    'error': response.get('error')
                })
                result['error'] = response.get('error')
            
            return result
            
        except Exception as e:
            logger.error("Webhook notification failed", extra={
                'webhook_id': webhook_id,
                'audit_id': audit.id,
                'error': str(e)
            })
            
            return {
                'webhook_id': webhook_id,
                'audit_id': audit.id,
                'success': False,
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }
    
    def _create_webhook_payload(self, audit: Audit) -> Dict[str, Any]:
        """Create webhook payload for audit passed notification"""
        return {
            'audit_id': audit.id,
            'company_id': audit.company_id,
            'supplier_id': audit.supplier_id,
            'payment_amount': audit.payment_amount,
            'currency': audit.currency,
            'audit_status': audit.audit_status,
            'audit_score': audit.audit_score,
            'timestamp': audit.audit_completed_at.isoformat() if audit.audit_completed_at else datetime.now().isoformat(),
            'metadata': {
                'report_id': audit.report_id,
                'auditor_name': audit.auditor_name,
                'audit_notes': audit.audit_notes,
                'source': 'reporting_engine'
            }
        }
    
    def _send_webhook(self, payload: Dict[str, Any], webhook_id: str) -> Dict[str, Any]:
        """Send webhook to payment automator"""
        try:
            response = self.session.post(
                f"{self.payment_automator_url}/webhook/audit_passed",
                json=payload,
                timeout=self.timeout
            )
            
            if response.status_code == 200:
                return {
                    'success': True,
                    'response': response.json()
                }
            else:
                return {
                    'success': False,
                    'error': f'Webhook returned status {response.status_code}',
                    'response': response.text
                }
                
        except requests.exceptions.RequestException as e:
            return {
                'success': False,
                'error': f'Webhook request failed: {str(e)}'
            }
    
    def _generate_webhook_id(self) -> str:
        """Generate unique webhook ID"""
        timestamp = int(datetime.now().timestamp() * 1000)
        import random
        random_suffix = random.randint(1000, 9999)
        return f"webhook_{timestamp}_{random_suffix}"
    
    def test_connectivity(self) -> Dict[str, Any]:
        """Test connectivity to payment automator"""
        try:
            response = self.session.get(f"{self.payment_automator_url}/health", timeout=5)
            return {
                'payment_automator_connected': response.status_code == 200,
                'payment_automator_status': response.json() if response.status_code == 200 else None,
                'error': None
            }
        except Exception as e:
            return {
                'payment_automator_connected': False,
                'payment_automator_status': None,
                'error': str(e)
            }
    
    def get_webhook_status(self, webhook_id: str) -> Optional[Dict[str, Any]]:
        """Get webhook status by ID"""
        # This would typically query a database or cache
        # For now, return a mock status
        return {
            'webhook_id': webhook_id,
            'status': 'sent',
            'timestamp': datetime.now().isoformat()
        }


# Global webhook service instance
webhook_service = WebhookService()




