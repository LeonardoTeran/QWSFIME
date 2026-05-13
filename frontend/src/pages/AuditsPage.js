// =============================================================================
// QualityWeb360 - Página de Auditorías
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  ClipboardCheck,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Calendar,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Download,
  Upload,
  Eye as EyeIcon,
  FileX
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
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
import { Calendar as CalendarComponent } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useLists from '../hooks/useLists';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AUDIT_TYPES = [
  { value: 'interna', label: 'Interna' },
  { value: 'externa', label: 'Externa' },
  { value: 'seguimiento', label: 'Seguimiento' },
];

const AUDIT_STATUS = {
  programada: { label: 'Programada', color: 'badge-info', icon: Calendar },
  en_proceso: { label: 'En Proceso', color: 'badge-warning', icon: Clock },
  completada: { label: 'Completada', color: 'badge-success', icon: CheckCircle },
  cancelada: { label: 'Cancelada', color: 'badge-gray', icon: XCircle },
};

const AuditsPage = () => {
  const { user, hasRole, token: authToken } = useAuth();
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFindingModal, setShowFindingModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedAudit, setSelectedAudit] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [formData, setFormData] = useState({
    titulo: '',
    tipo: '',
    proceso_auditado: '',
    fecha_programada: '',
    objetivo: '',
    alcance: ''
  });

  const [editFormData, setEditFormData] = useState({
    titulo: '',
    tipo: '',
    proceso_auditado: '',
    fecha_programada: '',
    objetivo: '',
    alcance: '',
    status: ''
  });
  
  const [findingData, setFindingData] = useState({
    tipo: '',
    descripcion: '',
    evidencia: '',
    clausula_iso: ''
  });

  const { processesList } = useLists();

  useEffect(() => {
    fetchAudits();
  }, []);

  const fetchAudits = async () => {
    try {
      const response = await axios.get(`${API}/audits`);
      setAudits(response.data);
    } catch (error) {
      console.error('Error al cargar auditorías:', error);
      toast.error('Error al cargar auditorías');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (audit) => {
    try {
      const response = await axios.get(`${API}/audits/${audit.id}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', audit.archivo_nombre || 'archivo.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Archivo descargado');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al descargar archivo');
    }
  };



  const openUploadModal = (audit) => {
    setSelectedAudit(audit);
    setShowUploadModal(true);
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedAudit) return;
    
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    
    try {
      await axios.post(`${API}/audits/${selectedAudit.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Archivo subido correctamente');
      setShowUploadModal(false);
      setSelectedFile(null);
      fetchAudits();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (audit) => {
    if (!window.confirm('¿Está seguro de eliminar el archivo adjunto?')) return;
    
    try {
      await axios.delete(`${API}/audits/${audit.id}/file`);
      toast.success('Archivo eliminado');
      fetchAudits();
    } catch (error) {
      toast.error('Error al eliminar archivo');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const dataToSend = {
        ...formData,
        fecha_programada: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''
      };
      await axios.post(`${API}/audits`, dataToSend);
      toast.success('Auditoría programada exitosamente');
      setShowCreateModal(false);
      resetForm();
      fetchAudits();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear auditoría');
    }
  };

  const handleAddFinding = async () => {
    if (!selectedAudit) return;
    
    try {
      await axios.post(`${API}/audits/${selectedAudit.id}/findings`, findingData);
      toast.success('Hallazgo agregado');
      setShowFindingModal(false);
      setFindingData({ tipo: '', descripcion: '', evidencia: '', clausula_iso: '' });
      // Refresh audit detail
      const updated = await axios.get(`${API}/audits/${selectedAudit.id}`);
      setSelectedAudit(updated.data);
      fetchAudits();
    } catch (error) {
      toast.error('Error al agregar hallazgo');
    }
  };

  const handleUpdateStatus = async (auditId, newStatus) => {
    try {
      const updateData = { status: newStatus };
      if (newStatus === 'en_proceso') {
        updateData.fecha_inicio = new Date().toISOString();
      } else if (newStatus === 'completada') {
        updateData.fecha_fin = new Date().toISOString();
      }
      
      await axios.put(`${API}/audits/${auditId}`, updateData);
      toast.success('Estado actualizado');
      fetchAudits();
      if (selectedAudit) {
        const updated = await axios.get(`${API}/audits/${auditId}`);
        setSelectedAudit(updated.data);
      }
    } catch (error) {
      toast.error('Error al actualizar estado');
    }
  };

  const handleDelete = async (auditId) => {
    if (!window.confirm('¿Está seguro de eliminar esta auditoría?')) return;
    
    try {
      await axios.delete(`${API}/audits/${auditId}`);
      toast.success('Auditoría eliminada');
      fetchAudits();
    } catch (error) {
      toast.error('Error al eliminar auditoría');
    }
  };

  const openEditModal = (audit) => {
    setSelectedAudit(audit);
    setEditFormData({
      titulo: audit.titulo || '',
      tipo: audit.tipo || '',
      proceso_auditado: audit.proceso_auditado || '',
      fecha_programada: audit.fecha_programada || '',
      objetivo: audit.objetivo || '',
      alcance: audit.alcance || '',
      status: audit.status || ''
    });
    setShowEditModal(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedAudit) return;
    
    try {
      await axios.put(`${API}/audits/${selectedAudit.id}`, editFormData);
      toast.success('Auditoría actualizada exitosamente');
      setShowEditModal(false);
      fetchAudits();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar auditoría');
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      tipo: '',
      proceso_auditado: '',
      fecha_programada: '',
      objetivo: '',
      alcance: ''
    });
    setSelectedDate(null);
  };

  const filteredAudits = audits.filter(audit => {
    const matchesSearch = audit.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         audit.numero.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || audit.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const config = AUDIT_STATUS[status] || AUDIT_STATUS.programada;
    const Icon = config.icon;
    return (
      <span className={`badge ${config.color} flex items-center gap-1`}>
        <Icon size={12} />
        {config.label}
      </span>
    );
  };

  const getFindingTypeBadge = (tipo) => {
    const colors = {
      no_conformidad: 'badge-error',
      observacion: 'badge-warning',
      oportunidad_mejora: 'badge-info'
    };
    const labels = {
      no_conformidad: 'No Conformidad',
      observacion: 'Observación',
      oportunidad_mejora: 'Oportunidad de Mejora'
    };
    return (
      <span className={`badge ${colors[tipo] || 'badge-gray'}`}>
        {labels[tipo] || tipo}
      </span>
    );
  };

  return (
    <div className="space-y-6" data-testid="audits-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Auditorías Internas
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Programación y seguimiento de auditorías ISO 9001:2015
          </p>
        </div>
        {hasRole(['admin', 'auditor']) && (
          <Button 
            onClick={() => setShowCreateModal(true)}
            data-testid="create-audit-btn"
          >
            <Plus size={18} className="mr-2" />
            Nueva Auditoría
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Buscar por número o título..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-audits"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-48" data-testid="filter-audit-status">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {Object.entries(AUDIT_STATUS).map(([key, val]) => (
                  <SelectItem key={key} value={key}>{val.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Audits Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredAudits.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <ClipboardCheck size={48} className="mb-4 text-slate-300" />
              <p>No se encontraron auditorías</p>
              {hasRole(['admin', 'auditor']) && (
                <Button 
                  variant="link" 
                  onClick={() => setShowCreateModal(true)}
                  className="mt-2"
                >
                  Programar primera auditoría
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Proceso</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Hallazgos</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAudits.map((audit) => (
                  <TableRow key={audit.id} data-testid={`audit-row-${audit.id}`}>
                    <TableCell className="font-mono text-sm font-medium">
                      {audit.numero}
                    </TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {audit.titulo}
                    </TableCell>
                    <TableCell className="capitalize">{audit.tipo}</TableCell>
                    <TableCell>{audit.proceso_auditado}</TableCell>
                    <TableCell>
                      {audit.fecha_programada ? 
                        new Date(audit.fecha_programada).toLocaleDateString('es-ES') : '-'}
                    </TableCell>
                    <TableCell>{getStatusBadge(audit.status)}</TableCell>
                    <TableCell>
                      <span className="badge badge-gray">
                        {audit.hallazgos?.length || 0}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedAudit(audit);
                            setShowDetailModal(true);
                          }}
                          data-testid={`view-audit-${audit.id}`}
                          title="Ver detalle"
                        >
                          <Eye size={16} />
                        </Button>

                        {audit.archivo_url ? (
                          <>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadFile(audit)}
                              className="text-green-600 hover:text-green-700"
                              title="Descargar archivo"
                              data-testid={`download-audit-${audit.id}`}
                            >
                              <Download size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteFile(audit)}
                              className="text-red-500 hover:text-red-600"
                              title="Eliminar archivo"
                              data-testid={`delete-file-audit-${audit.id}`}
                            >
                              <FileX size={16} />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openUploadModal(audit)}
                            className="text-blue-600 hover:text-blue-700"
                            title="Subir evidencia/archivo"
                            data-testid={`upload-audit-${audit.id}`}
                          >
                            <Upload size={16} />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(audit)}
                          className="text-blue-600 hover:text-blue-700"
                          title="Editar"
                          data-testid={`edit-audit-${audit.id}`}
                        >
                          <Edit size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(audit.id)}
                          className="text-red-600 hover:text-red-700"
                          title="Eliminar Auditoría"
                          data-testid={`delete-audit-${audit.id}`}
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

      {/* Create Audit Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Programar Auditoría</DialogTitle>
            <DialogDescription>
              Complete los datos para programar una nueva auditoría.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="titulo">Título *</Label>
                <Input
                  id="titulo"
                  value={formData.titulo}
                  onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                  placeholder="Ej: Auditoría del SGC Q1 2024"
                  required
                  data-testid="input-audit-titulo"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo *</Label>
                  <Select 
                    value={formData.tipo} 
                    onValueChange={(value) => setFormData({...formData, tipo: value})}
                  >
                    <SelectTrigger data-testid="input-audit-tipo">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {AUDIT_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proceso">Proceso a Auditar *</Label>
                  <Select 
                    value={formData.proceso_auditado} 
                    onValueChange={(val) => setFormData({...formData, proceso_auditado: val})}
                    required
                  >
                    <SelectTrigger id="proceso" data-testid="input-audit-proceso">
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
                <Label>Fecha Programada *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                      data-testid="input-audit-fecha"
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, 'PPP', { locale: es }) : 'Seleccionar fecha'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="objetivo">Objetivo</Label>
                <Textarea
                  id="objetivo"
                  value={formData.objetivo}
                  onChange={(e) => setFormData({...formData, objetivo: e.target.value})}
                  placeholder="Objetivo de la auditoría"
                  data-testid="input-audit-objetivo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="alcance">Alcance</Label>
                <Textarea
                  id="alcance"
                  value={formData.alcance}
                  onChange={(e) => setFormData({...formData, alcance: e.target.value})}
                  placeholder="Alcance de la auditoría"
                  data-testid="input-audit-alcance"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-audit">
                Programar Auditoría
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail Audit Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Auditoría: {selectedAudit?.numero}</DialogTitle>
          </DialogHeader>
          {selectedAudit && (
            <div className="space-y-6">
              {/* Info Section */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Título</Label>
                  <p className="font-medium">{selectedAudit.titulo}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Estado</Label>
                  <div className="mt-1">{getStatusBadge(selectedAudit.status)}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-slate-500">Tipo</Label>
                  <p className="capitalize">{selectedAudit.tipo}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Proceso</Label>
                  <p>{selectedAudit.proceso_auditado}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Fecha Programada</Label>
                  <p>
                    {selectedAudit.fecha_programada ? 
                      new Date(selectedAudit.fecha_programada).toLocaleDateString('es-ES') : '-'}
                  </p>
                </div>
              </div>
              
              {selectedAudit.objetivo && (
                <div>
                  <Label className="text-slate-500">Objetivo</Label>
                  <p>{selectedAudit.objetivo}</p>
                </div>
              )}
              
              {/* Status Actions */}
              {selectedAudit.status !== 'completada' && selectedAudit.status !== 'cancelada' && (
                <div className="p-4 bg-slate-50 rounded-lg">
                  <Label className="text-slate-500 mb-2 block">Acciones</Label>
                  <div className="flex gap-2">
                    {selectedAudit.status === 'programada' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(selectedAudit.id, 'en_proceso')}
                        data-testid="start-audit"
                      >
                        Iniciar Auditoría
                      </Button>
                    )}
                    {selectedAudit.status === 'en_proceso' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedAudit.id, 'completada')}
                          className="bg-green-600 hover:bg-green-700"
                          data-testid="complete-audit"
                        >
                          Completar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowFindingModal(true)}
                          data-testid="add-finding-btn"
                        >
                          <Plus size={16} className="mr-1" />
                          Agregar Hallazgo
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}
              
              {/* Findings Section */}
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-slate-900 font-semibold">
                    Hallazgos ({selectedAudit.hallazgos?.length || 0})
                  </Label>
                </div>
                
                {selectedAudit.hallazgos && selectedAudit.hallazgos.length > 0 ? (
                  <div className="space-y-3">
                    {selectedAudit.hallazgos.map((finding, idx) => (
                      <div key={finding.id || idx} className="p-4 bg-slate-50 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          {getFindingTypeBadge(finding.tipo)}
                          {finding.clausula_iso && (
                            <span className="text-xs text-slate-500 font-mono">
                              Cláusula: {finding.clausula_iso}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700">{finding.descripcion}</p>
                        {finding.evidencia && (
                          <p className="text-xs text-slate-500 mt-2">
                            <strong>Evidencia:</strong> {finding.evidencia}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <FileText size={32} className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">No hay hallazgos registrados</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Finding Modal */}
      <Dialog open={showFindingModal} onOpenChange={setShowFindingModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Agregar Hallazgo</DialogTitle>
            <DialogDescription>
              Registre un hallazgo de la auditoría.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="finding-tipo">Tipo de Hallazgo *</Label>
              <Select 
                value={findingData.tipo} 
                onValueChange={(value) => setFindingData({...findingData, tipo: value})}
              >
                <SelectTrigger data-testid="input-finding-tipo">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no_conformidad">No Conformidad</SelectItem>
                  <SelectItem value="observacion">Observación</SelectItem>
                  <SelectItem value="oportunidad_mejora">Oportunidad de Mejora</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="finding-desc">Descripción *</Label>
              <Textarea
                id="finding-desc"
                value={findingData.descripcion}
                onChange={(e) => setFindingData({...findingData, descripcion: e.target.value})}
                placeholder="Descripción del hallazgo"
                data-testid="input-finding-descripcion"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="finding-clausula">Cláusula ISO</Label>
              <Input
                id="finding-clausula"
                value={findingData.clausula_iso}
                onChange={(e) => setFindingData({...findingData, clausula_iso: e.target.value})}
                placeholder="Ej: 7.1.3"
                data-testid="input-finding-clausula"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="finding-evidencia">Evidencia</Label>
              <Textarea
                id="finding-evidencia"
                value={findingData.evidencia}
                onChange={(e) => setFindingData({...findingData, evidencia: e.target.value})}
                placeholder="Evidencia objetiva del hallazgo"
                data-testid="input-finding-evidencia"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowFindingModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleAddFinding}
              disabled={!findingData.tipo || !findingData.descripcion}
              data-testid="submit-finding"
            >
              Agregar Hallazgo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Audit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Editar Auditoría</DialogTitle>
            <DialogDescription>
              Modifique los datos de la auditoría {selectedAudit?.numero}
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
                  data-testid="edit-audit-titulo"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-tipo">Tipo *</Label>
                  <Select 
                    value={editFormData.tipo} 
                    onValueChange={(value) => setEditFormData({...editFormData, tipo: value})}
                  >
                    <SelectTrigger data-testid="edit-audit-tipo">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {AUDIT_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-proceso">Proceso a Auditar *</Label>
                  <Select 
                    value={editFormData.proceso_auditado} 
                    onValueChange={(val) => setEditFormData({...editFormData, proceso_auditado: val})}
                    required
                  >
                    <SelectTrigger id="edit-proceso" data-testid="edit-audit-proceso">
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
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-fecha">Fecha Programada</Label>
                  <Input
                    id="edit-fecha"
                    type="date"
                    value={editFormData.fecha_programada}
                    onChange={(e) => setEditFormData({...editFormData, fecha_programada: e.target.value})}
                    data-testid="edit-audit-fecha"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Estado</Label>
                  <Select 
                    value={editFormData.status} 
                    onValueChange={(value) => setEditFormData({...editFormData, status: value})}
                  >
                    <SelectTrigger data-testid="edit-audit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="programada">Programada</SelectItem>
                      <SelectItem value="en_proceso">En Proceso</SelectItem>
                      <SelectItem value="completada">Completada</SelectItem>
                      <SelectItem value="cancelada">Cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-objetivo">Objetivo</Label>
                <Textarea
                  id="edit-objetivo"
                  value={editFormData.objetivo}
                  onChange={(e) => setEditFormData({...editFormData, objetivo: e.target.value})}
                  data-testid="edit-audit-objetivo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-alcance">Alcance</Label>
                <Textarea
                  id="edit-alcance"
                  value={editFormData.alcance}
                  onChange={(e) => setEditFormData({...editFormData, alcance: e.target.value})}
                  data-testid="edit-audit-alcance"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-audit">
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Subir Archivo / Reporte</DialogTitle>
            <DialogDescription>
              Adjunte un archivo PDF o documento de Office a la auditoría {selectedAudit?.numero}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="file">Seleccionar archivo (PDF, Word, Excel)</Label>
              <Input
                id="file"
                type="file"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                data-testid="file-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleUploadFile} 
              disabled={!selectedFile || uploadingFile}
              data-testid="confirm-upload"
            >
              {uploadingFile ? 'Subiendo...' : 'Subir Archivo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default AuditsPage;
