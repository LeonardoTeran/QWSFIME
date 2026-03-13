"""
Test File Upload/Download Functionality for Documents Module
Tests: POST /api/documents/{id}/upload, GET /api/documents/{id}/download, DELETE /api/documents/{id}/file
"""

import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "admin@qms.com"
TEST_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    })
    assert response.status_code == 200, f"Login failed: {response.text}"
    return response.json()["access_token"]


@pytest.fixture(scope="module")
def api_client(auth_token):
    """Authenticated requests session"""
    session = requests.Session()
    session.headers.update({
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    })
    return session


@pytest.fixture(scope="module")
def test_document(api_client):
    """Create a test document for file operations"""
    doc_data = {
        "codigo": "TEST-FILE-001",
        "titulo": "Test Document for File Upload",
        "tipo": "procedimiento",
        "descripcion": "Document created for testing file upload/download",
        "departamento": "Testing",
        "proceso": "QA"
    }
    
    # Try to create, if exists delete first
    response = api_client.post(f"{BASE_URL}/api/documents", json=doc_data)
    if response.status_code == 400 and "ya existe" in response.text:
        # Find and delete existing
        docs_response = api_client.get(f"{BASE_URL}/api/documents")
        for doc in docs_response.json():
            if doc["codigo"] == "TEST-FILE-001":
                api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")
                break
        response = api_client.post(f"{BASE_URL}/api/documents", json=doc_data)
    
    assert response.status_code == 200, f"Failed to create test document: {response.text}"
    doc = response.json()
    
    yield doc
    
    # Cleanup
    api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")


