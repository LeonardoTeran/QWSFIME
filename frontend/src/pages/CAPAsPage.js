// =============================================================================
// QualityWeb360 - Página de Acciones Correctivas (CAPA)
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  ArrowRight,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useLists from '../hooks/useLists';



const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CAPA_TYPES = [
  { value: 'correctiva', label: 'Correctiva' },
  { value: 'preventiva', label: 'Preventiva' },
  { value: 'mejora', label: 'Mejora' },
];

const CAPA_STATUS = {
  abierto: { label: 'Abierto', color: 'badge-warning', icon: AlertCircle },
  en_proceso: { label: 'En Proceso', color: 'badge-info', icon: Clock },
  verificacion: { label: 'Verificación', color: 'badge-info', icon: Eye },
  cerrado: { label: 'Cerrado', color: 'badge-success', icon: CheckCircle },
  cancelado: { label: 'Cancelado', color: 'badge-gray', icon: XCircle },
};

const PHVA_STEPS = [
  { key: 'planear', label: 'P', fullLabel: 'Planear' },
  { key: 'hacer', label: 'H', fullLabel: 'Hacer' },
  { key: 'verificar', label: 'V', fullLabel: 'Verificar' },
  { key: 'actuar', label: 'A', fullLabel: 'Actuar' },
];

