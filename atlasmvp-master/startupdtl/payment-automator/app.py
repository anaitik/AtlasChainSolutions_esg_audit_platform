#!/usr/bin/env python3
"""
Payment Automator Service

A microservice that handles automated payments based on audit results
from the reporting-engine. When an audit is marked as "passed",
it processes payments with the specified amount and supplier ID.
"""

import os
import json
import logging
from datetime import datetime
from typing import Dict, Any, Optional
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
PAYMENT_GATEWAY_URL = os.environ.get('PAYMENT_GATEWAY_URL', 'http://localhost:9000')
WEBHOOK_SECRET = os.environ.get('WEBHOOK_SECRET', 'your-webhook-secret-here')
PAYMENT_TIMEOUT = int(os.environ.get('PAYMENT_TIMEOUT', '30'))

class PaymentProcessor:
    """Handles payment processing logic"""
    
    def __init__(self):
        self.payment_gateway_url = PAYMENT_GATEWAY_URL
        self.webhook_secret = WEBHOOK_SECRET
        self.timeout = PAYMENT_TIMEOUT
    
    def process_audit_passed_payment(self, audit_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Process payment when audit is marked as passed
        
        Args:
            audit_data: Audit data containing payment information
            
        Returns:
            Dict containing payment processing result
        """
        payment_id = self._generate_payment_id()
        
        logger.info("Processing audit passed payment", extra={
            'payment_id': payment_id,
            'supplier_id': audit_data.get('supplier_id'),
            'amount': audit_data.get('payment_amount')
        })
        
        try:
            # Step 1: Validate payment data
            validation_result = self._validate_payment_data(audit_data)
            if not validation_result['valid']:
                return {
                    'payment_id': payment_id,
                    'status': 'failed',
                    'error': validation_result['error'],
                    'timestamp': datetime.now().isoformat()
                }
            
            # Step 2: Create payment request
            payment_request = self._create_payment_request(audit_data, payment_id)
            
            # Step 3: Submit to payment gateway
            gateway_result = self._submit_to_payment_gateway(payment_request)
            
            # Step 4: Process result
            if gateway_result['success']:
                result = {
                    'payment_id': payment_id,
                    'status': 'completed',
                    'supplier_id': audit_data.get('supplier_id'),
                    'amount': audit_data.get('payment_amount'),
                    'currency': audit_data.get('currency', 'EUR'),
                    'gateway_transaction_id': gateway_result.get('transaction_id'),
                    'timestamp': datetime.now().isoformat()
                }
                
                logger.info("Payment processed successfully", extra={
                    'payment_id': payment_id,
                    'gateway_transaction_id': gateway_result.get('transaction_id')
                })
                
                return result
            else:
                return {
                    'payment_id': payment_id,
                    'status': 'failed',
                    'error': gateway_result.get('error', 'Payment gateway error'),
                    'timestamp': datetime.now().isoformat()
                }
                
        except Exception as e:
            logger.error("Payment processing failed", extra={
                'payment_id': payment_id,
                'error': str(e)
            })
            
            return {
                'payment_id': payment_id,
                'status': 'failed',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }
    
    def _validate_payment_data(self, audit_data: Dict[str, Any]) -> Dict[str, Any]:
        """Validate payment data from audit"""
        required_fields = ['supplier_id', 'payment_amount']
        
        for field in required_fields:
            if field not in audit_data or audit_data[field] is None:
                return {
                    'valid': False,
                    'error': f'Missing required field: {field}'
                }
        
        # Validate amount
        try:
            amount = float(audit_data['payment_amount'])
            if amount <= 0:
                return {
                    'valid': False,
                    'error': 'Payment amount must be greater than 0'
                }
        except (ValueError, TypeError):
            return {
                'valid': False,
                'error': 'Invalid payment amount format'
            }
        
        return {'valid': True}
    
    def _create_payment_request(self, audit_data: Dict[str, Any], payment_id: str) -> Dict[str, Any]:
        """Create payment request for gateway"""
        return {
            'payment_id': payment_id,
            'supplier_id': audit_data['supplier_id'],
            'amount': float(audit_data['payment_amount']),
            'currency': audit_data.get('currency', 'EUR'),
            'description': f"Payment for audit passed - {audit_data.get('audit_id', 'unknown')}",
            'metadata': {
                'audit_id': audit_data.get('audit_id'),
                'company_id': audit_data.get('company_id'),
                'report_id': audit_data.get('report_id'),
                'audit_timestamp': audit_data.get('timestamp'),
                'source': 'reporting_engine_webhook'
            }
        }
    
    def _submit_to_payment_gateway(self, payment_request: Dict[str, Any]) -> Dict[str, Any]:
        """Submit payment request to payment gateway"""
        try:
            logger.info("Submitting payment to gateway", extra={
                'payment_id': payment_request['payment_id'],
                'amount': payment_request['amount']
            })
            
            response = requests.post(
                f"{self.payment_gateway_url}/payments",
                json=payment_request,
                timeout=self.timeout,
                headers={'Content-Type': 'application/json'}
            )
            
            if response.status_code == 200:
                return {
                    'success': True,
                    'transaction_id': response.json().get('transaction_id'),
                    'gateway_response': response.json()
                }
            else:
                return {
                    'success': False,
                    'error': f'Gateway returned status {response.status_code}',
                    'gateway_response': response.text
                }
                
        except requests.exceptions.RequestException as e:
            logger.error("Payment gateway request failed", extra={
                'payment_id': payment_request['payment_id'],
                'error': str(e)
            })
            return {
                'success': False,
                'error': f'Gateway request failed: {str(e)}'
            }
    
    def _generate_payment_id(self) -> str:
        """Generate unique payment ID"""
        timestamp = int(datetime.now().timestamp() * 1000)
        import random
        random_suffix = random.randint(1000, 9999)
        return f"pay_{timestamp}_{random_suffix}"
    
    def get_payment_status(self, payment_id: str) -> Optional[Dict[str, Any]]:
        """Get payment status by ID"""
        # This would typically query a database
        # For now, return a mock status
        return {
            'payment_id': payment_id,
            'status': 'completed',
            'timestamp': datetime.now().isoformat()
        }
    
    def test_connectivity(self) -> Dict[str, Any]:
        """Test connectivity to payment gateway"""
        try:
            response = requests.get(f"{self.payment_gateway_url}/health", timeout=5)
            return {
                'gateway_connected': response.status_code == 200,
                'gateway_status': response.json() if response.status_code == 200 else None,
                'error': None
            }
        except Exception as e:
            return {
                'gateway_connected': False,
                'gateway_status': None,
                'error': str(e)
            }

# Initialize payment processor
payment_processor = PaymentProcessor()

@app.route('/')
def root():
    """Root endpoint with API information"""
    return jsonify({
        'service': 'Payment Automator',
        'version': '1.0.0',
        'description': 'Microservice for automated payment processing based on audit results',
        'endpoints': {
            'health': '/health',
            'webhook': '/webhook/audit_passed',
            'payment_status': '/payments/{payment_id}/status',
            'test': '/test'
        }
    })

@app.route('/health')
def health_check():
    """Health check endpoint"""
    connectivity = payment_processor.test_connectivity()
    
    return jsonify({
        'status': 'healthy',
        'service': 'payment-automator',
        'version': '1.0.0',
        'timestamp': datetime.now().isoformat(),
        'connectivity': connectivity
    })

@app.route('/webhook/audit_passed', methods=['POST'])
def handle_audit_passed_webhook():
    """Handle webhook for audit passed events"""
    try:
        # Verify webhook signature (basic implementation)
        webhook_secret = request.headers.get('X-Webhook-Secret')
        if webhook_secret != WEBHOOK_SECRET:
            return jsonify({
                'error': 'Invalid webhook secret'
            }), 401
        
        # Get audit data from request
        audit_data = request.get_json()
        if not audit_data:
            return jsonify({
                'error': 'No audit data provided'
            }), 400
        
        # Process payment
        result = payment_processor.process_audit_passed_payment(audit_data)
        
        if result['status'] == 'completed':
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error("Webhook processing failed", extra={'error': str(e)})
        return jsonify({
            'error': 'Webhook processing failed',
            'message': str(e)
        }), 500

@app.route('/payments/<payment_id>/status')
def get_payment_status(payment_id: str):
    """Get payment status by ID"""
    try:
        status = payment_processor.get_payment_status(payment_id)
        if status:
            return jsonify(status)
        else:
            return jsonify({
                'error': 'Payment not found'
            }), 404
    except Exception as e:
        return jsonify({
            'error': 'Failed to get payment status',
            'message': str(e)
        }), 500

@app.route('/test', methods=['POST'])
def test_payment_processing():
    """Test endpoint for payment processing"""
    try:
        test_data = request.get_json() or {
            'supplier_id': 'test_supplier_001',
            'payment_amount': 1000.50,
            'currency': 'EUR',
            'audit_id': 'test_audit_001',
            'company_id': 'test_company_001',
            'report_id': 'test_report_001'
        }
        
        result = payment_processor.process_audit_passed_payment(test_data)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({
            'error': 'Test payment processing failed',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 7000))
    host = os.environ.get('HOST', '0.0.0.0')
    debug = os.environ.get('DEBUG', 'false').lower() == 'true'
    
    logger.info(f"Starting Payment Automator service on {host}:{port}")
    app.run(host=host, port=port, debug=debug)