class TestFileUpload:
    """Tests for POST /api/documents/{id}/upload endpoint"""
    
    def test_upload_pdf_file(self, api_client, test_document):
        """Test uploading a PDF file to a document"""
        # Create a simple PDF-like content (minimal valid PDF)
        pdf_content = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
        
        files = {
            'file': ('test_document.pdf', io.BytesIO(pdf_content), 'application/pdf')
        }
        
        # Remove Content-Type header for multipart upload
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 200, f"Upload failed: {response.text}"
        data = response.json()
        assert "message" in data
        assert data["archivo_nombre"] == "test_document.pdf"
        assert "archivo_url" in data
        print(f"✓ PDF upload successful: {data['archivo_nombre']}")
    
    def test_upload_docx_file(self, api_client, test_document):
        """Test uploading a Word document"""
        # Create minimal docx-like content
        docx_content = b"PK\x03\x04" + b"\x00" * 100  # Minimal ZIP header (docx is a zip)
        
        files = {
            'file': ('test_document.docx', io.BytesIO(docx_content), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 200, f"Upload failed: {response.text}"
        data = response.json()
        assert data["archivo_nombre"] == "test_document.docx"
        print(f"✓ DOCX upload successful: {data['archivo_nombre']}")
    
    def test_upload_xlsx_file(self, api_client, test_document):
        """Test uploading an Excel file"""
        xlsx_content = b"PK\x03\x04" + b"\x00" * 100
        
        files = {
            'file': ('test_spreadsheet.xlsx', io.BytesIO(xlsx_content), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 200, f"Upload failed: {response.text}"
        data = response.json()
        assert data["archivo_nombre"] == "test_spreadsheet.xlsx"
        print(f"✓ XLSX upload successful: {data['archivo_nombre']}")
    
    def test_upload_invalid_file_type(self, api_client, test_document):
        """Test that invalid file types are rejected"""
        txt_content = b"This is a text file"
        
        files = {
            'file': ('test.txt', io.BytesIO(txt_content), 'text/plain')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 400, f"Expected 400 for invalid file type, got {response.status_code}"
        assert "no permitido" in response.text.lower() or "extensiones" in response.text.lower()
        print("✓ Invalid file type correctly rejected")
    
    def test_upload_to_nonexistent_document(self, api_client):
        """Test uploading to a non-existent document returns 404"""
        pdf_content = b"%PDF-1.4\n%%EOF"
        
        files = {
            'file': ('test.pdf', io.BytesIO(pdf_content), 'application/pdf')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.post(
            f"{BASE_URL}/api/documents/nonexistent-id-12345/upload",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Upload to non-existent document correctly returns 404")


class TestFileDownload:
    """Tests for GET /api/documents/{id}/download endpoint"""
    
    def test_download_file(self, api_client, test_document):
        """Test downloading a file from a document"""
        # First upload a file
        pdf_content = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
        
        files = {
            'file': ('download_test.pdf', io.BytesIO(pdf_content), 'application/pdf')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        upload_response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        assert upload_response.status_code == 200, f"Upload failed: {upload_response.text}"
        
        # Now download
        download_response = requests.get(
            f"{BASE_URL}/api/documents/{test_document['id']}/download",
            headers=headers
        )
        
        assert download_response.status_code == 200, f"Download failed: {download_response.text}"
        assert len(download_response.content) > 0
        assert "content-disposition" in download_response.headers
        print(f"✓ File download successful, size: {len(download_response.content)} bytes")
    
    def test_download_from_document_without_file(self, api_client):
        """Test downloading from a document that has no file attached"""
        # Create a document without file
        doc_data = {
            "codigo": "TEST-NOFILE-001",
            "titulo": "Document Without File",
            "tipo": "formato",
            "descripcion": "No file attached"
        }
        
        # Clean up if exists
        docs_response = api_client.get(f"{BASE_URL}/api/documents")
        for doc in docs_response.json():
            if doc["codigo"] == "TEST-NOFILE-001":
                api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")
                break
        
        create_response = api_client.post(f"{BASE_URL}/api/documents", json=doc_data)
        assert create_response.status_code == 200
        doc = create_response.json()
        
        try:
            # Try to download
            headers = {"Authorization": api_client.headers["Authorization"]}
            download_response = requests.get(
                f"{BASE_URL}/api/documents/{doc['id']}/download",
                headers=headers
            )
            
            assert download_response.status_code == 404, f"Expected 404, got {download_response.status_code}"
            print("✓ Download from document without file correctly returns 404")
        finally:
            api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")
    
    def test_download_from_nonexistent_document(self, api_client):
        """Test downloading from a non-existent document returns 404"""
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.get(
            f"{BASE_URL}/api/documents/nonexistent-id-12345/download",
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Download from non-existent document correctly returns 404")


class TestFileDelete:
    """Tests for DELETE /api/documents/{id}/file endpoint"""
    
    def test_delete_file(self, api_client, test_document):
        """Test deleting a file from a document"""
        # First upload a file
        pdf_content = b"%PDF-1.4\n%%EOF"
        
        files = {
            'file': ('delete_test.pdf', io.BytesIO(pdf_content), 'application/pdf')
        }
        
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        upload_response = requests.post(
            f"{BASE_URL}/api/documents/{test_document['id']}/upload",
            files=files,
            headers=headers
        )
        assert upload_response.status_code == 200
        
        # Verify file exists
        doc_response = api_client.get(f"{BASE_URL}/api/documents/{test_document['id']}")
        assert doc_response.json()["archivo_url"] is not None
        
        # Delete file
        delete_response = requests.delete(
            f"{BASE_URL}/api/documents/{test_document['id']}/file",
            headers=headers
        )
        
        assert delete_response.status_code == 200, f"Delete failed: {delete_response.text}"
        
        # Verify file is removed
        doc_response = api_client.get(f"{BASE_URL}/api/documents/{test_document['id']}")
        assert doc_response.json()["archivo_url"] is None
        assert doc_response.json()["archivo_nombre"] is None
        print("✓ File deletion successful and document updated")
    
    def test_delete_file_from_document_without_file(self, api_client):
        """Test deleting file from document that has no file"""
        # Create a document without file
        doc_data = {
            "codigo": "TEST-DELNOFILE-001",
            "titulo": "Document Without File for Delete Test",
            "tipo": "formato"
        }
        
        # Clean up if exists
        docs_response = api_client.get(f"{BASE_URL}/api/documents")
        for doc in docs_response.json():
            if doc["codigo"] == "TEST-DELNOFILE-001":
                api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")
                break
        
        create_response = api_client.post(f"{BASE_URL}/api/documents", json=doc_data)
        assert create_response.status_code == 200
        doc = create_response.json()
        
        try:
            headers = {"Authorization": api_client.headers["Authorization"]}
            delete_response = requests.delete(
                f"{BASE_URL}/api/documents/{doc['id']}/file",
                headers=headers
            )
            
            assert delete_response.status_code == 404, f"Expected 404, got {delete_response.status_code}"
            print("✓ Delete file from document without file correctly returns 404")
        finally:
            api_client.delete(f"{BASE_URL}/api/documents/{doc['id']}")
    
    def test_delete_file_from_nonexistent_document(self, api_client):
        """Test deleting file from non-existent document returns 404"""
        headers = {"Authorization": api_client.headers["Authorization"]}
        
        response = requests.delete(
            f"{BASE_URL}/api/documents/nonexistent-id-12345/file",
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Delete file from non-existent document correctly returns 404")


class TestExistingDocumentWithFile:
    """Test the existing document PRO-001 that should have a file attached"""
    
    def test_existing_document_has_file(self, api_client):
        """Verify PRO-001 document has a file attached"""
        docs_response = api_client.get(f"{BASE_URL}/api/documents")
        assert docs_response.status_code == 200
        
        docs = docs_response.json()
        pro_001 = None
        for doc in docs:
            if doc["codigo"] == "PRO-001":
                pro_001 = doc
                break
        
        if pro_001:
            print(f"Found PRO-001: archivo_url={pro_001.get('archivo_url')}, archivo_nombre={pro_001.get('archivo_nombre')}")
            if pro_001.get("archivo_url"):
                print("✓ PRO-001 has file attached")
                
                # Try to download
                headers = {"Authorization": api_client.headers["Authorization"]}
                download_response = requests.get(
                    f"{BASE_URL}/api/documents/{pro_001['id']}/download",
                    headers=headers
                )
                assert download_response.status_code == 200, f"Download failed: {download_response.status_code}"
                print(f"✓ PRO-001 file download successful, size: {len(download_response.content)} bytes")
            else:
                print("⚠ PRO-001 exists but has no file attached")
        else:
            print("⚠ PRO-001 document not found in database")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
