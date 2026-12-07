#!/usr/bin/env python3
"""
Test Script for Unified API Gateway

This script tests the unified API gateway with JWT authentication
and all service integrations under standardized routes.
"""

import json
import requests
import time
from datetime import datetime

# Configuration
API_GATEWAY_URL = 'http://localhost:4000'
TEST_USER_CREDENTIALS = {
    'admin': {'email': 'admin@test.com', 'password': 'admin123'},
    'auditor': {'email': 'auditor@test.com', 'password': 'auditor123'},
    'supplier': {'email': 'supplier@test.com', 'password': 'supplier123'}
}

class UnifiedAPIGatewayTester:
    def __init__(self):
        self.results = []
        self.tokens = {}
        self.test_data = {}
    
    def run_tests(self):
        print("🚀 Starting Unified API Gateway Tests")
        print("=" * 60)
        
        try:
            # Test 1: Check API Gateway health
            self.test_api_gateway_health()
            
            # Test 2: Test authentication
            self.test_authentication()
            
            # Test 3: Test data routes
            self.test_data_routes()
            
            # Test 4: Test audit routes
            self.test_audit_routes()
            
            # Test 5: Test reports routes
            self.test_reports_routes()
            
            # Test 6: Test payments routes
            self.test_payments_routes()
            
            # Test 7: Test role-based access control
            self.test_role_based_access()
            
            # Print results
            self.print_results()
            
        except Exception as e:
            print(f"❌ Test suite failed: {e}")
            return False
        
        return True
    
    def test_api_gateway_health(self):
        print("\n📋 Test 1: API Gateway Health Check")
        
        try:
            response = requests.get(f"{API_GATEWAY_URL}/health")
            if response.status_code == 200:
                self.add_result("API Gateway Health", True, "API Gateway is healthy", response.json())
            else:
                self.add_result("API Gateway Health", False, f"API Gateway health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("API Gateway Health", False, f"API Gateway not accessible: {e}")
    
    def test_authentication(self):
        print("\n📋 Test 2: Authentication Tests")
        
        # Test login for different roles
        for role, credentials in TEST_USER_CREDENTIALS.items():
            try:
                response = requests.post(f"{API_GATEWAY_URL}/auth/login", json=credentials)
                if response.status_code == 200:
                    data = response.json()
                    self.tokens[role] = data.get('token')
                    self.add_result(f"Authentication ({role})", True, f"Login successful for {role}", {
                        'role': role,
                        'token_present': bool(self.tokens[role])
                    })
                else:
                    self.add_result(f"Authentication ({role})", False, f"Login failed for {role}: {response.status_code}")
            except Exception as e:
                self.add_result(f"Authentication ({role})", False, f"Login failed for {role}: {e}")
    
    def test_data_routes(self):
        print("\n📋 Test 3: Data Routes Tests")
        
        if not self.tokens.get('admin'):
            self.add_result("Data Routes", False, "No admin token available for testing")
            return
        
        headers = {'Authorization': f'Bearer {self.tokens["admin"]}'}
        
        # Test data mapping
        try:
            test_data = {
                "data": {"company_name": "Test Company", "emissions": 100.5},
                "mapping_rules": {"company_name": "name", "emissions": "carbon_footprint"},
                "format": "json"
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/data/map", json=test_data, headers=headers)
            if response.status_code == 200:
                self.add_result("Data Mapping", True, "Data mapping successful", response.json())
            else:
                self.add_result("Data Mapping", False, f"Data mapping failed: {response.status_code}")
        except Exception as e:
            self.add_result("Data Mapping", False, f"Data mapping test failed: {e}")
        
        # Test data validation
        try:
            test_record = {
                "record_id": "TEST-001",
                "company_name": "Test Company",
                "carbon_emissions": 100.5
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/data/validate-record", json={"record": test_record}, headers=headers)
            if response.status_code == 200:
                self.add_result("Data Validation", True, "Data validation successful", response.json())
            else:
                self.add_result("Data Validation", False, f"Data validation failed: {response.status_code}")
        except Exception as e:
            self.add_result("Data Validation", False, f"Data validation test failed: {e}")
        
        # Test ERP connector integration
        try:
            response = requests.get(f"{API_GATEWAY_URL}/data/integration/health", headers=headers)
            if response.status_code == 200:
                self.add_result("ERP Integration Health", True, "ERP integration health check successful", response.json())
            else:
                self.add_result("ERP Integration Health", False, f"ERP integration health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("ERP Integration Health", False, f"ERP integration health check failed: {e}")
    
    def test_audit_routes(self):
        print("\n📋 Test 4: Audit Routes Tests")
        
        if not self.tokens.get('admin'):
            self.add_result("Audit Routes", False, "No admin token available for testing")
            return
        
        headers = {'Authorization': f'Bearer {self.tokens["admin"]}'}
        
        # Test audit creation
        try:
            audit_data = {
                "report_id": 1,
                "company_id": 1,
                "supplier_id": "SUPPLIER_001",
                "payment_amount": 5000.00,
                "currency": "EUR",
                "auditor_name": "Test Auditor"
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/audit", json=audit_data, headers=headers)
            if response.status_code == 200:
                audit = response.json()
                self.test_data['audit_id'] = audit.get('id')
                self.add_result("Audit Creation", True, f"Audit created with ID: {audit.get('id')}", audit)
            else:
                self.add_result("Audit Creation", False, f"Audit creation failed: {response.status_code}")
        except Exception as e:
            self.add_result("Audit Creation", False, f"Audit creation test failed: {e}")
        
        # Test audit listing
        try:
            response = requests.get(f"{API_GATEWAY_URL}/audit", headers=headers)
            if response.status_code == 200:
                self.add_result("Audit Listing", True, "Audit listing successful", response.json())
            else:
                self.add_result("Audit Listing", False, f"Audit listing failed: {response.status_code}")
        except Exception as e:
            self.add_result("Audit Listing", False, f"Audit listing test failed: {e}")
        
        # Test audit status update
        if self.test_data.get('audit_id'):
            try:
                update_data = {
                    "audit_status": "in_progress",
                    "auditor_name": "Updated Auditor"
                }
                
                response = requests.patch(f"{API_GATEWAY_URL}/audit/{self.test_data['audit_id']}", json=update_data, headers=headers)
                if response.status_code == 200:
                    self.add_result("Audit Update", True, "Audit update successful", response.json())
                else:
                    self.add_result("Audit Update", False, f"Audit update failed: {response.status_code}")
            except Exception as e:
                self.add_result("Audit Update", False, f"Audit update test failed: {e}")
    
    def test_reports_routes(self):
        print("\n📋 Test 5: Reports Routes Tests")
        
        if not self.tokens.get('admin'):
            self.add_result("Reports Routes", False, "No admin token available for testing")
            return
        
        headers = {'Authorization': f'Bearer {self.tokens["admin"]}'}
        
        # Test report generation
        try:
            report_request = {
                "company_id": 1,
                "template_type": "CSRD",
                "file_format": "PDF",
                "reporting_period": "2024-Q1",
                "version": "1.0"
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/reports/generate", json=report_request, headers=headers)
            if response.status_code == 200:
                report = response.json()
                self.test_data['report_id'] = report.get('id')
                self.add_result("Report Generation", True, f"Report generated with ID: {report.get('id')}", report)
            else:
                self.add_result("Report Generation", False, f"Report generation failed: {response.status_code}")
        except Exception as e:
            self.add_result("Report Generation", False, f"Report generation test failed: {e}")
        
        # Test report listing
        try:
            response = requests.get(f"{API_GATEWAY_URL}/reports", headers=headers)
            if response.status_code == 200:
                self.add_result("Report Listing", True, "Report listing successful", response.json())
            else:
                self.add_result("Report Listing", False, f"Report listing failed: {response.status_code}")
        except Exception as e:
            self.add_result("Report Listing", False, f"Report listing test failed: {e}")
        
        # Test data anchoring
        try:
            anchor_data = {
                "record_id": "TEST-RECORD-001",
                "company_id": "1",
                "data": {"company_name": "Test Company", "emissions": 100.5}
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/reports/anchor", json=anchor_data, headers=headers)
            if response.status_code == 200:
                self.add_result("Data Anchoring", True, "Data anchoring successful", response.json())
            else:
                self.add_result("Data Anchoring", False, f"Data anchoring failed: {response.status_code}")
        except Exception as e:
            self.add_result("Data Anchoring", False, f"Data anchoring test failed: {e}")
    
    def test_payments_routes(self):
        print("\n📋 Test 6: Payments Routes Tests")
        
        if not self.tokens.get('admin'):
            self.add_result("Payments Routes", False, "No admin token available for testing")
            return
        
        headers = {'Authorization': f'Bearer {self.tokens["admin"]}'}
        
        # Test payment processing
        try:
            payment_data = {
                "audit_id": self.test_data.get('audit_id', 1),
                "company_id": 1,
                "supplier_id": "SUPPLIER_001",
                "payment_amount": 5000.00,
                "currency": "EUR",
                "audit_status": "passed"
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/payments/process", json=payment_data, headers=headers)
            if response.status_code == 200:
                self.add_result("Payment Processing", True, "Payment processing successful", response.json())
            else:
                self.add_result("Payment Processing", False, f"Payment processing failed: {response.status_code}")
        except Exception as e:
            self.add_result("Payment Processing", False, f"Payment processing test failed: {e}")
        
        # Test payment automator health
        try:
            response = requests.get(f"{API_GATEWAY_URL}/payments/health", headers=headers)
            if response.status_code == 200:
                self.add_result("Payment Automator Health", True, "Payment automator health check successful", response.json())
            else:
                self.add_result("Payment Automator Health", False, f"Payment automator health check failed: {response.status_code}")
        except Exception as e:
            self.add_result("Payment Automator Health", False, f"Payment automator health check failed: {e}")
    
    def test_role_based_access(self):
        print("\n📋 Test 7: Role-Based Access Control Tests")
        
        # Test supplier access to data routes
        if self.tokens.get('supplier'):
            headers = {'Authorization': f'Bearer {self.tokens["supplier"]}'}
            
            try:
                response = requests.get(f"{API_GATEWAY_URL}/data/connectors", headers=headers)
                if response.status_code == 200:
                    self.add_result("Supplier Data Access", True, "Supplier can access data routes", response.json())
                else:
                    self.add_result("Supplier Data Access", False, f"Supplier data access failed: {response.status_code}")
            except Exception as e:
                self.add_result("Supplier Data Access", False, f"Supplier data access test failed: {e}")
        
        # Test supplier access to admin-only routes
        if self.tokens.get('supplier'):
            headers = {'Authorization': f'Bearer {self.tokens["supplier"]}'}
            
            try:
                response = requests.get(f"{API_GATEWAY_URL}/audit", headers=headers)
                if response.status_code == 403:
                    self.add_result("Supplier Admin Route Access", True, "Supplier correctly denied access to admin routes")
                else:
                    self.add_result("Supplier Admin Route Access", False, f"Supplier should not have access to admin routes: {response.status_code}")
            except Exception as e:
                self.add_result("Supplier Admin Route Access", False, f"Supplier admin route access test failed: {e}")
    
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
            if 'role' in data:
                print(f"     Role: {data['role']}")
            if 'token_present' in data:
                print(f"     Token Present: {data['token_present']}")
    
    def print_results(self):
        print("\n" + "=" * 60)
        print("📊 UNIFIED API GATEWAY TEST RESULTS")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r['success'])
        total = len(self.results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed / total * 100):.1f}%")
        
        if passed == total:
            print("\n🎉 All tests passed! Unified API Gateway is working correctly.")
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
    tester = UnifiedAPIGatewayTester()
    success = tester.run_tests()
    
    if not success:
        exit(1)


if __name__ == "__main__":
    main()




