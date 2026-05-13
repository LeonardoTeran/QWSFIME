// =============================================================================
// QualityWeb360 - Página de Gestión de Riesgos
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Shield,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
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
import { Slider } from '../components/ui/slider';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useLists from '../hooks/useLists';


const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const RISK_TYPES = [
  { value: 'riesgo', label: 'Riesgo', icon: TrendingDown },
  { value: 'oportunidad', label: 'Oportunidad', icon: TrendingUp },
];

const RISK_LEVELS = {
  bajo: { label: 'Bajo', color: 'bg-green-500', textColor: 'text-green-700', bgLight: 'bg-green-100' },
  medio: { label: 'Medio', color: 'bg-yellow-500', textColor: 'text-yellow-700', bgLight: 'bg-yellow-100' },
  alto: { label: 'Alto', color: 'bg-orange-500', textColor: 'text-orange-700', bgLight: 'bg-orange-100' },
  critico: { label: 'Crítico', color: 'bg-red-500', textColor: 'text-red-700', bgLight: 'bg-red-100' },
};

const RisksPage = () => {
  const { hasRole, token: authToken } = useAuth();
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'riesgo',
    proceso: '',
    probabilidad: 3,
    impacto: 3,
    controles_existentes: ''
  });

  const [editFormData, setEditFormData] = useState({
    titulo: '',
    descripcion: '',
    proceso: '',
    probabilidad: 3,
    impacto: 3,
    controles_existentes: '',
    acciones_mitigacion: ''
  });
  const { processesList } = useLists();

  useEffect(() => {
    fetchRisks();
  }, []);

  const fetchRisks = async () => {
    try {
      const response = await axios.get(`${API}/risks`);
      setRisks(response.data);
    } catch (error) {
      console.error('Error al cargar riesgos:', error);
      toast.error('Error al cargar riesgos');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (risk) => {
    try {
      const response = await axios.get(`${API}/risks/${risk.id}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', risk.archivo_nombre || 'archivo.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Archivo descargado');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al descargar archivo');
    }
  };



  const openUploadModal = (risk) => {
    setSelectedRisk(risk);
    setShowUploadModal(true);
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedRisk) return;
    
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    
    try {
      await axios.post(`${API}/risks/${selectedRisk.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Archivo subido correctamente');
      setShowUploadModal(false);
      setSelectedFile(null);
      fetchRisks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (risk) => {
    if (!window.confirm('¿Está seguro de eliminar el archivo adjunto?')) return;
    
    try {
      await axios.delete(`${API}/risks/${risk.id}/file`);
      toast.success('Archivo eliminado');
      fetchRisks();
    } catch (error) {
      toast.error('Error al eliminar archivo');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/risks`, formData);
      toast.success('Riesgo registrado exitosamente');
      setShowCreateModal(false);
      resetForm();
      fetchRisks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear riesgo');
    }
  };

  const handleDelete = async (riskId) => {
    if (!window.confirm('¿Está seguro de eliminar este riesgo?')) return;
    
    try {
      await axios.delete(`${API}/risks/${riskId}`);
      toast.success('Riesgo eliminado');
      fetchRisks();
    } catch (error) {
      toast.error('Error al eliminar riesgo');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedRisk) return;
    
    try {
      await axios.put(`${API}/risks/${selectedRisk.id}`, editFormData);
      toast.success('Riesgo actualizado exitosamente');
      setShowEditModal(false);
      fetchRisks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar riesgo');
    }
  };

  const openEditModal = (risk) => {
    setSelectedRisk(risk);
    setEditFormData({
      titulo: risk.titulo,
      descripcion: risk.descripcion,
      proceso: risk.proceso,
      probabilidad: risk.probabilidad,
      impacto: risk.impacto,
      controles_existentes: risk.controles_existentes || '',
      acciones_mitigacion: risk.acciones_mitigacion || ''
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      descripcion: '',
      tipo: 'riesgo',
      proceso: '',
      probabilidad: 3,
      impacto: 3,
      controles_existentes: ''
    });
  };

  const calculateRiskValue = (prob, imp) => prob * imp;
  
  const getRiskLevel = (value) => {
    if (value <= 4) return 'bajo';
    if (value <= 9) return 'medio';
    if (value <= 16) return 'alto';
    return 'critico';
  };

  const filteredRisks = risks.filter(risk => {
    const matchesSearch = risk.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         risk.codigo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || risk.tipo === filterType;
    const matchesLevel = filterLevel === 'all' || risk.nivel === filterLevel;
    return matchesSearch && matchesType && matchesLevel;
  });

  const getLevelBadge = (level) => {
    const config = RISK_LEVELS[level] || RISK_LEVELS.medio;
    return (
      <span className={`badge ${config.bgLight} ${config.textColor}`}>
        {config.label}
      </span>
    );
  };

  // Matriz de riesgos visual
  const RiskMatrix = () => {
    const matrix = [];
    for (let prob = 5; prob >= 1; prob--) {
      const row = [];
      for (let imp = 1; imp <= 5; imp++) {
        const value = prob * imp;
        const level = getRiskLevel(value);
        const config = RISK_LEVELS[level];
        const risksInCell = risks.filter(r => r.probabilidad === prob && r.impacto === imp);
        
        row.push(
          <div
            key={`${prob}-${imp}`}
            className={`risk-cell ${config.color} relative cursor-pointer hover:opacity-80 transition-opacity`}
            title={`Probabilidad: ${prob}, Impacto: ${imp}\nValor: ${value}\n${risksInCell.length} riesgo(s)`}
          >
            {risksInCell.length > 0 && (
              <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-lg">
                {risksInCell.length}
              </span>
            )}
          </div>
        );
      }
      matrix.push(row);
    }
    return matrix;
  };

  return (
    <div className="space-y-6" data-testid="risks-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Gestión de Riesgos y Oportunidades
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Matriz de riesgos según ISO 9001:2015
          </p>
        </div>
        {hasRole(['admin', 'auditor']) && (
          <Button 
            onClick={() => setShowCreateModal(true)}
            data-testid="create-risk-btn"
          >
            <Plus size={18} className="mr-2" />
            Nuevo Riesgo
          </Button>
        )}
      </div>

      {/* Risk Matrix Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Matriz de Riesgos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex">
              {/* Y-axis label */}
              <div className="flex flex-col justify-center items-center mr-2">
                <span className="text-xs text-slate-500 writing-mode-vertical transform -rotate-180" 
                      style={{ writingMode: 'vertical-rl' }}>
                  Probabilidad
                </span>
              </div>
              
              <div className="flex-1">
                {/* Y-axis values */}
                <div className="flex">
                  <div className="flex flex-col justify-around mr-2 text-xs text-slate-500">
                    {[5, 4, 3, 2, 1].map(n => (
                      <span key={n} className="h-10 flex items-center">{n}</span>
                    ))}
                  </div>
                  
                  {/* Matrix */}
                  <div className="flex-1">
                    <div className="risk-matrix" data-testid="risk-matrix">
                      {RiskMatrix()}
                    </div>
                    
                    {/* X-axis values */}
                    <div className="flex justify-around mt-2 text-xs text-slate-500">
                      {[1, 2, 3, 4, 5].map(n => (
                        <span key={n}>{n}</span>
                      ))}
                    </div>
                    <div className="text-center text-xs text-slate-500 mt-1">Impacto</div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Legend */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2">Leyenda:</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(RISK_LEVELS).map(([key, val]) => (
                  <div key={key} className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded ${val.color}`}></div>
                    <span className="text-xs text-slate-600">{val.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risks List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Lista de Riesgos</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="flex-1 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Buscar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="search-risks"
                />
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full md:w-36" data-testid="filter-risk-type">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="riesgo">Riesgos</SelectItem>
                  <SelectItem value="oportunidad">Oportunidades</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterLevel} onValueChange={setFilterLevel}>
                <SelectTrigger className="w-full md:w-36" data-testid="filter-risk-level">
                  <SelectValue placeholder="Nivel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {Object.entries(RISK_LEVELS).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredRisks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                <Shield size={48} className="mb-4 text-slate-300" />
                <p>No se encontraron riesgos</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Nivel</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRisks.map((risk) => (
                      <TableRow key={risk.id} data-testid={`risk-row-${risk.id}`}>
                        <TableCell className="font-mono text-sm">{risk.codigo}</TableCell>
                        <TableCell className="font-medium max-w-[200px] truncate">
                          {risk.titulo}
                        </TableCell>
                        <TableCell>
                          <span className={`badge ${risk.tipo === 'riesgo' ? 'badge-error' : 'badge-success'}`}>
                            {risk.tipo === 'riesgo' ? 'Riesgo' : 'Oportunidad'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono font-medium">
                            {risk.probabilidad} × {risk.impacto} = {risk.valor_riesgo}
                          </span>
                        </TableCell>
                        <TableCell>{getLevelBadge(risk.nivel)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedRisk(risk);
                                setShowDetailModal(true);
                              }}
                              data-testid={`view-risk-${risk.id}`}
                              title="Ver detalle"
                            >
                              <Eye size={16} />
                            </Button>

                            {risk.archivo_url ? (
                              <>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadFile(risk)}
                                  className="text-green-600 hover:text-green-700"
                                  title="Descargar archivo"
                                  data-testid={`download-risk-${risk.id}`}
                                >
                                  <Download size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteFile(risk)}
                                  className="text-red-500 hover:text-red-600"
                                  title="Eliminar archivo"
                                  data-testid={`delete-file-risk-${risk.id}`}
                                >
                                  <FileX size={16} />
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openUploadModal(risk)}
                                className="text-blue-600 hover:text-blue-700"
                                title="Subir evidencia/archivo"
                                data-testid={`upload-risk-${risk.id}`}
                              >
                                <Upload size={16} />
                              </Button>
                            )}

                            {hasRole(['admin', 'auditor']) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditModal(risk)}
                                className="text-blue-600 hover:text-blue-700"
                                title="Editar"
                                data-testid={`edit-risk-${risk.id}`}
                              >
                                <Edit size={16} />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(risk.id)}
                              className="text-red-600 hover:text-red-700"
                              title="Eliminar Riesgo"
                              data-testid={`delete-risk-${risk.id}`}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Risk Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Nuevo Riesgo u Oportunidad</DialogTitle>
            <DialogDescription>
              Registre un nuevo elemento en la matriz de riesgos.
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
                  placeholder="Descripción breve del riesgo"
                  required
                  data-testid="input-risk-titulo"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo *</Label>
                  <Select 
                    value={formData.tipo} 
                    onValueChange={(value) => setFormData({...formData, tipo: value})}
                  >
                    <SelectTrigger data-testid="input-risk-tipo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RISK_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proceso">Proceso *</Label>
                  <Select 
                    value={formData.proceso} 
                    onValueChange={(val) => setFormData({...formData, proceso: val})}
                    required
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
              
              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción *</Label>
                <Textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                  placeholder="Detalle del riesgo u oportunidad"
                  required
                  data-testid="input-risk-descripcion"
                />
              </div>
              
              {/* Probability Slider */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label>Probabilidad</Label>
                  <span className="text-sm font-medium text-blue-600">{formData.probabilidad}</span>
                </div>
                <Slider
                  value={[formData.probabilidad]}
                  onValueChange={([value]) => setFormData({...formData, probabilidad: value})}
                  min={1}
                  max={5}
                  step={1}
                  data-testid="slider-probabilidad"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Muy baja</span>
                  <span>Muy alta</span>
                </div>
              </div>
              
              {/* Impact Slider */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label>Impacto</Label>
                  <span className="text-sm font-medium text-blue-600">{formData.impacto}</span>
                </div>
                <Slider
                  value={[formData.impacto]}
                  onValueChange={([value]) => setFormData({...formData, impacto: value})}
                  min={1}
                  max={5}
                  step={1}
                  data-testid="slider-impacto"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Insignificante</span>
                  <span>Catastrófico</span>
                </div>
              </div>
              
              {/* Risk Preview */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Valor del Riesgo:</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-lg">
                      {calculateRiskValue(formData.probabilidad, formData.impacto)}
                    </span>
                    {getLevelBadge(getRiskLevel(calculateRiskValue(formData.probabilidad, formData.impacto)))}
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="controles">Controles Existentes</Label>
                <Textarea
                  id="controles"
                  value={formData.controles_existentes}
                  onChange={(e) => setFormData({...formData, controles_existentes: e.target.value})}
                  placeholder="Describa los controles actuales para este riesgo"
                  data-testid="input-risk-controles"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-risk">
                Crear Riesgo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Risk Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Detalle del Riesgo</DialogTitle>
          </DialogHeader>
          {selectedRisk && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Código</Label>
                  <p className="font-mono font-medium">{selectedRisk.codigo}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Tipo</Label>
                  <p className="capitalize">{selectedRisk.tipo}</p>
                </div>
              </div>
              
              <div>
                <Label className="text-slate-500">Título</Label>
                <p className="font-medium">{selectedRisk.titulo}</p>
              </div>
              
              <div>
                <Label className="text-slate-500">Descripción</Label>
                <p>{selectedRisk.descripcion}</p>
              </div>
              
              <div>
                <Label className="text-slate-500">Proceso</Label>
                <p>{selectedRisk.proceso}</p>
              </div>
              
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-slate-500">Probabilidad</p>
                    <p className="text-2xl font-bold text-slate-900">{selectedRisk.probabilidad}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Impacto</p>
                    <p className="text-2xl font-bold text-slate-900">{selectedRisk.impacto}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Valor</p>
                    <p className="text-2xl font-bold text-slate-900">{selectedRisk.valor_riesgo}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200 flex justify-center">
                  {getLevelBadge(selectedRisk.nivel)}
                </div>
              </div>
              
              {selectedRisk.controles_existentes && (
                <div>
                  <Label className="text-slate-500">Controles Existentes</Label>
                  <p>{selectedRisk.controles_existentes}</p>
                </div>
              )}
              
              {selectedRisk.acciones_mitigacion && (
                <div>
                  <Label className="text-slate-500">Acciones de Mitigación</Label>
                  <p>{selectedRisk.acciones_mitigacion}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Risk Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Editar Riesgo</DialogTitle>
            <DialogDescription>
              Modifique los datos del riesgo {selectedRisk?.codigo}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-risk-titulo">Título *</Label>
                <Input
                  id="edit-risk-titulo"
                  value={editFormData.titulo}
                  onChange={(e) => setEditFormData({...editFormData, titulo: e.target.value})}
                  required
                  data-testid="edit-risk-titulo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-risk-descripcion">Descripción *</Label>
                <Textarea
                  id="edit-risk-descripcion"
                  value={editFormData.descripcion}
                  onChange={(e) => setEditFormData({...editFormData, descripcion: e.target.value})}
                  required
                  data-testid="edit-risk-descripcion"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-risk-proceso">Proceso</Label>
                <Select 
                  value={editFormData.proceso} 
                  onValueChange={(val) => setEditFormData({...editFormData, proceso: val})}
                >
                  <SelectTrigger id="edit-risk-proceso">
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    {processesList.map(p => (
                      <SelectItem key={p.id} value={p.nombre}>{p.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label>Probabilidad</Label>
                  <span className="text-sm font-medium text-blue-600">{editFormData.probabilidad}</span>
                </div>
                <Slider
                  value={[editFormData.probabilidad]}
                  onValueChange={([value]) => setEditFormData({...editFormData, probabilidad: value})}
                  min={1}
                  max={5}
                  step={1}
                  data-testid="edit-slider-probabilidad"
                />
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label>Impacto</Label>
                  <span className="text-sm font-medium text-blue-600">{editFormData.impacto}</span>
                </div>
                <Slider
                  value={[editFormData.impacto]}
                  onValueChange={([value]) => setEditFormData({...editFormData, impacto: value})}
                  min={1}
                  max={5}
                  step={1}
                  data-testid="edit-slider-impacto"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-risk-controles">Controles Existentes</Label>
                <Textarea
                  id="edit-risk-controles"
                  value={editFormData.controles_existentes}
                  onChange={(e) => setEditFormData({...editFormData, controles_existentes: e.target.value})}
                  data-testid="edit-risk-controles"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-risk-mitigacion">Acciones de Mitigación</Label>
                <Textarea
                  id="edit-risk-mitigacion"
                  value={editFormData.acciones_mitigacion}
                  onChange={(e) => setEditFormData({...editFormData, acciones_mitigacion: e.target.value})}
                  data-testid="edit-risk-mitigacion"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-risk">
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
              Adjunte un archivo PDF o documento de Office al riesgo {selectedRisk?.codigo}.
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

export default RisksPage;