const CAPAsPage = () => {
  const { hasRole, token: authToken } = useAuth();
  const [capas, setCAPAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFiveWhyModal, setShowFiveWhyModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedCAPA, setSelectedCAPA] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: '',
    origen: '',
    area_afectada: ''
  });
  
  const [editFormData, setEditFormData] = useState({
    titulo: '',
    descripcion: '',
    origen: '',
    area_afectada: '',
    acciones_inmediatas: '',
    acciones_correctivas: '',
    fecha_compromiso: ''
  });
  
  const [fiveWhyData, setFiveWhyData] = useState({
    pregunta_1: '¿Por qué ocurrió el problema?',
    respuesta_1: '',
    pregunta_2: '¿Por qué?',
    respuesta_2: '',
    pregunta_3: '¿Por qué?',
    respuesta_3: '',
    pregunta_4: '¿Por qué?',
    respuesta_4: '',
    pregunta_5: '¿Por qué?',
    respuesta_5: '',
    causa_raiz: ''
  });

  const { departmentsList } = useLists();

  useEffect(() => {
    fetchCAPAs();
  }, []);

  const fetchCAPAs = async () => {
    try {
      const response = await axios.get(`${API}/capas`);
      setCAPAs(response.data);
    } catch (error) {
      console.error('Error al cargar CAPAs:', error);
      toast.error('Error al cargar acciones correctivas');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/capas`, formData);
      toast.success('CAPA creada exitosamente');
      setShowCreateModal(false);
      resetForm();
      fetchCAPAs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear CAPA');
    }
  };

  const handleUpdateStatus = async (capaId, newStatus, newCycle) => {
    try {
      await axios.put(`${API}/capas/${capaId}`, {
        status: newStatus,
        ciclo_phva: newCycle
      });
      toast.success('Estado actualizado');
      fetchCAPAs();
      if (selectedCAPA) {
        const updated = await axios.get(`${API}/capas/${capaId}`);
        setSelectedCAPA(updated.data);
      }
    } catch (error) {
      toast.error('Error al actualizar estado');
    }
  };

  const handleDownloadFile = async (capa) => {
    try {
      const response = await axios.get(`${API}/capas/${capa.id}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', capa.archivo_nombre || 'archivo.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Archivo descargado');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al descargar archivo');
    }
  };



  const openUploadModal = (capa) => {
    setSelectedCAPA(capa);
    setShowUploadModal(true);
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedCAPA) return;
    
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    
    try {
      await axios.post(`${API}/capas/${selectedCAPA.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Archivo subido correctamente');
      setShowUploadModal(false);
      setSelectedFile(null);
      fetchCAPAs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (capa) => {
    if (!window.confirm('¿Está seguro de eliminar el archivo adjunto?')) return;
    
    try {
      await axios.delete(`${API}/capas/${capa.id}/file`);
      toast.success('Archivo eliminado');
      fetchCAPAs();
    } catch (error) {
      toast.error('Error al eliminar archivo');
    }
  };

  const handleSaveFiveWhy = async () => {
    if (!selectedCAPA) return;
    
    try {
      await axios.put(`${API}/capas/${selectedCAPA.id}`, {
        five_whys: fiveWhyData
      });
      toast.success('Análisis 5 Por Qués guardado');
      setShowFiveWhyModal(false);
      fetchCAPAs();
      const updated = await axios.get(`${API}/capas/${selectedCAPA.id}`);
      setSelectedCAPA(updated.data);
    } catch (error) {
      toast.error('Error al guardar análisis');
    }
  };

  const handleDelete = async (capaId) => {
    if (!window.confirm('¿Está seguro de eliminar esta CAPA?')) return;
    
    try {
      await axios.delete(`${API}/capas/${capaId}`);
      toast.success('CAPA eliminada');
      fetchCAPAs();
    } catch (error) {
      toast.error('Error al eliminar CAPA');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedCAPA) return;
    
    try {
      await axios.put(`${API}/capas/${selectedCAPA.id}`, editFormData);
      toast.success('CAPA actualizada exitosamente');
      setShowEditModal(false);
      fetchCAPAs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar CAPA');
    }
  };

  const openEditModal = (capa) => {
    setSelectedCAPA(capa);
    setEditFormData({
      titulo: capa.titulo,
      descripcion: capa.descripcion,
      origen: capa.origen,
      area_afectada: capa.area_afectada,
      acciones_inmediatas: capa.acciones_inmediatas || '',
      acciones_correctivas: capa.acciones_correctivas || '',
      fecha_compromiso: capa.fecha_compromiso || ''
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      descripcion: '',
      tipo: '',
      origen: '',
      area_afectada: ''
    });
  };

  const filteredCAPAs = capas.filter(capa => {
    const matchesSearch = capa.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         capa.numero.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || capa.tipo === filterType;
    const matchesStatus = filterStatus === 'all' || capa.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const config = CAPA_STATUS[status] || CAPA_STATUS.abierto;
    const Icon = config.icon;
    return (
      <span className={`badge ${config.color} flex items-center gap-1`}>
        <Icon size={12} />
        {config.label}
      </span>
    );
  };

  const getPHVAIndicator = (currentCycle) => {
    const cycleIndex = PHVA_STEPS.findIndex(s => s.key === currentCycle);
    
    return (
      <div className="phva-indicator">
        {PHVA_STEPS.map((step, idx) => (
          <div
            key={step.key}
            className={`phva-step ${idx < cycleIndex ? 'completed' : ''} ${idx === cycleIndex ? 'active' : ''}`}
            title={step.fullLabel}
          >
            {step.label}
          </div>
        ))}
      </div>
    );
  };

  const openDetailModal = (capa) => {
    setSelectedCAPA(capa);
    if (capa.five_whys) {
      setFiveWhyData(capa.five_whys);
    } else {
      setFiveWhyData({
        pregunta_1: '¿Por qué ocurrió el problema?',
        respuesta_1: '',
        pregunta_2: '¿Por qué?',
        respuesta_2: '',
        pregunta_3: '¿Por qué?',
        respuesta_3: '',
        pregunta_4: '¿Por qué?',
        respuesta_4: '',
        pregunta_5: '¿Por qué?',
        respuesta_5: '',
        causa_raiz: ''
      });
    }
    setShowDetailModal(true);
  };

  return (
    <div className="space-y-6" data-testid="capas-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Acciones Correctivas (CAPA)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Gestión del ciclo PHVA y análisis de causa raíz
          </p>
        </div>
        <Button 
          onClick={() => setShowCreateModal(true)}
          data-testid="create-capa-btn"
        >
          <Plus size={18} className="mr-2" />
          Nueva CAPA
        </Button>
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
                data-testid="search-capas"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-48" data-testid="filter-capa-type">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {CAPA_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-48" data-testid="filter-capa-status">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {Object.entries(CAPA_STATUS).map(([key, val]) => (
                  <SelectItem key={key} value={key}>{val.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* CAPAs Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredCAPAs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <AlertTriangle size={48} className="mb-4 text-slate-300" />
              <p>No se encontraron acciones correctivas</p>
              <Button 
                variant="link" 
                onClick={() => setShowCreateModal(true)}
                className="mt-2"
              >
                Crear primera CAPA
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Ciclo PHVA</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCAPAs.map((capa) => (
                  <TableRow key={capa.id} data-testid={`capa-row-${capa.id}`}>
                    <TableCell className="font-mono text-sm font-medium">
                      {capa.numero}
                    </TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {capa.titulo}
                    </TableCell>
                    <TableCell>
                      <span className={`badge ${
                        capa.tipo === 'correctiva' ? 'badge-error' : 
                        capa.tipo === 'preventiva' ? 'badge-warning' : 'badge-info'
                      }`}>
                        {capa.tipo}
                      </span>
                    </TableCell>
                    <TableCell>{getStatusBadge(capa.status)}</TableCell>
                    <TableCell>{getPHVAIndicator(capa.ciclo_phva)}</TableCell>
                    <TableCell>{capa.area_afectada}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDetailModal(capa)}
                          data-testid={`view-capa-${capa.id}`}
                          title="Ver detalle"
                        >
                          <Eye size={16} />
                        </Button>
                        
                        {capa.archivo_url ? (
                          <>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadFile(capa)}
                              className="text-green-600 hover:text-green-700"
                              title="Descargar archivo"
                              data-testid={`download-capa-${capa.id}`}
                            >
                              <Download size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteFile(capa)}
                              className="text-red-500 hover:text-red-600"
                              title="Eliminar archivo"
                              data-testid={`delete-file-capa-${capa.id}`}
                            >
                              <FileX size={16} />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openUploadModal(capa)}
                            className="text-blue-600 hover:text-blue-700"
                            title="Subir evidencia/archivo"
                            data-testid={`upload-capa-${capa.id}`}
                          >
                            <Upload size={16} />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(capa)}
                          className="text-blue-600 hover:text-blue-700"
                          title="Editar"
                          data-testid={`edit-capa-${capa.id}`}
                        >
                          <Edit size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(capa.id)}
                          className="text-red-600 hover:text-red-700"
                          title="Eliminar CAPA"
                          data-testid={`delete-capa-${capa.id}`}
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

      {/* Create CAPA Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nueva Acción Correctiva</DialogTitle>
            <DialogDescription>
              Registre una nueva CAPA para iniciar el ciclo de mejora.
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
                  placeholder="Descripción breve del problema"
                  required
                  data-testid="input-capa-titulo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="tipo">Tipo *</Label>
                <Select 
                  value={formData.tipo} 
                  onValueChange={(value) => setFormData({...formData, tipo: value})}
                >
                  <SelectTrigger data-testid="input-capa-tipo">
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {CAPA_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción *</Label>
                <Textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                  placeholder="Detalle del problema identificado"
                  required
                  data-testid="input-capa-descripcion"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="origen">Origen *</Label>
                  <Input
                    id="origen"
                    value={formData.origen}
                    onChange={(e) => setFormData({...formData, origen: e.target.value})}
                    placeholder="Ej: Auditoría interna"
                    required
                    data-testid="input-capa-origen"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="area">Área Afectada *</Label>
                  <Select 
                    value={formData.area_afectada} 
                    onValueChange={(val) => setFormData({...formData, area_afectada: val})}
                    required
                  >
                    <SelectTrigger id="area" data-testid="input-capa-area">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentsList.map(d => (
                        <SelectItem key={d.id} value={d.nombre}>{d.nombre}</SelectItem>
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
              <Button type="submit" data-testid="submit-capa">
                Crear CAPA
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail CAPA Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalle CAPA: {selectedCAPA?.numero}</DialogTitle>
          </DialogHeader>
          {selectedCAPA && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="info">Información</TabsTrigger>
                <TabsTrigger value="fivewhys">5 Por Qués</TabsTrigger>
                <TabsTrigger value="actions">Acciones</TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-500">Número</Label>
                    <p className="font-mono font-medium">{selectedCAPA.numero}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500">Tipo</Label>
                    <p className="capitalize">{selectedCAPA.tipo}</p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-slate-500">Título</Label>
                  <p className="font-medium">{selectedCAPA.titulo}</p>
                </div>
                
                <div>
                  <Label className="text-slate-500">Descripción</Label>
                  <p>{selectedCAPA.descripcion}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-500">Origen</Label>
                    <p>{selectedCAPA.origen}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500">Área Afectada</Label>
                    <p>{selectedCAPA.area_afectada}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-500">Estado</Label>
                    <div className="mt-1">{getStatusBadge(selectedCAPA.status)}</div>
                  </div>
                  <div>
                    <Label className="text-slate-500">Ciclo PHVA</Label>
                    <div className="mt-1">{getPHVAIndicator(selectedCAPA.ciclo_phva)}</div>
                  </div>
                </div>
                
                <div className="pt-4 border-t">
                  <Label className="text-slate-500 mb-2 block">Avanzar Ciclo PHVA</Label>
                  <div className="flex gap-2">
                    {PHVA_STEPS.map((step, idx) => {
                      const currentIdx = PHVA_STEPS.findIndex(s => s.key === selectedCAPA.ciclo_phva);
                      const isNext = idx === currentIdx + 1;
                      const statusMap = ['abierto', 'en_proceso', 'verificacion', 'cerrado'];
                      
                      return isNext && (
                        <Button
                          key={step.key}
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedCAPA.id, statusMap[idx], step.key)}
                          data-testid={`advance-to-${step.key}`}
                        >
                          Avanzar a {step.fullLabel}
                          <ArrowRight size={14} className="ml-1" />
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="fivewhys" className="space-y-4 mt-4">
                <div className="bg-slate-50 p-4 rounded-lg">
                  <h4 className="font-medium text-slate-900 mb-4">Análisis de Causa Raíz - 5 Por Qués</h4>
                  
                  {[1, 2, 3, 4, 5].map((num) => (
                    <div key={num} className="mb-4">
                      <Label className="text-slate-600 text-sm">
                        {num}. {fiveWhyData[`pregunta_${num}`]}
                      </Label>
                      <Textarea
                        value={fiveWhyData[`respuesta_${num}`]}
                        onChange={(e) => setFiveWhyData({
                          ...fiveWhyData, 
                          [`respuesta_${num}`]: e.target.value
                        })}
                        placeholder="Escriba la respuesta..."
                        className="mt-1"
                        rows={2}
                        data-testid={`fivewhy-${num}`}
                      />
                    </div>
                  ))}
                  
                  <div className="mt-6 pt-4 border-t border-slate-200">
                    <Label className="text-slate-900 font-medium">Causa Raíz Identificada</Label>
                    <Textarea
                      value={fiveWhyData.causa_raiz}
                      onChange={(e) => setFiveWhyData({...fiveWhyData, causa_raiz: e.target.value})}
                      placeholder="Conclusión del análisis de causa raíz..."
                      className="mt-2"
                      rows={3}
                      data-testid="causa-raiz"
                    />
                  </div>
                  
                  <Button 
                    onClick={handleSaveFiveWhy}
                    className="mt-4"
                    data-testid="save-fivewhy"
                  >
                    Guardar Análisis
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="actions" className="space-y-4 mt-4">
                <div>
                  <Label className="text-slate-500">Acciones Inmediatas</Label>
                  <p>{selectedCAPA.acciones_inmediatas || 'Sin definir'}</p>
                </div>
                
                <div>
                  <Label className="text-slate-500">Acciones Correctivas</Label>
                  <p>{selectedCAPA.acciones_correctivas || 'Sin definir'}</p>
                </div>
                
                {selectedCAPA.fecha_compromiso && (
                  <div>
                    <Label className="text-slate-500">Fecha Compromiso</Label>
                    <p>{new Date(selectedCAPA.fecha_compromiso).toLocaleDateString('es-ES')}</p>
                  </div>
                )}
                
                {selectedCAPA.verificacion_eficacia && (
                  <div>
                    <Label className="text-slate-500">Verificación de Eficacia</Label>
                    <p>{selectedCAPA.verificacion_eficacia}</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit CAPA Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Editar CAPA</DialogTitle>
            <DialogDescription>
              Modifique los datos de la acción correctiva {selectedCAPA?.numero}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-capa-titulo">Título *</Label>
                <Input
                  id="edit-capa-titulo"
                  value={editFormData.titulo}
                  onChange={(e) => setEditFormData({...editFormData, titulo: e.target.value})}
                  required
                  data-testid="edit-capa-titulo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-capa-descripcion">Descripción *</Label>
                <Textarea
                  id="edit-capa-descripcion"
                  value={editFormData.descripcion}
                  onChange={(e) => setEditFormData({...editFormData, descripcion: e.target.value})}
                  required
                  data-testid="edit-capa-descripcion"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-capa-origen">Origen</Label>
                  <Input
                    id="edit-capa-origen"
                    value={editFormData.origen}
                    onChange={(e) => setEditFormData({...editFormData, origen: e.target.value})}
                    data-testid="edit-capa-origen"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-capa-area">Área Afectada</Label>
                  <Select 
                    value={editFormData.area_afectada} 
                    onValueChange={(val) => setEditFormData({...editFormData, area_afectada: val})}
                  >
                    <SelectTrigger id="edit-capa-area" data-testid="edit-capa-area">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentsList.map(d => (
                        <SelectItem key={d.id} value={d.nombre}>{d.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-capa-inmediatas">Acciones Inmediatas</Label>
                <Textarea
                  id="edit-capa-inmediatas"
                  value={editFormData.acciones_inmediatas}
                  onChange={(e) => setEditFormData({...editFormData, acciones_inmediatas: e.target.value})}
                  placeholder="Acciones tomadas de inmediato..."
                  data-testid="edit-capa-inmediatas"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-capa-correctivas">Acciones Correctivas</Label>
                <Textarea
                  id="edit-capa-correctivas"
                  value={editFormData.acciones_correctivas}
                  onChange={(e) => setEditFormData({...editFormData, acciones_correctivas: e.target.value})}
                  placeholder="Acciones para eliminar la causa raíz..."
                  data-testid="edit-capa-correctivas"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-capa-fecha">Fecha Compromiso</Label>
                <Input
                  id="edit-capa-fecha"
                  type="date"
                  value={editFormData.fecha_compromiso}
                  onChange={(e) => setEditFormData({...editFormData, fecha_compromiso: e.target.value})}
                  data-testid="edit-capa-fecha"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-capa">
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
            <DialogTitle>Subir Archivo / Evidencia</DialogTitle>
            <DialogDescription>
              Adjunte un archivo PDF o documento de Office a la CAPA {selectedCAPA?.numero}.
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

export default CAPAsPage;
