#!/usr/bin/env python3
"""
Test Script for Hash Anchor Integration

This script tests the complete integration flow:
1. Data validation with ESG Data Validator
2. Automatic hash-anchor integration when status is verified
3. Transaction ID storage in PostgreSQL
"""

import json
import requests
import time
from datetime import datetime

# Configuration
DATA_VALIDATOR_URL = 'http://localhost:5000'
HASH_ANCHOR_URL = 'http://localhost:8080'

# Test data samples
test_verified_record = {
    "record_id": "ESG-2024-001",
    "company_name": "Green Energy Corp",
    "carbon_emissions": 150.5,
    "renewable_energy_percentage": 85.2,
    "employee_satisfaction_score": 4.2,
    "diversity_index": 0.78,
    "governance_score": 92,
    "source": "verified_auditor",
    "reporting_date": "2024-01-15",
    "industry": "renewable_energy"
}

test_poor_record = {
    "record_id": "ESG-2024-002",
    "company_name": "Poor Corp",
    "carbon_emissions": 5000.0,  # Very high emissions
    "renewable_energy_percentage": 10.0,  # Very low renewable energy
    "employee_satisfaction_score": 1.5,  # Low satisfaction
    "diversity_index": 0.2,  # Low diversity
    "governance_score": 30,  # Low governance score
    "source": "self_reported",  # Low reputation source
    "reporting_date": "2024-01-15",
    "industry": "oil_gas"
}

