// =============================================================================
// QualityWeb360 - Página de Control de Documentos
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  FileCheck,
  AlertCircle,
  Download,
  Upload,
  FileX
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useLists from '../hooks/useLists';


const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DOCUMENT_TYPES = [
  { value: 'procedimiento', label: 'Procedimiento' },
  { value: 'instructivo', label: 'Instructivo' },
  { value: 'formato', label: 'Formato' },
  { value: 'manual', label: 'Manual' },
  { value: 'politica', label: 'Política' },
  { value: 'registro', label: 'Registro' },
];

const DOCUMENT_STATUS = {
  borrador: { label: 'Borrador', color: 'badge-gray', icon: Clock },
  en_revision: { label: 'En Revisión', color: 'badge-warning', icon: AlertCircle },
  aprobado: { label: 'Aprobado', color: 'badge-success', icon: CheckCircle },
  obsoleto: { label: 'Obsoleto', color: 'badge-error', icon: FileCheck },
};

const DocumentsPage = () => {
  const { user, hasRole, token: authToken } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [formData, setFormData] = useState({
    codigo: '',
    titulo: '',
    tipo: '',
    descripcion: '',
    departamento: '',
    proceso: ''
  });
  const [editFormData, setEditFormData] = useState({
    titulo: '',
    descripcion: '',
    departamento: '',
    proceso: '',
    status: ''
  });
  const { departmentsList, processesList } = useLists();

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error('Error al cargar documentos:', error);
      toast.error('Error al cargar documentos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/documents`, formData);
      toast.success('Documento creado exitosamente');
      setShowCreateModal(false);
      resetForm();
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear documento');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedDoc) return;
    
    try {
      await axios.put(`${API}/documents/${selectedDoc.id}`, editFormData);
      toast.success('Documento actualizado exitosamente');
      setShowEditModal(false);
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar documento');
    }
  };

  const openEditModal = (doc) => {
    setSelectedDoc(doc);
    setEditFormData({
      titulo: doc.titulo,
      descripcion: doc.descripcion || '',
      departamento: doc.departamento || '',
      proceso: doc.proceso || '',
      status: doc.status
    });
    setShowEditModal(true);
  };

  const handleApprove = async (docId) => {
    try {
      await axios.post(`${API}/documents/${docId}/approve`);
      toast.success('Documento aprobado');
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al aprobar documento');
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('¿Está seguro de eliminar este documento?')) return;
    
    try {
      await axios.delete(`${API}/documents/${docId}`);
      toast.success('Documento eliminado');
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al eliminar documento');
    }
  };

  const resetForm = () => {
    setFormData({
      codigo: '',
      titulo: '',
      tipo: '',
      descripcion: '',
      departamento: '',
      proceso: ''
    });
  };

  // Funciones para carga/descarga de archivos
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'];
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      if (!allowedTypes.includes(ext)) {
        toast.error('Tipo de archivo no permitido. Use PDF, Word, Excel o PowerPoint.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('El archivo excede el tamaño máximo de 10MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedDoc) return;
    
    setUploadingFile(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', selectedFile);
    
    try {
      await axios.post(`${API}/documents/${selectedDoc.id}/upload`, formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Archivo subido correctamente');
      setShowUploadModal(false);
      setSelectedFile(null);
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDownloadFile = async (doc) => {
    try {
      const response = await axios.get(`${API}/documents/${doc.id}/download`, {
        responseType: 'blob'
      });
      
      // Crear link de descarga
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', doc.archivo_nombre || 'documento.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Archivo descargado');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al descargar archivo');
    }
  };

  // --- Fin Previsualización ---

  const handleDeleteFile = async (doc) => {
    if (!window.confirm('¿Está seguro de eliminar el archivo adjunto?')) return;
    
    try {
      await axios.delete(`${API}/documents/${doc.id}/file`);
      toast.success('Archivo eliminado');
      fetchDocuments();
      if (showViewModal && selectedDoc?.id === doc.id) {
        setSelectedDoc({...selectedDoc, archivo_url: null, archivo_nombre: null});
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al eliminar archivo');
    }
  };

  const openUploadModal = (doc) => {
    setSelectedDoc(doc);
    setSelectedFile(null);
    setShowUploadModal(true);
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.codigo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || doc.tipo === filterType;
    const matchesStatus = filterStatus === 'all' || doc.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const config = DOCUMENT_STATUS[status] || DOCUMENT_STATUS.borrador;
    const Icon = config.icon;
    return (
      <span className={`badge ${config.color} flex items-center gap-1`}>
        <Icon size={12} />
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-6" data-testid="documents-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Control de Documentos
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Gestión del listado maestro de documentos ISO 9001:2015
          </p>
        </div>
        <Button 
          onClick={() => setShowCreateModal(true)}
          data-testid="create-document-btn"
        >
          <Plus size={18} className="mr-2" />
          Nuevo Documento
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Buscar por código o título..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-documents"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-48" data-testid="filter-type">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {DOCUMENT_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-48" data-testid="filter-status">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="borrador">Borrador</SelectItem>
                <SelectItem value="en_revision">En Revisión</SelectItem>
                <SelectItem value="aprobado">Aprobado</SelectItem>
                <SelectItem value="obsoleto">Obsoleto</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documents Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <FileText size={48} className="mb-4 text-slate-300" />
              <p>No se encontraron documentos</p>
              <Button 
                variant="link" 
                onClick={() => setShowCreateModal(true)}
                className="mt-2"
              >
                Crear primer documento
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Versión</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Archivo</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocuments.map((doc) => (
                  <TableRow key={doc.id} data-testid={`doc-row-${doc.id}`}>
                    <TableCell className="font-mono text-sm font-medium">
                      {doc.codigo}
                    </TableCell>
                    <TableCell className="font-medium">{doc.titulo}</TableCell>
                    <TableCell className="capitalize">{doc.tipo}</TableCell>
                    <TableCell>
                      <span className="badge badge-info">v{doc.version}</span>
                    </TableCell>
                    <TableCell>{getStatusBadge(doc.status)}</TableCell>
                    <TableCell>
                      {doc.archivo_url ? (
                        <span className="badge badge-success flex items-center gap-1 w-fit">
                          <FileText size={12} />
                          PDF
                        </span>
                      ) : (
                        <span className="text-slate-400 text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedDoc(doc);
                            setShowViewModal(true);
                          }}
                          data-testid={`view-doc-${doc.id}`}
                        >
                          <Eye size={16} />
                        </Button>
                        {doc.archivo_url ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadFile(doc)}
                              className="text-green-600 hover:text-green-700"
                              title="Descargar archivo"
                              data-testid={`download-doc-${doc.id}`}
                            >
                              <Download size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteFile(doc)}
                              className="text-red-500 hover:text-red-600"
                              title="Eliminar archivo"
                              data-testid={`delete-file-doc-${doc.id}`}
                            >
                              <FileX size={16} />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openUploadModal(doc)}
                            className="text-blue-600 hover:text-blue-700"
                            title="Subir archivo"
                            data-testid={`upload-doc-${doc.id}`}
                          >
                            <Upload size={16} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(doc)}
                          className="text-blue-600 hover:text-blue-700"
                          data-testid={`edit-doc-${doc.id}`}
                        >
                          <Edit size={16} />
                        </Button>
                        {doc.status !== 'aprobado' && hasRole(['admin', 'auditor']) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApprove(doc.id)}
                            className="text-green-600 hover:text-green-700"
                            data-testid={`approve-doc-${doc.id}`}
                          >
                            <CheckCircle size={16} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(doc.id)}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`delete-doc-${doc.id}`}
                          title="Eliminar documento"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Document Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nuevo Documento</DialogTitle>
            <DialogDescription>
              Complete los datos del nuevo documento del sistema de gestión.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="codigo">Código *</Label>
                  <Input
                    id="codigo"
                    value={formData.codigo}
                    onChange={(e) => setFormData({...formData, codigo: e.target.value.toUpperCase()})}
                    placeholder="DOC-001"
                    required
                    data-testid="input-codigo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo *</Label>
                  <Select 
                    value={formData.tipo} 
                    onValueChange={(value) => setFormData({...formData, tipo: value})}
                  >
                    <SelectTrigger data-testid="input-tipo">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {DOCUMENT_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="titulo">Título *</Label>
                <Input
                  id="titulo"
                  value={formData.titulo}
                  onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                  placeholder="Nombre del documento"
                  required
                  data-testid="input-titulo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción</Label>
                <Input
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                  placeholder="Breve descripción del documento"
                  data-testid="input-descripcion"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="departamento">Departamento</Label>
                  <Select 
                    value={formData.departamento} 
                    onValueChange={(val) => setFormData({...formData, departamento: val})}
                  >
                    <SelectTrigger id="departamento">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentsList.map(d => (
                        <SelectItem key={d.id} value={d.nombre}>{d.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proceso">Proceso</Label>
                  <Select 
                    value={formData.proceso} 
                    onValueChange={(val) => setFormData({...formData, proceso: val})}
                  >
                    <SelectTrigger id="proceso">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {processesList.map(p => (
                        <SelectItem key={p.id} value={p.nombre}>{p.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-document">
                Crear Documento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Document Modal */}
      <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Detalle del Documento</DialogTitle>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Código</Label>
                  <p className="font-mono font-medium">{selectedDoc.codigo}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Versión</Label>
                  <p className="font-medium">v{selectedDoc.version}</p>
                </div>
              </div>
              
              <div>
                <Label className="text-slate-500">Título</Label>
                <p className="font-medium">{selectedDoc.titulo}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Tipo</Label>
                  <p className="capitalize">{selectedDoc.tipo}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Estado</Label>
                  <div className="mt-1">{getStatusBadge(selectedDoc.status)}</div>
                </div>
              </div>
              
              <div>
                <Label className="text-slate-500">Descripción</Label>
                <p>{selectedDoc.descripcion || 'Sin descripción'}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Departamento</Label>
                  <p>{selectedDoc.departamento || '-'}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Proceso</Label>
                  <p>{selectedDoc.proceso || '-'}</p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <Label className="text-slate-500">Información de Auditoría</Label>
                <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                  <div>
                    <span className="text-slate-500">Creado:</span>
                    <p>{new Date(selectedDoc.created_at).toLocaleDateString('es-ES')}</p>
                  </div>
                  {selectedDoc.fecha_aprobacion && (
                    <div>
                      <span className="text-slate-500">Aprobado:</span>
                      <p>{new Date(selectedDoc.fecha_aprobacion).toLocaleDateString('es-ES')}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Sección de Archivo Adjunto */}
              <div className="pt-4 border-t">
                <Label className="text-slate-500 mb-2 block">Archivo Adjunto</Label>
                {selectedDoc.archivo_url ? (
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <FileText size={20} className="text-blue-600" />
                      <span className="text-sm font-medium">{selectedDoc.archivo_nombre}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadFile(selectedDoc)}
                        data-testid="download-file-btn"
                      >
                        <Download size={14} className="mr-1" />
                        Descargar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteFile(selectedDoc)}
                        data-testid="delete-file-btn"
                      >
                        <FileX size={14} />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm text-slate-500">Sin archivo adjunto</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setShowViewModal(false);
                        openUploadModal(selectedDoc);
                      }}
                      data-testid="upload-file-from-view-btn"
                    >
                      <Upload size={14} className="mr-1" />
                      Subir Archivo
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Document Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Documento</DialogTitle>
            <DialogDescription>
              Modifique los datos del documento {selectedDoc?.codigo}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-titulo">Título *</Label>
                <Input
                  id="edit-titulo"
                  value={editFormData.titulo}
                  onChange={(e) => setEditFormData({...editFormData, titulo: e.target.value})}
                  required
                  data-testid="edit-doc-titulo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-descripcion">Descripción</Label>
                <Input
                  id="edit-descripcion"
                  value={editFormData.descripcion}
                  onChange={(e) => setEditFormData({...editFormData, descripcion: e.target.value})}
                  data-testid="edit-doc-descripcion"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-departamento">Departamento</Label>
                  <Select 
                    value={editFormData.departamento} 
                    onValueChange={(val) => setEditFormData({...editFormData, departamento: val})}
                  >
                    <SelectTrigger id="edit-departamento">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentsList.map(d => (
                        <SelectItem key={d.id} value={d.nombre}>{d.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-proceso">Proceso</Label>
                  <Select 
                    value={editFormData.proceso} 
                    onValueChange={(val) => setEditFormData({...editFormData, proceso: val})}
                  >
                    <SelectTrigger id="edit-proceso">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {processesList.map(p => (
                        <SelectItem key={p.id} value={p.nombre}>{p.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-status">Estado</Label>
                <Select 
                  value={editFormData.status} 
                  onValueChange={(value) => setEditFormData({...editFormData, status: value})}
                >
                  <SelectTrigger data-testid="edit-doc-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="borrador">Borrador</SelectItem>
                    <SelectItem value="en_revision">En Revisión</SelectItem>
                    <SelectItem value="aprobado">Aprobado</SelectItem>
                    <SelectItem value="obsoleto">Obsoleto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-doc">
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload File Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Subir Archivo</DialogTitle>
            <DialogDescription>
              Adjunte un archivo PDF, Word, Excel o PowerPoint al documento {selectedDoc?.codigo}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="file-upload">Seleccionar Archivo</Label>
              <Input
                id="file-upload"
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                onChange={handleFileSelect}
                data-testid="file-input"
              />
              <p className="text-xs text-slate-500">
                Formatos permitidos: PDF, Word, Excel, PowerPoint. Máximo 10MB.
              </p>
            </div>
            
            {selectedFile && (
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <FileText size={20} className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleUploadFile}
              disabled={!selectedFile || uploadingFile}
              data-testid="submit-upload"
            >
              {uploadingFile ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Subiendo...
                </>
              ) : (
                <>
                  <Upload size={16} className="mr-2" />
                  Subir Archivo
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentsPage;
