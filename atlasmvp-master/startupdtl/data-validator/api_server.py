#!/usr/bin/env python3
"""
REST API Server for ESG Data Validator Service

This module provides a REST API wrapper around the ESG Data Validator,
allowing it to be called via HTTP requests from other microservices.
"""

import json
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS
from data_validator import ESGDataValidator
from hash_anchor_integration import hash_anchor_integration
import os
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Initialize validator
try:
    validator = ESGDataValidator('esg_ruleset.yaml')
    logger.info("ESG Data Validator initialized successfully")
except Exception as e:
    logger.error(f"Failed to initialize ESG Data Validator: {e}")
    validator = None

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'esg-data-validator',
        'version': '1.0.0',
        'timestamp': datetime.now().isoformat(),
        'validator_initialized': validator is not None
    })

@app.route('/validate', methods=['POST'])
def validate_single_record():
    """
    Validate a single ESG record
    
    Expected JSON payload:
    {
        "record": {
            "record_id": "ESG-2024-001",
            "company_name": "Green Energy Corp",
            ...
        },
        "auto_anchor": true  // Optional: automatically anchor if verified
    }
    """
    try:
        if not validator:
            return jsonify({
                'error': 'Validator not initialized',
                'message': 'ESG Data Validator failed to initialize'
            }), 500

        data = request.get_json()
        if not data:
            return jsonify({
                'error': 'No JSON data provided',
                'message': 'Please provide JSON data in the request body'
            }), 400

        record = data.get('record')
        if not record:
            return jsonify({
                'error': 'No record provided',
                'message': 'Please provide a "record" field in the JSON data'
            }), 400

        auto_anchor = data.get('auto_anchor', False)

        # Validate the record
        result = validator.validate_record(record)
        
        # Format response
        response = {
            'record_id': result.record_id,
            'score': result.score,
            'status': result.status,
            'details': result.details,
            'timestamp': datetime.now().isoformat()
        }

        # Auto-anchor if verified and requested
        if auto_anchor and result.status in ['excellent', 'good']:
            logger.info(f"Auto-anchoring verified record: {result.record_id}")
            anchor_result = hash_anchor_integration.process_verified_record(
                {
                    'record_id': result.record_id,
                    'score': result.score,
                    'status': result.status,
                    'details': result.details
                },
                record
            )
            response['anchor_result'] = anchor_result

        return jsonify(response)

    except Exception as e:
        logger.error(f"Error validating record: {e}")
        return jsonify({
            'error': 'Validation failed',
            'message': str(e)
        }), 500

@app.route('/validate/batch', methods=['POST'])
def validate_batch_records():
    """
    Validate multiple ESG records in batch
    
    Expected JSON payload:
    {
        "records": [
            {
                "record_id": "ESG-2024-001",
                "company_name": "Green Energy Corp",
                ...
            },
            ...
        ]
    }
    """
    try:
        if not validator:
            return jsonify({
                'error': 'Validator not initialized',
                'message': 'ESG Data Validator failed to initialize'
            }), 500

        data = request.get_json()
        if not data:
            return jsonify({
                'error': 'No JSON data provided',
                'message': 'Please provide JSON data in the request body'
            }), 400

        records = data.get('records')
        if not records:
            return jsonify({
                'error': 'No records provided',
                'message': 'Please provide a "records" array in the JSON data'
            }), 400

        if not isinstance(records, list):
            return jsonify({
                'error': 'Invalid records format',
                'message': 'Records must be an array'
            }), 400

        # Validate all records
        results = validator.validate_batch(records)
        
        # Format response
        response = {
            'total_records': len(records),
            'processed_records': len(results),
            'results': [
                {
                    'record_id': result.record_id,
                    'score': result.score,
                    'status': result.status,
                    'details': result.details
                }
                for result in results
            ],
            'timestamp': datetime.now().isoformat()
        }

        return jsonify(response)

    except Exception as e:
        logger.error(f"Error validating batch records: {e}")
        return jsonify({
            'error': 'Batch validation failed',
            'message': str(e)
        }), 500

@app.route('/ruleset', methods=['GET'])
def get_ruleset():
    """Get the current validation ruleset configuration"""
    try:
        if not validator:
            return jsonify({
                'error': 'Validator not initialized',
                'message': 'ESG Data Validator failed to initialize'
            }), 500

        return jsonify({
            'ruleset': validator.ruleset,
            'weights': validator.weights,
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Error retrieving ruleset: {e}")
        return jsonify({
            'error': 'Failed to retrieve ruleset',
            'message': str(e)
        }), 500

@app.route('/stats', methods=['GET'])
def get_stats():
    """Get validation statistics (placeholder for future implementation)"""
    return jsonify({
        'message': 'Statistics endpoint not yet implemented',
        'timestamp': datetime.now().isoformat()
    })

@app.route('/anchor', methods=['POST'])
def anchor_verified_record():
    """
    Manually anchor a verified ESG record to hash-anchor service
    
    Expected JSON payload:
    {
        "validation_result": {
            "record_id": "ESG-2024-001",
            "score": 87,
            "status": "good",
            "details": {...}
        },
        "original_data": {
            "record_id": "ESG-2024-001",
            "company_name": "Green Energy Corp",
            ...
        }
    }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({
                'error': 'No JSON data provided',
                'message': 'Please provide JSON data in the request body'
            }), 400

        validation_result = data.get('validation_result')
        original_data = data.get('original_data')
        
        if not validation_result or not original_data:
            return jsonify({
                'error': 'Missing required fields',
                'message': 'Please provide both validation_result and original_data'
            }), 400

        # Process the verified record
        result = hash_anchor_integration.process_verified_record(validation_result, original_data)
        
        return jsonify(result)

    except Exception as e:
        logger.error(f"Error anchoring record: {e}")
        return jsonify({
            'error': 'Anchoring failed',
            'message': str(e)
        }), 500

@app.route('/anchor/status/<record_id>', methods=['GET'])
def get_anchor_status(record_id):
    """Get the anchor status for a validation record"""
    try:
        status = hash_anchor_integration.get_anchor_status(record_id)
        
        if status:
            return jsonify({
                'record_id': record_id,
                'anchor_status': status,
                'timestamp': datetime.now().isoformat()
            })
        else:
            return jsonify({
                'record_id': record_id,
                'message': 'No anchor record found',
                'timestamp': datetime.now().isoformat()
            }), 404

    except Exception as e:
        logger.error(f"Error getting anchor status: {e}")
        return jsonify({
            'error': 'Failed to get anchor status',
            'message': str(e)
        }), 500

@app.route('/integration/health', methods=['GET'])
def integration_health():
    """Check connectivity to hash-anchor service and database"""
    try:
        connectivity = hash_anchor_integration.test_connectivity()
        return jsonify({
            'integration_health': connectivity,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        logger.error(f"Error checking integration health: {e}")
        return jsonify({
            'error': 'Failed to check integration health',
            'message': str(e)
        }), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'error': 'Not Found',
        'message': 'The requested endpoint does not exist'
    }), 404

@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({
        'error': 'Method Not Allowed',
        'message': 'The HTTP method is not allowed for this endpoint'
    }), 405

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal server error: {error}")
    return jsonify({
        'error': 'Internal Server Error',
        'message': 'An unexpected error occurred'
    }), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    host = os.environ.get('HOST', '0.0.0.0')
    debug = os.environ.get('DEBUG', 'false').lower() == 'true'
    
    logger.info(f"Starting ESG Data Validator API server on {host}:{port}")
    app.run(host=host, port=port, debug=debug)
