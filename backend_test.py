#!/usr/bin/env python3
"""
QMS Backend API Testing Suite
Tests all endpoints including new HR and Operations modules
"""

import requests
import sys
import json
from datetime import datetime

class QMSAPITester:
    def __init__(self, base_url="https://audit-tracker-61.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ PASSED - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ FAILED - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ FAILED - Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e)
            })
            return False, {}

    def test_login(self):
        """Test login with admin credentials"""
        print("\n" + "="*60)
        print("🔐 TESTING AUTHENTICATION")
        print("="*60)
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@qms.com", "password": "admin123"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response.get('user', {}).get('id')
            print(f"   Token obtained: {self.token[:20]}...")
            print(f"   User ID: {self.user_id}")
            return True
        return False

    def test_dashboard_kpis(self):
        """Test dashboard KPIs endpoint"""
        print("\n" + "="*60)
        print("📊 TESTING DASHBOARD KPIs")
        print("="*60)
        
        success, response = self.run_test(
            "Dashboard KPIs",
            "GET",
            "dashboard/kpis",
            200
        )
        
        if success:
            print(f"   Total Documentos: {response.get('total_documentos', 0)}")
            print(f"   Total CAPAs: {response.get('total_capas', 0)}")
            print(f"   Total Riesgos: {response.get('total_riesgos', 0)}")
            print(f"   Total Auditorías: {response.get('total_auditorias', 0)}")
        
        return success

    def test_hr_requisitions(self):
        """Test HR Requisitions module"""
        print("\n" + "="*60)
        print("👥 TESTING HR - REQUISITIONS")
        print("="*60)
        
        # List requisitions
        success, _ = self.run_test(
            "List Requisitions",
            "GET",
            "requisitions",
            200
        )
        
        if not success:
            return False
        
        # Create requisition
        req_data = {
            "puesto": "Analista de Calidad Senior",
            "departamento": "Calidad",
            "cantidad": 1,
            "tipo_contrato": "permanente",
            "justificacion": "Expansión del equipo de calidad para nuevos proyectos",
            "perfil_requerido": "Ingeniería Industrial, 3+ años experiencia en QMS",
            "salario_estimado": 45000.0,
            "fecha_requerida": "2026-03-01"
        }
        
        success, response = self.run_test(
            "Create Requisition",
            "POST",
            "requisitions",
            200,
            data=req_data
        )
        
        if success:
            req_id = response.get('id')
            print(f"   Created requisition: {response.get('numero')}")
            
            # Test approval (if admin/rh role)
            success, _ = self.run_test(
                "Approve Requisition",
                "PUT",
                f"requisitions/{req_id}",
                200,
                data={"status": "aprobada"}
            )
        
        return success

    def test_hr_evaluations(self):
        """Test HR Evaluations 360° module"""
        print("\n" + "="*60)
        print("⭐ TESTING HR - EVALUATIONS 360°")
        print("="*60)
        
        # List evaluations
        success, _ = self.run_test(
            "List Evaluations",
            "GET",
            "evaluations",
            200
        )
        
        if not success:
            return False
        
        # Get users for evaluation
        success, users_response = self.run_test(
            "Get Users for Evaluation",
            "GET",
            "users",
            200
        )
        
        if success and users_response:
            # Create evaluation
            eval_data = {
                "empleado_id": self.user_id,  # Use current user
                "periodo": "2026-Q1",
                "tipo": "jefe_directo"
            }
            
            success, response = self.run_test(
                "Create Evaluation",
                "POST",
                "evaluations",
                200,
                data=eval_data
            )
            
            if success:
                eval_id = response.get('id')
                print(f"   Created evaluation: {response.get('numero')}")
                
                # Update evaluation criteria
                criterios = [
                    {"criterio": "Calidad del trabajo", "peso": 1.0, "calificacion": 4, "comentario": "Excelente"},
                    {"criterio": "Productividad", "peso": 1.0, "calificacion": 5, "comentario": "Muy bueno"},
                    {"criterio": "Trabajo en equipo", "peso": 1.0, "calificacion": 4, "comentario": "Colaborativo"}
                ]
                
                success, _ = self.run_test(
                    "Update Evaluation Criteria",
                    "PUT",
                    f"evaluations/{eval_id}",
                    200,
                    data={"criterios": criterios}
                )
        
        return success

    def test_operations_complaints(self):
        """Test Operations Complaints module"""
        print("\n" + "="*60)
        print("📢 TESTING OPERATIONS - COMPLAINTS")
        print("="*60)
        
        # List complaints
        success, _ = self.run_test(
            "List Complaints",
            "GET",
            "complaints",
            200
        )
        
        if not success:
            return False
        
        # Create complaint
        complaint_data = {
            "cliente": "Empresa ABC S.A. de C.V.",
            "contacto": "juan.perez@abc.com",
            "producto_servicio": "Sistema de Gestión de Calidad",
            "descripcion": "El sistema presenta lentitud en la generación de reportes durante horas pico",
            "prioridad": "alta",
            "fecha_incidente": "2026-01-15"
        }
        
        success, response = self.run_test(
            "Create Complaint",
            "POST",
            "complaints",
            200,
            data=complaint_data
        )
        
        if success:
            complaint_id = response.get('id')
            print(f"   Created complaint: {response.get('numero')}")
            
            # Update complaint status
            success, _ = self.run_test(
                "Update Complaint Status",
                "PUT",
                f"complaints/{complaint_id}",
                200,
                data={"status": "en_analisis", "accion_inmediata": "Revisión del servidor"}
            )
        
        return success

    def test_operations_suppliers(self):
        """Test Operations Suppliers module"""
        print("\n" + "="*60)
        print("🚛 TESTING OPERATIONS - SUPPLIERS")
        print("="*60)
        
        # List suppliers
        success, _ = self.run_test(
            "List Suppliers",
            "GET",
            "suppliers",
            200
        )
        
        if not success:
            return False
        
        # Create supplier
        supplier_data = {
            "nombre": "TechSolutions México S.A.",
            "rfc": "TSM123456789",
            "contacto": "María González",
            "email": "contacto@techsolutions.mx",
            "telefono": "+52 55 1234 5678",
            "categoria": "servicios",
            "productos_servicios": "Desarrollo de software, consultoría IT, soporte técnico"
        }
        
        success, response = self.run_test(
            "Create Supplier",
            "POST",
            "suppliers",
            200,
            data=supplier_data
        )
        
        if success:
            supplier_id = response.get('id')
            print(f"   Created supplier: {response.get('codigo')}")
            
            # Evaluate supplier
            eval_data = {
                "proveedor_id": supplier_id,
                "periodo": "2026-01",
                "criterios": [
                    {"criterio": "Calidad del producto/servicio", "peso": 2.0, "calificacion": 4, "evidencia": "Buena calidad"},
                    {"criterio": "Tiempo de entrega", "peso": 1.5, "calificacion": 5, "evidencia": "Siempre puntual"},
                    {"criterio": "Precio competitivo", "peso": 1.0, "calificacion": 3, "evidencia": "Precio promedio"},
                    {"criterio": "Servicio post-venta", "peso": 1.0, "calificacion": 4, "evidencia": "Buen soporte"},
                    {"criterio": "Documentación", "peso": 0.5, "calificacion": 5, "evidencia": "Completa"}
                ]
            }
            
            success, eval_response = self.run_test(
                "Evaluate Supplier",
                "POST",
                f"suppliers/{supplier_id}/evaluate",
                200,
                data=eval_data
            )
            
            if success:
                print(f"   Supplier rating: {eval_response.get('rating')}")
                print(f"   Score: {eval_response.get('puntuacion_total')}/5")
        
        return success

    def test_excel_exports(self):
        """Test Excel export functionality"""
        print("\n" + "="*60)
        print("📊 TESTING EXCEL EXPORTS")
        print("="*60)
        
        exports = [
            ("Documents Export", "export/documents"),
            ("CAPAs Export", "export/capas"),
            ("Risks Export", "export/risks"),
            ("Complaints Export", "export/complaints")
        ]
        
        all_success = True
        for name, endpoint in exports:
            # Note: We expect the export to work but we can't easily verify Excel content
            success, _ = self.run_test(
                name,
                "GET",
                endpoint,
                200
            )
            if not success:
                all_success = False
        
        return all_success

    def test_existing_modules(self):
        """Test existing QMS modules briefly"""
        print("\n" + "="*60)
        print("📋 TESTING EXISTING QMS MODULES")
        print("="*60)
        
        # Test documents
        success1, _ = self.run_test("List Documents", "GET", "documents", 200)
        
        # Test CAPAs
        success2, _ = self.run_test("List CAPAs", "GET", "capas", 200)
        
        # Test risks
        success3, _ = self.run_test("List Risks", "GET", "risks", 200)
        
        # Test audits
        success4, _ = self.run_test("List Audits", "GET", "audits", 200)
        
        return all([success1, success2, success3, success4])

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting QMS Backend API Testing Suite")
        print(f"Base URL: {self.base_url}")
        print("="*80)
        
        # Test login first
        if not self.test_login():
            print("\n❌ LOGIN FAILED - Cannot continue with other tests")
            return False
        
        # Test all modules
        test_results = []
        test_results.append(("Dashboard KPIs", self.test_dashboard_kpis()))
        test_results.append(("HR Requisitions", self.test_hr_requisitions()))
        test_results.append(("HR Evaluations", self.test_hr_evaluations()))
        test_results.append(("Operations Complaints", self.test_operations_complaints()))
        test_results.append(("Operations Suppliers", self.test_operations_suppliers()))
        test_results.append(("Excel Exports", self.test_excel_exports()))
        test_results.append(("Existing Modules", self.test_existing_modules()))
        
        # Print summary
        print("\n" + "="*80)
        print("📊 TEST SUMMARY")
        print("="*80)
        
        for test_name, result in test_results:
            status = "✅ PASSED" if result else "❌ FAILED"
            print(f"{test_name:<25} {status}")
        
        print(f"\nTotal Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS DETAILS:")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"{i}. {test['name']}")
                if 'error' in test:
                    print(f"   Error: {test['error']}")
                else:
                    print(f"   Expected: {test['expected']}, Got: {test['actual']}")
                    print(f"   Response: {test['response']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = QMSAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())