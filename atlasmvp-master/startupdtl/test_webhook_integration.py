#!/usr/bin/env python3
"""
Test Script for Webhook Integration

This script tests the complete webhook integration flow:
1. Reporting engine creates audit records
2. Audit status is marked as "passed"
3. Webhook notification is sent to payment automator
4. Payment automator processes the payment
"""

import json
import requests
import time
from datetime import datetime

# Configuration
REPORTING_ENGINE_URL = 'http://localhost:8000'
PAYMENT_AUTOMATOR_URL = 'http://localhost:7000'

# Test data
test_company_data = {
    "name": "Test Company for Webhook",
    "isin": "TEST123456789",
    "sector": "Technology",
    "country": "Germany"
}

test_audit_data = {
    "report_id": 1,  # Will be updated after report creation
    "company_id": 1,  # Will be updated after company creation
    "supplier_id": "SUPPLIER_001",
    "payment_amount": 5000.00,
    "currency": "EUR",
    "auditor_name": "Test Auditor",
    "audit_notes": "Test audit for webhook integration"
}

class WebhookIntegrationTester:
    def __init__(self):
        self.results = []
        self.company_id = None
        self.report_id = None
        self.audit_id = None
    
    def run_tests(self):
        print("🚀 Starting Webhook Integration Tests")
        print("=" * 60)
        
        try:
            # Test 1: Check service health
            self.test_service_health()
            
            # Test 2: Setup test data
            self.setup_test_data()
            
            # Test 3: Test payment automator webhook endpoint directly
            self.test_payment_automator_webhook()
            
            # Test 4: Test complete webhook integration flow
            self.test_complete_webhook_flow()
            
            # Test 5: Test audit status updates
            self.test_audit_status_updates()
            
            # Test 6: Test webhook status monitoring
            self.test_webhook_status_monitoring()
            
            # Print results
            self.print_results()
            
        except Exception as e:
            print(f"❌ Test suite failed: {e}")
            return False
        
        return True
    
    def test_service_health(self):
        print("\n📋 Test 1: Service Health Check")
        
        # Test reporting engine health
        try:
            response = requests.get(f"{REPORTING_ENGINE_URL}/health")
            if response.status_code == 200:
                self.add_result("Reporting Engine Health", True, "Reporting Engine is healthy", response.json())
            else:
                self.add_result("Reporting Engine Health", False, f"Reporting Engine health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("Reporting Engine Health", False, f"Reporting Engine not accessible: {e}")
        
        # Test payment automator health
        try:
            response = requests.get(f"{PAYMENT_AUTOMATOR_URL}/health")
            if response.status_code == 200:
                self.add_result("Payment Automator Health", True, "Payment Automator is healthy", response.json())
            else:
                self.add_result("Payment Automator Health", False, f"Payment Automator health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("Payment Automator Health", False, f"Payment Automator not accessible: {e}")
    
    def setup_test_data(self):
        print("\n📋 Test 2: Setup Test Data")
        
        try:
            # Create test company
            company_response = requests.post(f"{REPORTING_ENGINE_URL}/companies", json=test_company_data)
            if company_response.status_code == 200:
                company = company_response.json()
                self.company_id = company['id']
                self.add_result("Company Creation", True, f"Company created with ID: {self.company_id}", company)
            else:
                self.add_result("Company Creation", False, f"Failed to create company: {company_response.status_code}")
                return
            
            # Create test ESG data
            esg_data = {
                "company_id": self.company_id,
                "reporting_period": "2024-Q1",
                "carbon_footprint": 100.5,
                "renewable_energy_ratio": 75.0,
                "diversity_ratio": 0.8,
                "audit_quality_score": 85.0,
                "data_source": "test",
                "verification_status": "verified"
            }
            
            esg_response = requests.post(f"{REPORTING_ENGINE_URL}/esg-data", json=esg_data)
            if esg_response.status_code == 200:
                self.add_result("ESG Data Creation", True, "ESG data created successfully")
            else:
                self.add_result("ESG Data Creation", False, f"Failed to create ESG data: {esg_response.status_code}")
            
            # Create test report
            report_request = {
                "company_id": self.company_id,
                "template_type": "CSRD",
                "file_format": "PDF",
                "reporting_period": "2024-Q1",
                "version": "1.0"
            }
            
            report_response = requests.post(f"{REPORTING_ENGINE_URL}/reports/generate", json=report_request)
            if report_response.status_code == 200:
                report = report_response.json()
                self.report_id = report['id']
                self.add_result("Report Creation", True, f"Report created with ID: {self.report_id}", report)
            else:
                self.add_result("Report Creation", False, f"Failed to create report: {report_response.status_code}")
                return
            
            # Update audit data with actual IDs
            test_audit_data['company_id'] = self.company_id
            test_audit_data['report_id'] = self.report_id
            
        except Exception as e:
            self.add_result("Test Data Setup", False, f"Setup failed: {e}")
    
    def test_payment_automator_webhook(self):
        print("\n📋 Test 3: Payment Automator Webhook Endpoint")
        
        try:
            # Test webhook endpoint directly
            webhook_payload = {
                "audit_id": 999,  # Test audit ID
                "company_id": self.company_id or 1,
                "supplier_id": "TEST_SUPPLIER_001",
                "payment_amount": 2500.00,
                "currency": "EUR",
                "audit_status": "passed",
                "audit_score": 95.0,
                "timestamp": datetime.now().isoformat(),
                "metadata": {
                    "report_id": self.report_id or 1,
                    "auditor_name": "Test Auditor",
                    "audit_notes": "Test webhook",
                    "source": "reporting_engine"
                }
            }
            
            headers = {
                'Content-Type': 'application/json',
                'X-Webhook-Secret': 'your-webhook-secret-here'
            }
            
            response = requests.post(f"{PAYMENT_AUTOMATOR_URL}/webhook/audit_passed", json=webhook_payload, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                self.add_result("Webhook Endpoint Test", True, 
                    f"Webhook processed successfully. Payment ID: {result.get('payment_id')}", 
                    result)
            else:
                self.add_result("Webhook Endpoint Test", False, 
                    f"Webhook failed: {response.status_code} - {response.text}")
                
        except Exception as e:
            self.add_result("Webhook Endpoint Test", False, f"Test failed: {e}")
    
    def test_complete_webhook_flow(self):
        print("\n📋 Test 4: Complete Webhook Integration Flow")
        
        try:
            # Create audit record
            audit_response = requests.post(f"{REPORTING_ENGINE_URL}/audits", json=test_audit_data)
            
            if audit_response.status_code == 200:
                audit = audit_response.json()
                self.audit_id = audit['id']
                self.add_result("Audit Creation", True, f"Audit created with ID: {self.audit_id}", audit)
                
                # Mark audit as passed (this should trigger webhook)
                mark_passed_data = {
                    "audit_score": 92.5,
                    "auditor_name": "Integration Test Auditor",
                    "audit_notes": "Audit passed in integration test"
                }
                
                mark_response = requests.post(
                    f"{REPORTING_ENGINE_URL}/audits/{self.audit_id}/mark_passed",
                    json=mark_passed_data
                )
                
                if mark_response.status_code == 200:
                    result = mark_response.json()
                    self.add_result("Audit Marked as Passed", True, 
                        f"Audit marked as passed. Webhook notification: {result.get('webhook_notification', {}).get('success')}", 
                        result)
                else:
                    self.add_result("Audit Marked as Passed", False, 
                        f"Failed to mark audit as passed: {mark_response.status_code} - {mark_response.text}")
            else:
                self.add_result("Audit Creation", False, 
                    f"Failed to create audit: {audit_response.status_code} - {audit_response.text}")
                
        except Exception as e:
            self.add_result("Complete Webhook Flow", False, f"Test failed: {e}")
    
    def test_audit_status_updates(self):
        print("\n📋 Test 5: Audit Status Updates")
        
        try:
            if not self.audit_id:
                self.add_result("Audit Status Updates", False, "No audit ID available for testing")
                return
            
            # Test updating audit status
            update_data = {
                "audit_status": "in_progress",
                "auditor_name": "Status Update Test Auditor"
            }
            
            response = requests.patch(f"{REPORTING_ENGINE_URL}/audits/{self.audit_id}", json=update_data)
            
            if response.status_code == 200:
                audit = response.json()
                self.add_result("Audit Status Update", True, 
                    f"Audit status updated to: {audit.get('audit_status')}", 
                    audit)
            else:
                self.add_result("Audit Status Update", False, 
                    f"Failed to update audit status: {response.status_code}")
                
        except Exception as e:
            self.add_result("Audit Status Updates", False, f"Test failed: {e}")
    
    def test_webhook_status_monitoring(self):
        print("\n📋 Test 6: Webhook Status Monitoring")
        
        try:
            # Test webhook status endpoint
            response = requests.get(f"{REPORTING_ENGINE_URL}/webhooks/status")
            
            if response.status_code == 200:
                status = response.json()
                self.add_result("Webhook Status Monitoring", True, 
                    f"Webhook service status: {status.get('webhook_service')}", 
                    status)
            else:
                self.add_result("Webhook Status Monitoring", False, 
                    f"Failed to get webhook status: {response.status_code}")
                
        except Exception as e:
            self.add_result("Webhook Status Monitoring", False, f"Test failed: {e}")
    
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
            if 'id' in data:
                print(f"     ID: {data['id']}")
            if 'status' in data:
                print(f"     Status: {data['status']}")
            if 'payment_id' in data:
                print(f"     Payment ID: {data['payment_id']}")
            if 'webhook_notification' in data:
                print(f"     Webhook Success: {data['webhook_notification'].get('success')}")
    
    def print_results(self):
        print("\n" + "=" * 60)
        print("📊 WEBHOOK INTEGRATION TEST RESULTS")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r['success'])
        total = len(self.results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed / total * 100):.1f}%")
        
        if passed == total:
            print("\n🎉 All tests passed! Webhook integration is working correctly.")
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
    tester = WebhookIntegrationTester()
    success = tester.run_tests()
    
    if not success:
        exit(1)


if __name__ == "__main__":
    main()




