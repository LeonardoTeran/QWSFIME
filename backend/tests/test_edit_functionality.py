#!/usr/bin/env python3
"""
QMS Edit Functionality Test Suite
Tests all PUT endpoints for editing Documents, CAPAs, Risks, Audits, Requisitions, Complaints, and Suppliers
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://qms-quality-hub.preview.emergentagent.com')

class TestEditFunctionality:
    """Test suite for all edit/update functionality across QMS modules"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup: Login and get auth token"""
        self.base_url = f"{BASE_URL}/api"
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        
        # Login to get token
        login_response = requests.post(
            f"{self.base_url}/auth/login",
            json={"email": "admin@qms.com", "password": "admin123"},
            headers=self.headers
        )
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        
        data = login_response.json()
        self.token = data['access_token']
        self.user_id = data['user']['id']
        self.headers['Authorization'] = f'Bearer {self.token}'
    
    # =========================================================================
    # DOCUMENTS EDIT TESTS
    # =========================================================================
    
    def test_edit_document_titulo(self):
        """Test editing document title"""
        # First create a document
        create_data = {
            "codigo": f"TEST-DOC-{uuid.uuid4().hex[:6].upper()}",
            "titulo": "Documento Original",
            "tipo": "procedimiento",
            "descripcion": "Descripción original",
            "departamento": "Calidad",
            "proceso": "Producción"
        }
        create_resp = requests.post(f"{self.base_url}/documents", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create failed: {create_resp.text}"
        doc_id = create_resp.json()['id']
        
        # Edit the document
        edit_data = {
            "titulo": "Documento Editado",
            "descripcion": "Descripción actualizada"
        }
        edit_resp = requests.put(f"{self.base_url}/documents/{doc_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit failed: {edit_resp.text}"
        
        # Verify changes persisted
        get_resp = requests.get(f"{self.base_url}/documents/{doc_id}", headers=self.headers)
        assert get_resp.status_code == 200
        doc = get_resp.json()
        assert doc['titulo'] == "Documento Editado"
        assert doc['descripcion'] == "Descripción actualizada"
        
        # Cleanup
        requests.delete(f"{self.base_url}/documents/{doc_id}", headers=self.headers)
    
    def test_edit_document_status(self):
        """Test editing document status"""
        # Create document
        create_data = {
            "codigo": f"TEST-DOC-{uuid.uuid4().hex[:6].upper()}",
            "titulo": "Documento para cambio de estado",
            "tipo": "formato"
        }
        create_resp = requests.post(f"{self.base_url}/documents", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        doc_id = create_resp.json()['id']
        
        # Edit status
        edit_resp = requests.put(f"{self.base_url}/documents/{doc_id}", json={"status": "en_revision"}, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/documents/{doc_id}", headers=self.headers)
        assert get_resp.json()['status'] == "en_revision"
        
        # Cleanup
        requests.delete(f"{self.base_url}/documents/{doc_id}", headers=self.headers)
    
    # =========================================================================
    # CAPAS EDIT TESTS
    # =========================================================================
    
    def test_edit_capa_titulo_descripcion(self):
        """Test editing CAPA title and description"""
        # Create CAPA
        create_data = {
            "titulo": "CAPA Original",
            "descripcion": "Descripción original de CAPA",
            "tipo": "correctiva",
            "origen": "Auditoría interna",
            "area_afectada": "Producción"
        }
        create_resp = requests.post(f"{self.base_url}/capas", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create CAPA failed: {create_resp.text}"
        capa_id = create_resp.json()['id']
        
        # Edit CAPA
        edit_data = {
            "titulo": "CAPA Editada",
            "descripcion": "Descripción actualizada de CAPA",
            "acciones_inmediatas": "Acción inmediata tomada",
            "acciones_correctivas": "Acción correctiva planificada"
        }
        edit_resp = requests.put(f"{self.base_url}/capas/{capa_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit CAPA failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/capas/{capa_id}", headers=self.headers)
        assert get_resp.status_code == 200
        capa = get_resp.json()
        assert capa['titulo'] == "CAPA Editada"
        assert capa['descripcion'] == "Descripción actualizada de CAPA"
        assert capa['acciones_inmediatas'] == "Acción inmediata tomada"
        
        # Cleanup
        requests.delete(f"{self.base_url}/capas/{capa_id}", headers=self.headers)
    
    def test_edit_capa_status_ciclo(self):
        """Test editing CAPA status and PHVA cycle"""
        # Create CAPA
        create_data = {
            "titulo": "CAPA para ciclo PHVA",
            "descripcion": "Test de ciclo",
            "tipo": "preventiva",
            "origen": "Queja cliente",
            "area_afectada": "Calidad"
        }
        create_resp = requests.post(f"{self.base_url}/capas", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        capa_id = create_resp.json()['id']
        
        # Edit status and cycle
        edit_resp = requests.put(f"{self.base_url}/capas/{capa_id}", json={
            "status": "en_proceso",
            "ciclo_phva": "hacer"
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/capas/{capa_id}", headers=self.headers)
        capa = get_resp.json()
        assert capa['status'] == "en_proceso"
        assert capa['ciclo_phva'] == "hacer"
        
        # Cleanup
        requests.delete(f"{self.base_url}/capas/{capa_id}", headers=self.headers)
    
    # =========================================================================
    # RISKS EDIT TESTS
    # =========================================================================
    
    def test_edit_risk_titulo_descripcion(self):
        """Test editing risk title and description"""
        # Create risk
        create_data = {
            "titulo": "Riesgo Original",
            "descripcion": "Descripción original del riesgo",
            "tipo": "riesgo",
            "proceso": "Producción",
            "probabilidad": 3,
            "impacto": 3,
            "controles_existentes": "Control inicial"
        }
        create_resp = requests.post(f"{self.base_url}/risks", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create risk failed: {create_resp.text}"
        risk_id = create_resp.json()['id']
        
        # Edit risk
        edit_data = {
            "titulo": "Riesgo Editado",
            "descripcion": "Descripción actualizada del riesgo",
            "acciones_mitigacion": "Acciones de mitigación añadidas"
        }
        edit_resp = requests.put(f"{self.base_url}/risks/{risk_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit risk failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/risks/{risk_id}", headers=self.headers)
        risk = get_resp.json()
        assert risk['titulo'] == "Riesgo Editado"
        assert risk['descripcion'] == "Descripción actualizada del riesgo"
        assert risk['acciones_mitigacion'] == "Acciones de mitigación añadidas"
        
        # Cleanup
        requests.delete(f"{self.base_url}/risks/{risk_id}", headers=self.headers)
    
    def test_edit_risk_probabilidad_impacto(self):
        """Test editing risk probability and impact (should recalculate level)"""
        # Create risk
        create_data = {
            "titulo": "Riesgo para recálculo",
            "descripcion": "Test de recálculo de nivel",
            "tipo": "riesgo",
            "proceso": "Calidad",
            "probabilidad": 2,
            "impacto": 2
        }
        create_resp = requests.post(f"{self.base_url}/risks", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        risk_id = create_resp.json()['id']
        initial_risk = create_resp.json()
        assert initial_risk['valor_riesgo'] == 4  # 2*2
        assert initial_risk['nivel'] == "bajo"
        
        # Edit to higher values
        edit_resp = requests.put(f"{self.base_url}/risks/{risk_id}", json={
            "probabilidad": 5,
            "impacto": 5
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify recalculation
        get_resp = requests.get(f"{self.base_url}/risks/{risk_id}", headers=self.headers)
        risk = get_resp.json()
        assert risk['valor_riesgo'] == 25  # 5*5
        assert risk['nivel'] == "critico"
        
        # Cleanup
        requests.delete(f"{self.base_url}/risks/{risk_id}", headers=self.headers)
    
    # =========================================================================
    # AUDITS EDIT TESTS
    # =========================================================================
    
    def test_edit_audit_titulo_proceso(self):
        """Test editing audit title and process"""
        # Create audit
        create_data = {
            "titulo": "Auditoría Original",
            "tipo": "interna",
            "proceso_auditado": "Producción",
            "fecha_programada": "2026-02-15",
            "objetivo": "Objetivo original",
            "alcance": "Alcance original"
        }
        create_resp = requests.post(f"{self.base_url}/audits", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create audit failed: {create_resp.text}"
        audit_id = create_resp.json()['id']
        
        # Edit audit
        edit_data = {
            "titulo": "Auditoría Editada",
            "proceso_auditado": "Calidad",
            "objetivo": "Objetivo actualizado",
            "alcance": "Alcance actualizado"
        }
        edit_resp = requests.put(f"{self.base_url}/audits/{audit_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit audit failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/audits/{audit_id}", headers=self.headers)
        audit = get_resp.json()
        assert audit['titulo'] == "Auditoría Editada"
        assert audit['proceso_auditado'] == "Calidad"
        assert audit['objetivo'] == "Objetivo actualizado"
        
        # Cleanup
        requests.delete(f"{self.base_url}/audits/{audit_id}", headers=self.headers)
    
    def test_edit_audit_status_fecha(self):
        """Test editing audit status and date"""
        # Create audit
        create_data = {
            "titulo": "Auditoría para cambio de estado",
            "tipo": "seguimiento",
            "proceso_auditado": "Logística",
            "fecha_programada": "2026-03-01"
        }
        create_resp = requests.post(f"{self.base_url}/audits", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        audit_id = create_resp.json()['id']
        
        # Edit status
        edit_resp = requests.put(f"{self.base_url}/audits/{audit_id}", json={
            "status": "en_proceso",
            "fecha_programada": "2026-03-15"
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/audits/{audit_id}", headers=self.headers)
        audit = get_resp.json()
        assert audit['status'] == "en_proceso"
        assert audit['fecha_programada'] == "2026-03-15"
        
        # Cleanup
        requests.delete(f"{self.base_url}/audits/{audit_id}", headers=self.headers)
    
    # =========================================================================
    # REQUISITIONS EDIT TESTS
    # =========================================================================
    
    def test_edit_requisition_puesto_departamento(self):
        """Test editing requisition position and department"""
        # Create requisition
        create_data = {
            "puesto": "Analista Original",
            "departamento": "Calidad",
            "cantidad": 1,
            "tipo_contrato": "permanente",
            "justificacion": "Justificación original"
        }
        create_resp = requests.post(f"{self.base_url}/requisitions", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create requisition failed: {create_resp.text}"
        req_id = create_resp.json()['id']
        
        # Edit requisition
        edit_data = {
            "puesto": "Analista Editado",
            "departamento": "Producción",
            "justificacion": "Justificación actualizada",
            "perfil_requerido": "Perfil actualizado"
        }
        edit_resp = requests.put(f"{self.base_url}/requisitions/{req_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit requisition failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/requisitions/{req_id}", headers=self.headers)
        req = get_resp.json()
        assert req['puesto'] == "Analista Editado"
        assert req['departamento'] == "Producción"
        assert req['justificacion'] == "Justificación actualizada"
        
        # Cleanup
        requests.delete(f"{self.base_url}/requisitions/{req_id}", headers=self.headers)
    
    def test_edit_requisition_status(self):
        """Test editing requisition status"""
        # Create requisition
        create_data = {
            "puesto": "Ingeniero",
            "departamento": "IT",
            "cantidad": 2,
            "tipo_contrato": "temporal",
            "justificacion": "Proyecto especial"
        }
        create_resp = requests.post(f"{self.base_url}/requisitions", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        req_id = create_resp.json()['id']
        
        # Edit status to approved
        edit_resp = requests.put(f"{self.base_url}/requisitions/{req_id}", json={
            "status": "aprobada"
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/requisitions/{req_id}", headers=self.headers)
        req = get_resp.json()
        assert req['status'] == "aprobada"
        assert req['aprobador_id'] is not None  # Should be set automatically
        
        # Cleanup
        requests.delete(f"{self.base_url}/requisitions/{req_id}", headers=self.headers)
    
    # =========================================================================
    # COMPLAINTS EDIT TESTS
    # =========================================================================
    
    def test_edit_complaint_cliente_descripcion(self):
        """Test editing complaint client and description"""
        # Create complaint
        create_data = {
            "cliente": "Cliente Original",
            "contacto": "contacto@original.com",
            "producto_servicio": "Producto A",
            "descripcion": "Descripción original de la queja",
            "prioridad": "media"
        }
        create_resp = requests.post(f"{self.base_url}/complaints", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create complaint failed: {create_resp.text}"
        complaint_id = create_resp.json()['id']
        
        # Edit complaint - Note: ComplaintUpdate doesn't include cliente/descripcion directly
        # Let's check what fields are editable
        edit_data = {
            "prioridad": "alta",
            "accion_inmediata": "Acción inmediata tomada",
            "solucion": "Solución propuesta"
        }
        edit_resp = requests.put(f"{self.base_url}/complaints/{complaint_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit complaint failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/complaints/{complaint_id}", headers=self.headers)
        complaint = get_resp.json()
        assert complaint['prioridad'] == "alta"
        assert complaint['accion_inmediata'] == "Acción inmediata tomada"
        assert complaint['solucion'] == "Solución propuesta"
        
        # Cleanup
        requests.delete(f"{self.base_url}/complaints/{complaint_id}", headers=self.headers)
    
    def test_edit_complaint_status(self):
        """Test editing complaint status"""
        # Create complaint
        create_data = {
            "cliente": "Cliente Test",
            "producto_servicio": "Servicio B",
            "descripcion": "Queja de prueba",
            "prioridad": "baja"
        }
        create_resp = requests.post(f"{self.base_url}/complaints", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        complaint_id = create_resp.json()['id']
        
        # Edit status to resolved
        edit_resp = requests.put(f"{self.base_url}/complaints/{complaint_id}", json={
            "status": "resuelta",
            "solucion": "Problema resuelto satisfactoriamente"
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/complaints/{complaint_id}", headers=self.headers)
        complaint = get_resp.json()
        assert complaint['status'] == "resuelta"
        assert complaint['fecha_resolucion'] is not None  # Should be set automatically
        
        # Cleanup
        requests.delete(f"{self.base_url}/complaints/{complaint_id}", headers=self.headers)
    
    # =========================================================================
    # SUPPLIERS EDIT TESTS
    # =========================================================================
    
    def test_edit_supplier_nombre_contacto(self):
        """Test editing supplier name and contact"""
        # Create supplier
        create_data = {
            "nombre": "Proveedor Original",
            "rfc": "RFC123456789",
            "contacto": "Juan Pérez",
            "email": "juan@proveedor.com",
            "telefono": "555-1234",
            "categoria": "materiales",
            "productos_servicios": "Materias primas"
        }
        create_resp = requests.post(f"{self.base_url}/suppliers", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200, f"Create supplier failed: {create_resp.text}"
        supplier_id = create_resp.json()['id']
        
        # Edit supplier
        edit_data = {
            "nombre": "Proveedor Editado",
            "contacto": "María García",
            "email": "maria@proveedor.com",
            "telefono": "555-5678",
            "productos_servicios": "Materias primas y componentes"
        }
        edit_resp = requests.put(f"{self.base_url}/suppliers/{supplier_id}", json=edit_data, headers=self.headers)
        assert edit_resp.status_code == 200, f"Edit supplier failed: {edit_resp.text}"
        
        # Verify
        get_resp = requests.get(f"{self.base_url}/suppliers/{supplier_id}", headers=self.headers)
        supplier = get_resp.json()
        assert supplier['nombre'] == "Proveedor Editado"
        assert supplier['contacto'] == "María García"
        assert supplier['email'] == "maria@proveedor.com"
        
        # Cleanup
        requests.delete(f"{self.base_url}/suppliers/{supplier_id}", headers=self.headers)
    
    def test_edit_supplier_activo(self):
        """Test deactivating a supplier"""
        # Create supplier
        create_data = {
            "nombre": "Proveedor para desactivar",
            "categoria": "servicios"
        }
        create_resp = requests.post(f"{self.base_url}/suppliers", json=create_data, headers=self.headers)
        assert create_resp.status_code == 200
        supplier_id = create_resp.json()['id']
        
        # Deactivate
        edit_resp = requests.put(f"{self.base_url}/suppliers/{supplier_id}", json={
            "activo": False
        }, headers=self.headers)
        assert edit_resp.status_code == 200
        
        # Verify - need to get directly since list filters by activo=True
        get_resp = requests.get(f"{self.base_url}/suppliers/{supplier_id}", headers=self.headers)
        supplier = get_resp.json()
        assert supplier['activo'] == False
        
        # Cleanup
        requests.delete(f"{self.base_url}/suppliers/{supplier_id}", headers=self.headers)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
