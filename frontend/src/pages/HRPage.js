// =============================================================================
// QualityWeb360 - Página de Recursos Humanos
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Users,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  FileText,
  UserPlus,
  Star,
  CheckCircle,
  Clock,
  XCircle,
  Briefcase,
  Upload,
  Download,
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
import { Slider } from '../components/ui/slider';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import useLists from '../hooks/useLists';


const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const REQUISITION_STATUS = {
  pendiente: { label: 'Pendiente', color: 'badge-warning', icon: Clock },
  aprobada: { label: 'Aprobada', color: 'badge-success', icon: CheckCircle },
  en_proceso: { label: 'En Proceso', color: 'badge-info', icon: Clock },
  cubierta: { label: 'Cubierta', color: 'badge-success', icon: CheckCircle },
  cancelada: { label: 'Cancelada', color: 'badge-gray', icon: XCircle },
};

const EVALUATION_TYPES = [
  { value: 'autoevaluacion', label: 'Autoevaluación' },
  { value: 'jefe_directo', label: 'Jefe Directo' },
  { value: 'pares', label: 'Pares' },
  { value: 'subordinados', label: 'Subordinados' },
];

const HRPage = () => {
  const { hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('requisitions');
  
  // Requisitions state
  const [requisitions, setRequisitions] = useState([]);
  const [loadingReq, setLoadingReq] = useState(true);
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqFormData, setReqFormData] = useState({
    puesto: '',
    departamento: '',
    cantidad: 1,
    tipo_contrato: '',
    justificacion: '',
    perfil_requerido: '',
    salario_estimado: '',
    fecha_requerida: ''
  });
  
  // Edit Requisition state
  const [showEditReqModal, setShowEditReqModal] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [editReqFormData, setEditReqFormData] = useState({
    puesto: '',
    departamento: '',
    cantidad: 1,
    tipo_contrato: '',
    justificacion: '',
    perfil_requerido: '',
    salario_estimado: '',
    fecha_requerida: '',
    status: ''
  });
  const { departmentsList } = useLists();
  
  // Evaluations state
  const [evaluations, setEvaluations] = useState([]);
  const [loadingEval, setLoadingEval] = useState(true);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [showEvalDetailModal, setShowEvalDetailModal] = useState(false);
  const [selectedEval, setSelectedEval] = useState(null);
  const [users, setUsers] = useState([]);
  const [evalFormData, setEvalFormData] = useState({
    tipo: ''
  });

  // Upload state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [entityType, setEntityType] = useState(''); // 'requisitions' or 'evaluations'

  useEffect(() => {
    fetchRequisitions();
    fetchEvaluations();
    fetchUsers();
  }, []);

  const fetchRequisitions = async () => {
    try {
      const response = await axios.get(`${API}/requisitions`);
      setRequisitions(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoadingReq(false);
    }
  };

  const fetchEvaluations = async () => {
    try {
      const response = await axios.get(`${API}/evaluations`);
      setEvaluations(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoadingEval(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCreateRequisition = async (e) => {
    e.preventDefault();
    try {
      const dataToSend = {
        ...reqFormData,
        cantidad: parseInt(reqFormData.cantidad),
        salario_estimado: reqFormData.salario_estimado ? parseFloat(reqFormData.salario_estimado) : null
      };
      await axios.post(`${API}/requisitions`, dataToSend);
      toast.success('Requisición creada exitosamente');
      setShowReqModal(false);
      setReqFormData({
        puesto: '', departamento: '', cantidad: 1, tipo_contrato: '',
        justificacion: '', perfil_requerido: '', salario_estimado: '', fecha_requerida: ''
      });
      fetchRequisitions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear requisición');
    }
  };

  const handleApproveRequisition = async (reqId, approve) => {
    try {
      await axios.put(`${API}/requisitions/${reqId}`, {
        status: approve ? 'aprobada' : 'cancelada'
      });
      toast.success(approve ? 'Requisición aprobada' : 'Requisición cancelada');
      fetchRequisitions();
    } catch (error) {
      toast.error('Error al actualizar requisición');
    }
  };

  const openEditReqModal = (req) => {
    setSelectedReq(req);
    setEditReqFormData({
      puesto: req.puesto || '',
      departamento: req.departamento || '',
      cantidad: req.cantidad || 1,
      tipo_contrato: req.tipo_contrato || '',
      justificacion: req.justificacion || '',
      perfil_requerido: req.perfil_requerido || '',
      salario_estimado: req.salario_estimado || '',
      fecha_requerida: req.fecha_requerida || '',
      status: req.status || ''
    });
    setShowEditReqModal(true);
  };

  const handleEditRequisition = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;
    
    try {
      const dataToSend = {
        puesto: editReqFormData.puesto,
        departamento: editReqFormData.departamento,
        cantidad: parseInt(editReqFormData.cantidad),
        tipo_contrato: editReqFormData.tipo_contrato,
        justificacion: editReqFormData.justificacion,
        perfil_requerido: editReqFormData.perfil_requerido,
        salario_estimado: editReqFormData.salario_estimado ? parseFloat(editReqFormData.salario_estimado) : null,
        fecha_requerida: editReqFormData.fecha_requerida,
        status: editReqFormData.status
      };
      await axios.put(`${API}/requisitions/${selectedReq.id}`, dataToSend);
      toast.success('Requisición actualizada exitosamente');
      setShowEditReqModal(false);
      fetchRequisitions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar requisición');
    }
  };

  const handleCreateEvaluation = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/evaluations`, evalFormData);
      toast.success('Evaluación creada exitosamente');
      setShowEvalModal(false);
      setEvalFormData({ empleado_id: '', periodo: '', tipo: '' });
      fetchEvaluations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear evaluación');
    }
  };

  const handleUpdateEvalCriteria = async (criterioIndex, calificacion) => {
    if (!selectedEval) return;
    
    const updatedCriterios = [...selectedEval.criterios];
    updatedCriterios[criterioIndex].calificacion = calificacion;
    
    try {
      const response = await axios.put(`${API}/evaluations/${selectedEval.id}`, {
        criterios: updatedCriterios
      });
      setSelectedEval(response.data);
      toast.success('Calificación guardada');
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  const handleDownloadFile = async (entity, type) => {
    try {
      const response = await axios.get(`${API}/${type}/${entity.id}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', entity.archivo_nombre || 'archivo.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Archivo descargado');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al descargar archivo');
    }
  };

  const handleDeleteFile = async (entity, type) => {
    if (!window.confirm('¿Está seguro de eliminar el archivo adjunto?')) return;
    try {
      await axios.delete(`${API}/${type}/${entity.id}/file`);
      toast.success('Archivo eliminado');
      if (type === 'requisitions') fetchRequisitions();
      else fetchEvaluations();
    } catch (error) {
      toast.error('Error al eliminar archivo');
    }
  };

  const openUploadModal = (entity, type) => {
    setSelectedEntity(entity);
    setEntityType(type);
    setShowUploadModal(true);
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedEntity) return;
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      await axios.post(`${API}/${entityType}/${selectedEntity.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Archivo subido correctamente');
      setShowUploadModal(false);
      setSelectedFile(null);
      if (entityType === 'requisitions') fetchRequisitions();
      else fetchEvaluations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteRequisition = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta requisición?')) return;
    try {
      await axios.delete(`${API}/requisitions/${id}`);
      toast.success('Requisición eliminada');
      fetchRequisitions();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleDeleteEvaluation = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta evaluación?')) return;
    try {
      await axios.delete(`${API}/evaluations/${id}`);
      toast.success('Evaluación eliminada');
      fetchEvaluations();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const getStatusBadge = (status) => {
    const config = REQUISITION_STATUS[status] || REQUISITION_STATUS.pendiente;
    const Icon = config.icon;
    return (
      <span className={`badge ${config.color} flex items-center gap-1`}>
        <Icon size={12} />
        {config.label}
      </span>
    );
  };

  const getUserName = (userId) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.nombre} ${user.apellido}` : 'Sin asignar';
  };

  return (
    <div className="space-y-6" data-testid="hr-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Recursos Humanos
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Requisiciones de personal y evaluaciones de desempeño 360°
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="requisitions" className="flex items-center gap-2">
            <Briefcase size={16} />
            Requisiciones
          </TabsTrigger>
          <TabsTrigger value="evaluations" className="flex items-center gap-2">
            <Star size={16} />
            Evaluaciones 360°
          </TabsTrigger>
        </TabsList>

        {/* Requisiciones Tab */}
        <TabsContent value="requisitions" className="mt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Requisiciones de Personal</h3>
            <Button onClick={() => setShowReqModal(true)} data-testid="create-requisition-btn">
              <Plus size={18} className="mr-2" />
              Nueva Requisición
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {loadingReq ? (
                <div className="flex items-center justify-center h-48">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : requisitions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <UserPlus size={48} className="mb-4 text-slate-300" />
                  <p>No hay requisiciones registradas</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Puesto</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>Cantidad</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requisitions.map((req) => (
                      <TableRow key={req.id} data-testid={`req-row-${req.id}`}>
                        <TableCell className="font-mono text-sm">{req.numero}</TableCell>
                        <TableCell className="font-medium">{req.puesto}</TableCell>
                        <TableCell>{req.departamento}</TableCell>
                        <TableCell>{req.cantidad}</TableCell>
                        <TableCell className="capitalize">{req.tipo_contrato}</TableCell>
                        <TableCell>{getStatusBadge(req.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {req.archivo_url ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadFile(req, 'requisitions')}
                                  className="text-green-600 hover:text-green-700"
                                  title="Descargar archivo"
                                >
                                  <Download size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteFile(req, 'requisitions')}
                                  className="text-red-500 hover:text-red-600"
                                  title="Eliminar archivo"
                                >
                                  <FileX size={16} />
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openUploadModal(req, 'requisitions')}
                                className="text-blue-600 hover:text-blue-700"
                                title="Subir archivo"
                              >
                                <Upload size={16} />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditReqModal(req)}
                              className="text-blue-600 hover:text-blue-700"
                              data-testid={`edit-req-${req.id}`}
                            >
                              <Edit size={16} />
                            </Button>
                            {req.status === 'pendiente' && hasRole(['admin', 'rh']) && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleApproveRequisition(req.id, true)}
                                  className="text-green-600 hover:text-green-700"
                                  data-testid={`approve-req-${req.id}`}
                                >
                                  <CheckCircle size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleApproveRequisition(req.id, false)}
                                  className="text-red-600 hover:text-red-700"
                                  data-testid={`reject-req-${req.id}`}
                                >
                                  <XCircle size={16} />
                                </Button>
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteRequisition(req.id)}
                              className="text-red-600 hover:text-red-700"
                              title="Eliminar registro"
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
        </TabsContent>

        {/* Evaluaciones Tab */}
        <TabsContent value="evaluations" className="mt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Evaluaciones de Desempeño 360°</h3>
            {hasRole(['admin', 'rh']) && (
              <Button onClick={() => setShowEvalModal(true)} data-testid="create-evaluation-btn">
                <Plus size={18} className="mr-2" />
                Nueva Evaluación
              </Button>
            )}
          </div>

          <Card>
            <CardContent className="p-0">
              {loadingEval ? (
                <div className="flex items-center justify-center h-48">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : evaluations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <Star size={48} className="mb-4 text-slate-300" />
                  <p>No hay evaluaciones registradas</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Empleado</TableHead>
                      <TableHead>Período</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Puntuación</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {evaluations.map((evaluation) => (
                      <TableRow key={evaluation.id} data-testid={`eval-row-${evaluation.id}`}>
                        <TableCell className="font-mono text-sm">{evaluation.numero}</TableCell>
                        <TableCell className="font-medium">{getUserName(evaluation.empleado_id)}</TableCell>
                        <TableCell>{evaluation.periodo}</TableCell>
                        <TableCell className="capitalize">{evaluation.tipo?.replace('_', ' ')}</TableCell>
                        <TableCell>
                          {evaluation.puntuacion_total ? (
                            <div className="flex items-center gap-1">
                              <Star size={14} className="text-yellow-500 fill-yellow-500" />
                              <span className="font-medium">{evaluation.puntuacion_total}/5</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">Sin calificar</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className={`badge ${
                            evaluation.status === 'completada' ? 'badge-success' :
                            evaluation.status === 'en_proceso' ? 'badge-warning' : 'badge-gray'
                          }`}>
                            {evaluation.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {evaluation.archivo_url ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadFile(evaluation, 'evaluations')}
                                  className="text-green-600 hover:text-green-700"
                                  title="Descargar archivo"
                                >
                                  <Download size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteFile(evaluation, 'evaluations')}
                                  className="text-red-500 hover:text-red-600"
                                  title="Eliminar archivo"
                                >
                                  <FileX size={16} />
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openUploadModal(evaluation, 'evaluations')}
                                className="text-blue-600 hover:text-blue-700"
                                title="Subir archivo"
                              >
                                <Upload size={16} />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedEval(evaluation);
                                setShowEvalDetailModal(true);
                              }}
                              data-testid={`view-eval-${evaluation.id}`}
                            >
                              <Eye size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteEvaluation(evaluation.id)}
                              className="text-red-600 hover:text-red-700"
                              title="Eliminar registro"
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
        </TabsContent>
      </Tabs>

      {/* Create Requisition Modal */}
      <Dialog open={showReqModal} onOpenChange={setShowReqModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Nueva Requisición de Personal</DialogTitle>
            <DialogDescription>
              Complete los datos para solicitar personal.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRequisition}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="puesto">Puesto *</Label>
                  <Input
                    id="puesto"
                    value={reqFormData.puesto}
                    onChange={(e) => setReqFormData({...reqFormData, puesto: e.target.value})}
                    placeholder="Ej: Analista de Calidad"
                    required
                    data-testid="input-req-puesto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="departamento">Departamento *</Label>
                  <Select 
                    value={reqFormData.departamento} 
                    onValueChange={(val) => setReqFormData({...reqFormData, departamento: val})}
                    required
                  >
                    <SelectTrigger id="departamento" data-testid="input-req-departamento">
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cantidad">Cantidad *</Label>
                  <Input
                    id="cantidad"
                    type="number"
                    min="1"
                    value={reqFormData.cantidad}
                    onChange={(e) => setReqFormData({...reqFormData, cantidad: e.target.value})}
                    data-testid="input-req-cantidad"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tipo_contrato">Tipo de Contrato *</Label>
                  <Select 
                    value={reqFormData.tipo_contrato}
                    onValueChange={(value) => setReqFormData({...reqFormData, tipo_contrato: value})}
                  >
                    <SelectTrigger data-testid="input-req-tipo">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanente">Permanente</SelectItem>
                      <SelectItem value="temporal">Temporal</SelectItem>
                      <SelectItem value="proyecto">Por Proyecto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="justificacion">Justificación *</Label>
                <Textarea
                  id="justificacion"
                  value={reqFormData.justificacion}
                  onChange={(e) => setReqFormData({...reqFormData, justificacion: e.target.value})}
                  placeholder="Razón de la solicitud..."
                  required
                  data-testid="input-req-justificacion"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="perfil">Perfil Requerido</Label>
                <Textarea
                  id="perfil"
                  value={reqFormData.perfil_requerido}
                  onChange={(e) => setReqFormData({...reqFormData, perfil_requerido: e.target.value})}
                  placeholder="Experiencia, habilidades, estudios..."
                  data-testid="input-req-perfil"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="salario">Salario Estimado</Label>
                  <Input
                    id="salario"
                    type="number"
                    value={reqFormData.salario_estimado}
                    onChange={(e) => setReqFormData({...reqFormData, salario_estimado: e.target.value})}
                    placeholder="0.00"
                    data-testid="input-req-salario"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fecha_req">Fecha Requerida</Label>
                  <Input
                    id="fecha_req"
                    type="date"
                    value={reqFormData.fecha_requerida}
                    onChange={(e) => setReqFormData({...reqFormData, fecha_requerida: e.target.value})}
                    data-testid="input-req-fecha"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowReqModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-requisition">
                Crear Requisición
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Evaluation Modal */}
      <Dialog open={showEvalModal} onOpenChange={setShowEvalModal}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Nueva Evaluación 360°</DialogTitle>
            <DialogDescription>
              Seleccione el empleado y el tipo de evaluación.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEvaluation}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="empleado">Empleado a Evaluar *</Label>
                <Select 
                  value={evalFormData.empleado_id}
                  onValueChange={(value) => setEvalFormData({...evalFormData, empleado_id: value})}
                >
                  <SelectTrigger data-testid="input-eval-empleado">
                    <SelectValue placeholder="Seleccionar empleado" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.nombre} {user.apellido}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="periodo">Período *</Label>
                <Input
                  id="periodo"
                  value={evalFormData.periodo}
                  onChange={(e) => setEvalFormData({...evalFormData, periodo: e.target.value})}
                  placeholder="Ej: 2026-Q1"
                  required
                  data-testid="input-eval-periodo"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipo_eval">Tipo de Evaluación *</Label>
                <Select 
                  value={evalFormData.tipo}
                  onValueChange={(value) => setEvalFormData({...evalFormData, tipo: value})}
                >
                  <SelectTrigger data-testid="input-eval-tipo">
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVALUATION_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEvalModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-evaluation">
                Crear Evaluación
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Evaluation Detail Modal */}
      <Dialog open={showEvalDetailModal} onOpenChange={setShowEvalDetailModal}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Evaluación: {selectedEval?.numero}</DialogTitle>
          </DialogHeader>
          {selectedEval && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Empleado</Label>
                  <p className="font-medium">{getUserName(selectedEval.empleado_id)}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Período</Label>
                  <p className="font-medium">{selectedEval.periodo}</p>
                </div>
              </div>

              <div>
                <Label className="text-slate-500 mb-3 block">Criterios de Evaluación</Label>
                <div className="space-y-4">
                  {selectedEval.criterios?.map((criterio, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-slate-700">{criterio.criterio}</span>
                        <span className="text-sm text-slate-500">Peso: {criterio.peso}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <Slider
                          value={[criterio.calificacion || 1]}
                          onValueChange={([value]) => handleUpdateEvalCriteria(idx, value)}
                          min={1}
                          max={5}
                          step={1}
                          className="flex-1"
                        />
                        <div className="flex items-center gap-1 min-w-[60px]">
                          <Star size={16} className={criterio.calificacion ? "text-yellow-500 fill-yellow-500" : "text-slate-300"} />
                          <span className="font-bold">{criterio.calificacion || '-'}/5</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedEval.puntuacion_total && (
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <Label className="text-blue-600">Puntuación Total</Label>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <Star size={24} className="text-yellow-500 fill-yellow-500" />
                    <span className="text-3xl font-bold text-blue-700">{selectedEval.puntuacion_total}</span>
                    <span className="text-blue-600">/5</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Requisition Modal */}
      <Dialog open={showEditReqModal} onOpenChange={setShowEditReqModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Editar Requisición</DialogTitle>
            <DialogDescription>
              Modifique los datos de la requisición {selectedReq?.numero}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditRequisition}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-puesto">Puesto *</Label>
                  <Input
                    id="edit-puesto"
                    value={editReqFormData.puesto}
                    onChange={(e) => setEditReqFormData({...editReqFormData, puesto: e.target.value})}
                    required
                    data-testid="edit-req-puesto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-departamento">Departamento *</Label>
                  <Select 
                    value={editReqFormData.departamento} 
                    onValueChange={(val) => setEditReqFormData({...editReqFormData, departamento: val})}
                    required
                  >
                    <SelectTrigger id="edit-departamento" data-testid="edit-req-departamento">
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-cantidad">Cantidad *</Label>
                  <Input
                    id="edit-cantidad"
                    type="number"
                    min="1"
                    value={editReqFormData.cantidad}
                    onChange={(e) => setEditReqFormData({...editReqFormData, cantidad: e.target.value})}
                    data-testid="edit-req-cantidad"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-tipo_contrato">Tipo de Contrato *</Label>
                  <Select 
                    value={editReqFormData.tipo_contrato}
                    onValueChange={(value) => setEditReqFormData({...editReqFormData, tipo_contrato: value})}
                  >
                    <SelectTrigger data-testid="edit-req-tipo">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanente">Permanente</SelectItem>
                      <SelectItem value="temporal">Temporal</SelectItem>
                      <SelectItem value="proyecto">Por Proyecto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-justificacion">Justificación *</Label>
                <Textarea
                  id="edit-justificacion"
                  value={editReqFormData.justificacion}
                  onChange={(e) => setEditReqFormData({...editReqFormData, justificacion: e.target.value})}
                  required
                  data-testid="edit-req-justificacion"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-perfil">Perfil Requerido</Label>
                <Textarea
                  id="edit-perfil"
                  value={editReqFormData.perfil_requerido}
                  onChange={(e) => setEditReqFormData({...editReqFormData, perfil_requerido: e.target.value})}
                  data-testid="edit-req-perfil"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-salario">Salario Estimado</Label>
                  <Input
                    id="edit-salario"
                    type="number"
                    value={editReqFormData.salario_estimado}
                    onChange={(e) => setEditReqFormData({...editReqFormData, salario_estimado: e.target.value})}
                    data-testid="edit-req-salario"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-fecha_req">Fecha Requerida</Label>
                  <Input
                    id="edit-fecha_req"
                    type="date"
                    value={editReqFormData.fecha_requerida}
                    onChange={(e) => setEditReqFormData({...editReqFormData, fecha_requerida: e.target.value})}
                    data-testid="edit-req-fecha"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-status">Estado</Label>
                <Select 
                  value={editReqFormData.status}
                  onValueChange={(value) => setEditReqFormData({...editReqFormData, status: value})}
                >
                  <SelectTrigger data-testid="edit-req-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendiente">Pendiente</SelectItem>
                    <SelectItem value="aprobada">Aprobada</SelectItem>
                    <SelectItem value="en_proceso">En Proceso</SelectItem>
                    <SelectItem value="cubierta">Cubierta</SelectItem>
                    <SelectItem value="cancelada">Cancelada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditReqModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-req">
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload File Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Subir Archivo / Evidencia</DialogTitle>
            <DialogDescription>
              Seleccione el archivo PDF para adjuntar a este registro.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="file">Archivo PDF</Label>
              <Input
                id="file"
                type="file"
                accept=".pdf"
                onChange={(e) => setSelectedFile(e.target.files[0])}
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
            >
              {uploadingFile ? 'Subiendo...' : 'Subir Archivo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HRPage;