class HashAnchorIntegrationTester:
    def __init__(self):
        self.results = []
    
    def run_tests(self):
        print("🚀 Starting Hash Anchor Integration Tests")
        print("=" * 60)
        
        try:
            # Test 1: Check service health
            self.test_service_health()
            
            # Test 2: Test verified record with auto-anchor
            self.test_verified_record_auto_anchor()
            
            # Test 3: Test poor record (should not be anchored)
            self.test_poor_record_no_anchor()
            
            # Test 4: Test manual anchoring
            self.test_manual_anchoring()
            
            # Test 5: Test anchor status retrieval
            self.test_anchor_status_retrieval()
            
            # Test 6: Test integration health
            self.test_integration_health()
            
            # Print results
            self.print_results()
            
        except Exception as e:
            print(f"❌ Test suite failed: {e}")
            return False
        
        return True
    
    def test_service_health(self):
        print("\n📋 Test 1: Service Health Check")
        
        # Test data-validator health
        try:
            response = requests.get(f"{DATA_VALIDATOR_URL}/health")
            if response.status_code == 200:
                self.add_result("Data Validator Health", True, "Data Validator is healthy", response.json())
            else:
                self.add_result("Data Validator Health", False, f"Data Validator health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("Data Validator Health", False, f"Data Validator not accessible: {e}")
        
        # Test hash-anchor health
        try:
            response = requests.get(f"{HASH_ANCHOR_URL}/health")
            if response.status_code == 200:
                self.add_result("Hash Anchor Health", True, "Hash Anchor is healthy", response.json())
            else:
                self.add_result("Hash Anchor Health", False, f"Hash Anchor health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("Hash Anchor Health", False, f"Hash Anchor not accessible: {e}")
    
    def test_verified_record_auto_anchor(self):
        print("\n📋 Test 2: Verified Record Auto-Anchor")
        
        try:
            payload = {
                "record": test_verified_record,
                "auto_anchor": True
            }
            
            response = requests.post(f"{DATA_VALIDATOR_URL}/validate", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if validation was successful
                if data.get('score', 0) >= 75:  # Good or excellent
                    self.add_result("Verified Record Validation", True, 
                        f"Record validated with score {data.get('score')}", data)
                    
                    # Check if auto-anchoring was attempted
                    if 'anchor_result' in data:
                        anchor_result = data['anchor_result']
                        if anchor_result.get('success'):
                            self.add_result("Auto-Anchor Success", True, 
                                f"Record automatically anchored with tx_id: {anchor_result.get('anchor_response', {}).get('hedera_tx_id')}", 
                                anchor_result)
                        else:
                            self.add_result("Auto-Anchor Success", False, 
                                f"Auto-anchoring failed: {anchor_result.get('error')}", anchor_result)
                    else:
                        self.add_result("Auto-Anchor Success", False, "No anchor result in response")
                else:
                    self.add_result("Verified Record Validation", False, 
                        f"Record validation score too low: {data.get('score')}", data)
            else:
                self.add_result("Verified Record Auto-Anchor", False, 
                    f"Request failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.add_result("Verified Record Auto-Anchor", False, f"Test failed: {e}")
    
    def test_poor_record_no_anchor(self):
        print("\n📋 Test 3: Poor Record No-Anchor")
        
        try:
            payload = {
                "record": test_poor_record,
                "auto_anchor": True
            }
            
            response = requests.post(f"{DATA_VALIDATOR_URL}/validate", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if validation score is low
                if data.get('score', 0) < 75:  # Poor or fair
                    self.add_result("Poor Record Validation", True, 
                        f"Record correctly scored as poor: {data.get('score')}", data)
                    
                    # Check that no anchoring was attempted
                    if 'anchor_result' not in data:
                        self.add_result("No Auto-Anchor for Poor Record", True, 
                            "Correctly did not attempt to anchor poor record")
                    else:
                        self.add_result("No Auto-Anchor for Poor Record", False, 
                            "Incorrectly attempted to anchor poor record", data.get('anchor_result'))
                else:
                    self.add_result("Poor Record Validation", False, 
                        f"Record validation score too high: {data.get('score')}", data)
            else:
                self.add_result("Poor Record No-Anchor", False, 
                    f"Request failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.add_result("Poor Record No-Anchor", False, f"Test failed: {e}")
    
    def test_manual_anchoring(self):
        print("\n📋 Test 4: Manual Anchoring")
        
        try:
            # First validate a record
            validation_payload = {
                "record": test_verified_record,
                "auto_anchor": False  # Disable auto-anchor
            }
            
            validation_response = requests.post(f"{DATA_VALIDATOR_URL}/validate", json=validation_payload)
            
            if validation_response.status_code == 200:
                validation_data = validation_response.json()
                
                # Now manually anchor it
                anchor_payload = {
                    "validation_result": {
                        "record_id": validation_data.get('record_id'),
                        "score": validation_data.get('score'),
                        "status": validation_data.get('status'),
                        "details": validation_data.get('details')
                    },
                    "original_data": test_verified_record
                }
                
                anchor_response = requests.post(f"{DATA_VALIDATOR_URL}/anchor", json=anchor_payload)
                
                if anchor_response.status_code == 200:
                    anchor_data = anchor_response.json()
                    if anchor_data.get('success'):
                        self.add_result("Manual Anchoring", True, 
                            f"Record manually anchored successfully", anchor_data)
                    else:
                        self.add_result("Manual Anchoring", False, 
                            f"Manual anchoring failed: {anchor_data.get('error')}", anchor_data)
                else:
                    self.add_result("Manual Anchoring", False, 
                        f"Manual anchor request failed: {anchor_response.status_code}")
            else:
                self.add_result("Manual Anchoring", False, 
                    f"Validation request failed: {validation_response.status_code}")
                
        except Exception as e:
            self.add_result("Manual Anchoring", False, f"Test failed: {e}")
    
    def test_anchor_status_retrieval(self):
        print("\n📋 Test 5: Anchor Status Retrieval")
        
        try:
            record_id = test_verified_record.get('record_id')
            response = requests.get(f"{DATA_VALIDATOR_URL}/anchor/status/{record_id}")
            
            if response.status_code == 200:
                data = response.json()
                self.add_result("Anchor Status Retrieval", True, 
                    "Anchor status retrieved successfully", data)
            elif response.status_code == 404:
                self.add_result("Anchor Status Retrieval", True, 
                    "No anchor record found (expected for some test cases)")
            else:
                self.add_result("Anchor Status Retrieval", False, 
                    f"Request failed with status {response.status_code}")
                
        except Exception as e:
            self.add_result("Anchor Status Retrieval", False, f"Test failed: {e}")
    
    def test_integration_health(self):
        print("\n📋 Test 6: Integration Health Check")
        
        try:
            response = requests.get(f"{DATA_VALIDATOR_URL}/integration/health")
            
            if response.status_code == 200:
                data = response.json()
                integration_health = data.get('integration_health', {})
                
                hash_anchor_connected = integration_health.get('hash_anchor', {}).get('connected', False)
                database_connected = integration_health.get('database', {}).get('connected', False)
                
                if hash_anchor_connected and database_connected:
                    self.add_result("Integration Health", True, 
                        "All integration services are healthy", integration_health)
                else:
                    self.add_result("Integration Health", False, 
                        f"Some services not connected - Hash Anchor: {hash_anchor_connected}, Database: {database_connected}", 
                        integration_health)
            else:
                self.add_result("Integration Health", False, 
                    f"Health check failed with status {response.status_code}")
                
        except Exception as e:
            self.add_result("Integration Health", False, f"Test failed: {e}")
    
    def add_result(self, test_name, success, message, data=None):
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'data': data,
            'timestamp': datetime.now().isoformat()
        }
        
        self.results.append(result)
        
        status = "✅" if success else "❌"
        print(f"  {status} {message}")
        
        if data and isinstance(data, dict):
            # Print relevant data fields
            if 'score' in data:
                print(f"     Score: {data['score']}")
            if 'status' in data:
                print(f"     Status: {data['status']}")
            if 'hedera_tx_id' in data:
                print(f"     Hedera TX ID: {data['hedera_tx_id']}")
    
    def print_results(self):
        print("\n" + "=" * 60)
        print("📊 HASH ANCHOR INTEGRATION TEST RESULTS")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r['success'])
        total = len(self.results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed / total * 100):.1f}%")
        
        if passed == total:
            print("\n🎉 All tests passed! Hash anchor integration is working correctly.")
        else:
            print("\n⚠️  Some tests failed. Please check the service configurations.")
            
            print("\nFailed Tests:")
            for result in self.results:
                if not result['success']:
                    print(f"  ❌ {result['test']}: {result['message']}")
        
        print("\n📝 Test Summary:")
        for result in self.results:
            status = "✅" if result['success'] else "❌"
            print(f"  {status} {result['test']}")


def main():
    tester = HashAnchorIntegrationTester()
    success = tester.run_tests()
    
    if not success:
        exit(1)


if __name__ == "__main__":
    main()




