// =============================================================================
// QualityWeb360 - Página de Operaciones
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Building,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  MessageSquare,
  Truck,
  Star,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Upload,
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

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COMPLAINT_STATUS = {
  recibida: { label: 'Recibida', color: 'badge-info' },
  en_analisis: { label: 'En Análisis', color: 'badge-warning' },
  en_proceso: { label: 'En Proceso', color: 'badge-warning' },
  resuelta: { label: 'Resuelta', color: 'badge-success' },
  cerrada: { label: 'Cerrada', color: 'badge-gray' },
};

const COMPLAINT_PRIORITY = {
  baja: { label: 'Baja', color: 'badge-gray' },
  media: { label: 'Media', color: 'badge-info' },
  alta: { label: 'Alta', color: 'badge-warning' },
  critica: { label: 'Crítica', color: 'badge-error' },
};

const SUPPLIER_RATING = {
  A: { label: 'A - Excelente', color: 'bg-green-500' },
  B: { label: 'B - Bueno', color: 'bg-blue-500' },
  C: { label: 'C - Regular', color: 'bg-yellow-500' },
  D: { label: 'D - Deficiente', color: 'bg-red-500' },
};

const OperationsPage = () => {
  const { hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('complaints');
  
  // Complaints state
  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showComplaintDetailModal, setShowComplaintDetailModal] = useState(false);
  const [showEditComplaintModal, setShowEditComplaintModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintForm, setComplaintForm] = useState({
    cliente: '',
    contacto: '',
    producto_servicio: '',
    descripcion: '',
    prioridad: 'media',
    fecha_incidente: ''
  });
  const [editComplaintForm, setEditComplaintForm] = useState({
    cliente: '',
    contacto: '',
    producto_servicio: '',
    descripcion: '',
    prioridad: '',
    accion_inmediata: '',
    solucion: ''
  });
  
  // Suppliers state
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showEvalSupplierModal, setShowEvalSupplierModal] = useState(false);
  const [showEditSupplierModal, setShowEditSupplierModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierForm, setSupplierForm] = useState({
    nombre: '',
    rfc: '',
    contacto: '',
    email: '',
    telefono: '',
    categoria: '',
    productos_servicios: ''
  });
  const [editSupplierForm, setEditSupplierForm] = useState({
    nombre: '',
    contacto: '',
    email: '',
    telefono: '',
    productos_servicios: ''
  });
  const [evalCriteria, setEvalCriteria] = useState([
    { criterio: 'Documentación', peso: 0.5, calificacion: 3, evidencia: '' },
  ]);

  // Upload state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [entityType, setEntityType] = useState(''); // 'complaints' or 'suppliers'

  useEffect(() => {
    fetchComplaints();
    fetchSuppliers();
  }, []);

  const fetchComplaints = async () => {
    try {
      const response = await axios.get(`${API}/complaints`);
      setComplaints(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(`${API}/suppliers`);
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/complaints`, complaintForm);
      toast.success('Queja registrada exitosamente');
      setShowComplaintModal(false);
      setComplaintForm({
        cliente: '', contacto: '', producto_servicio: '',
        descripcion: '', prioridad: 'media', fecha_incidente: ''
      });
      fetchComplaints();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al registrar queja');
    }
  };

  const handleUpdateComplaint = async (complaintId, updates) => {
    try {
      await axios.put(`${API}/complaints/${complaintId}`, updates);
      toast.success('Queja actualizada');
      fetchComplaints();
      if (selectedComplaint?.id === complaintId) {
        const response = await axios.get(`${API}/complaints/${complaintId}`);
        setSelectedComplaint(response.data);
      }
    } catch (error) {
      toast.error('Error al actualizar queja');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/suppliers`, supplierForm);
      toast.success('Proveedor registrado exitosamente');
      setShowSupplierModal(false);
      setSupplierForm({
        nombre: '', rfc: '', contacto: '', email: '',
        telefono: '', categoria: '', productos_servicios: ''
      });
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al registrar proveedor');
    }
  };

  const handleEvaluateSupplier = async () => {
    if (!selectedSupplier) return;
    
    try {
      await axios.post(`${API}/suppliers/${selectedSupplier.id}/evaluate`, {
        proveedor_id: selectedSupplier.id,
        periodo: new Date().toISOString().slice(0, 7),
        criterios: evalCriteria
      });
      toast.success('Proveedor evaluado exitosamente');
      setShowEvalSupplierModal(false);
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al evaluar proveedor');
    }
  };

  const handleEditComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    
    try {
      await axios.put(`${API}/complaints/${selectedComplaint.id}`, editComplaintForm);
      toast.success('Queja actualizada exitosamente');
      setShowEditComplaintModal(false);
      fetchComplaints();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar queja');
    }
  };

  const openEditComplaintModal = (complaint) => {
    setSelectedComplaint(complaint);
    setEditComplaintForm({
      cliente: complaint.cliente,
      contacto: complaint.contacto || '',
      producto_servicio: complaint.producto_servicio,
      descripcion: complaint.descripcion,
      prioridad: complaint.prioridad,
      accion_inmediata: complaint.accion_inmediata || '',
      solucion: complaint.solucion || ''
    });
    setShowEditComplaintModal(true);
  };

  const handleEditSupplier = async (e) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    
    try {
      await axios.put(`${API}/suppliers/${selectedSupplier.id}`, editSupplierForm);
      toast.success('Proveedor actualizado exitosamente');
      setShowEditSupplierModal(false);
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al actualizar proveedor');
    }
  };

  const openEditSupplierModal = (supplier) => {
    setSelectedSupplier(supplier);
    setEditSupplierForm({
      nombre: supplier.nombre,
      contacto: supplier.contacto || '',
      email: supplier.email || '',
      telefono: supplier.telefono || '',
      productos_servicios: supplier.productos_servicios || ''
    });
    setShowEditSupplierModal(true);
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
      if (type === 'complaints') fetchComplaints();
      else fetchSuppliers();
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
      if (entityType === 'complaints') fetchComplaints();
      else fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteComplaint = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta queja?')) return;
    try {
      await axios.delete(`${API}/complaints/${id}`);
      toast.success('Queja eliminada');
      fetchComplaints();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleDeleteSupplier = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar este proveedor?')) return;
    try {
      await axios.delete(`${API}/suppliers/${id}`);
      toast.success('Proveedor eliminado');
      fetchSuppliers();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const handleExportComplaints = async () => {
    try {
      const response = await axios.get(`${API}/export/complaints`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'quejas.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Archivo exportado');
    } catch (error) {
      toast.error('Error al exportar');
    }
  };

  const getRatingBadge = (rating) => {
    const config = SUPPLIER_RATING[rating];
    if (!config) return null;
    return (
      <span className={`px-2 py-1 rounded text-white text-xs font-bold ${config.color}`}>
        {rating}
      </span>
    );
  };

  return (
    <div className="space-y-6" data-testid="operations-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Operaciones
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Quejas de clientes y evaluación de proveedores
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="complaints" className="flex items-center gap-2">
            <MessageSquare size={16} />
            Quejas de Clientes
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="flex items-center gap-2">
            <Truck size={16} />
            Proveedores
          </TabsTrigger>
        </TabsList>

        {/* Quejas Tab */}
        <TabsContent value="complaints" className="mt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Quejas de Clientes</h3>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExportComplaints} data-testid="export-complaints-btn">
                <Download size={18} className="mr-2" />
                Exportar
              </Button>
              <Button onClick={() => setShowComplaintModal(true)} data-testid="create-complaint-btn">
                <Plus size={18} className="mr-2" />
                Nueva Queja
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              {loadingComplaints ? (
                <div className="flex items-center justify-center h-48">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : complaints.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <MessageSquare size={48} className="mb-4 text-slate-300" />
                  <p>No hay quejas registradas</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Producto/Servicio</TableHead>
                      <TableHead>Prioridad</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {complaints.map((complaint) => (
                      <TableRow key={complaint.id} data-testid={`complaint-row-${complaint.id}`}>
                        <TableCell className="font-mono text-sm">{complaint.numero}</TableCell>
                        <TableCell className="font-medium">{complaint.cliente}</TableCell>
                        <TableCell>{complaint.producto_servicio}</TableCell>
                        <TableCell>
                          <span className={`badge ${COMPLAINT_PRIORITY[complaint.prioridad]?.color || 'badge-gray'}`}>
                            {COMPLAINT_PRIORITY[complaint.prioridad]?.label || complaint.prioridad}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`badge ${COMPLAINT_STATUS[complaint.status]?.color || 'badge-gray'}`}>
                            {COMPLAINT_STATUS[complaint.status]?.label || complaint.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {complaint.archivo_url ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadFile(complaint, 'complaints')}
                                  className="text-green-600 hover:text-green-700"
                                  title="Descargar archivo"
                                >
                                  <Download size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteFile(complaint, 'complaints')}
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
                                onClick={() => openUploadModal(complaint, 'complaints')}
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
                                setSelectedComplaint(complaint);
                                setShowComplaintDetailModal(true);
                              }}
                              data-testid={`view-complaint-${complaint.id}`}
                            >
                              <Eye size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditComplaintModal(complaint)}
                              className="text-blue-600 hover:text-blue-700"
                              data-testid={`edit-complaint-${complaint.id}`}
                            >
                              <Edit size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteComplaint(complaint.id)}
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

        {/* Proveedores Tab */}
        <TabsContent value="suppliers" className="mt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Evaluación de Proveedores</h3>
            <Button onClick={() => setShowSupplierModal(true)} data-testid="create-supplier-btn">
              <Plus size={18} className="mr-2" />
              Nuevo Proveedor
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {loadingSuppliers ? (
                <div className="flex items-center justify-center h-48">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : suppliers.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <Truck size={48} className="mb-4 text-slate-300" />
                  <p>No hay proveedores registrados</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Categoría</TableHead>
                      <TableHead>Calificación</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suppliers.map((supplier) => (
                      <TableRow key={supplier.id} data-testid={`supplier-row-${supplier.id}`}>
                        <TableCell className="font-mono text-sm">{supplier.codigo}</TableCell>
                        <TableCell className="font-medium">{supplier.nombre}</TableCell>
                        <TableCell className="capitalize">{supplier.categoria}</TableCell>
                        <TableCell>
                          {supplier.calificacion_actual ? (
                            <div className="flex items-center gap-1">
                              <Star size={14} className="text-yellow-500 fill-yellow-500" />
                              <span>{supplier.calificacion_actual}/5</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">Sin evaluar</span>
                          )}
                        </TableCell>
                        <TableCell>{supplier.rating ? getRatingBadge(supplier.rating) : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {supplier.archivo_url ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadFile(supplier, 'suppliers')}
                                  className="text-green-600 hover:text-green-700"
                                  title="Descargar archivo"
                                >
                                  <Download size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteFile(supplier, 'suppliers')}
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
                                onClick={() => openUploadModal(supplier, 'suppliers')}
                                className="text-blue-600 hover:text-blue-700"
                                title="Subir archivo"
                              >
                                <Upload size={16} />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditSupplierModal(supplier)}
                              className="text-blue-600 hover:text-blue-700"
                              data-testid={`edit-supplier-${supplier.id}`}
                            >
                              <Edit size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedSupplier(supplier);
                                setShowEvalSupplierModal(true);
                              }}
                              className="text-yellow-600"
                              data-testid={`eval-supplier-${supplier.id}`}
                            >
                              <Star size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSupplier(supplier.id)}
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

      {/* Create Complaint Modal */}
      <Dialog open={showComplaintModal} onOpenChange={setShowComplaintModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Registrar Queja de Cliente</DialogTitle>
            <DialogDescription>
              Complete los datos de la queja recibida.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateComplaint}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cliente">Cliente *</Label>
                  <Input
                    id="cliente"
                    value={complaintForm.cliente}
                    onChange={(e) => setComplaintForm({...complaintForm, cliente: e.target.value})}
                    placeholder="Nombre del cliente"
                    required
                    data-testid="input-complaint-cliente"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contacto">Contacto</Label>
                  <Input
                    id="contacto"
                    value={complaintForm.contacto}
                    onChange={(e) => setComplaintForm({...complaintForm, contacto: e.target.value})}
                    placeholder="Email o teléfono"
                    data-testid="input-complaint-contacto"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="producto">Producto/Servicio *</Label>
                <Input
                  id="producto"
                  value={complaintForm.producto_servicio}
                  onChange={(e) => setComplaintForm({...complaintForm, producto_servicio: e.target.value})}
                  placeholder="Producto o servicio relacionado"
                  required
                  data-testid="input-complaint-producto"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción de la Queja *</Label>
                <Textarea
                  id="descripcion"
                  value={complaintForm.descripcion}
                  onChange={(e) => setComplaintForm({...complaintForm, descripcion: e.target.value})}
                  placeholder="Detalle de la queja..."
                  required
                  data-testid="input-complaint-descripcion"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prioridad">Prioridad *</Label>
                  <Select 
                    value={complaintForm.prioridad}
                    onValueChange={(value) => setComplaintForm({...complaintForm, prioridad: value})}
                  >
                    <SelectTrigger data-testid="input-complaint-prioridad">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baja">Baja</SelectItem>
                      <SelectItem value="media">Media</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="critica">Crítica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fecha_inc">Fecha del Incidente</Label>
                  <Input
                    id="fecha_inc"
                    type="date"
                    value={complaintForm.fecha_incidente}
                    onChange={(e) => setComplaintForm({...complaintForm, fecha_incidente: e.target.value})}
                    data-testid="input-complaint-fecha"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowComplaintModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-complaint">
                Registrar Queja
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complaint Detail Modal */}
      <Dialog open={showComplaintDetailModal} onOpenChange={setShowComplaintDetailModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Queja: {selectedComplaint?.numero}</DialogTitle>
          </DialogHeader>
          {selectedComplaint && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Cliente</Label>
                  <p className="font-medium">{selectedComplaint.cliente}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Prioridad</Label>
                  <div className="mt-1">
                    <span className={`badge ${COMPLAINT_PRIORITY[selectedComplaint.prioridad]?.color}`}>
                      {COMPLAINT_PRIORITY[selectedComplaint.prioridad]?.label}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-slate-500">Producto/Servicio</Label>
                <p>{selectedComplaint.producto_servicio}</p>
              </div>

              <div>
                <Label className="text-slate-500">Descripción</Label>
                <p>{selectedComplaint.descripcion}</p>
              </div>

              <div className="pt-4 border-t">
                <Label className="text-slate-500 mb-2 block">Actualizar Estado</Label>
                <Select 
                  value={selectedComplaint.status}
                  onValueChange={(value) => handleUpdateComplaint(selectedComplaint.id, { status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recibida">Recibida</SelectItem>
                    <SelectItem value="en_analisis">En Análisis</SelectItem>
                    <SelectItem value="en_proceso">En Proceso</SelectItem>
                    <SelectItem value="resuelta">Resuelta</SelectItem>
                    <SelectItem value="cerrada">Cerrada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {selectedComplaint.solucion && (
                <div>
                  <Label className="text-slate-500">Solución</Label>
                  <p>{selectedComplaint.solucion}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Supplier Modal */}
      <Dialog open={showSupplierModal} onOpenChange={setShowSupplierModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Registrar Proveedor</DialogTitle>
            <DialogDescription>
              Complete los datos del proveedor.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSupplier}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre_prov">Nombre *</Label>
                  <Input
                    id="nombre_prov"
                    value={supplierForm.nombre}
                    onChange={(e) => setSupplierForm({...supplierForm, nombre: e.target.value})}
                    placeholder="Nombre del proveedor"
                    required
                    data-testid="input-supplier-nombre"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rfc">RFC</Label>
                  <Input
                    id="rfc"
                    value={supplierForm.rfc}
                    onChange={(e) => setSupplierForm({...supplierForm, rfc: e.target.value})}
                    placeholder="RFC del proveedor"
                    data-testid="input-supplier-rfc"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contacto_prov">Contacto</Label>
                  <Input
                    id="contacto_prov"
                    value={supplierForm.contacto}
                    onChange={(e) => setSupplierForm({...supplierForm, contacto: e.target.value})}
                    placeholder="Persona de contacto"
                    data-testid="input-supplier-contacto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email_prov">Email</Label>
                  <Input
                    id="email_prov"
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) => setSupplierForm({...supplierForm, email: e.target.value})}
                    placeholder="correo@proveedor.com"
                    data-testid="input-supplier-email"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefono_prov">Teléfono</Label>
                  <Input
                    id="telefono_prov"
                    value={supplierForm.telefono}
                    onChange={(e) => setSupplierForm({...supplierForm, telefono: e.target.value})}
                    placeholder="+52 55 1234 5678"
                    data-testid="input-supplier-telefono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="categoria">Categoría *</Label>
                  <Select 
                    value={supplierForm.categoria}
                    onValueChange={(value) => setSupplierForm({...supplierForm, categoria: value})}
                  >
                    <SelectTrigger data-testid="input-supplier-categoria">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="materiales">Materiales</SelectItem>
                      <SelectItem value="servicios">Servicios</SelectItem>
                      <SelectItem value="equipos">Equipos</SelectItem>
                      <SelectItem value="logistica">Logística</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="productos">Productos/Servicios</Label>
                <Textarea
                  id="productos"
                  value={supplierForm.productos_servicios}
                  onChange={(e) => setSupplierForm({...supplierForm, productos_servicios: e.target.value})}
                  placeholder="Lista de productos o servicios..."
                  data-testid="input-supplier-productos"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowSupplierModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-supplier">
                Registrar Proveedor
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Evaluate Supplier Modal */}
      <Dialog open={showEvalSupplierModal} onOpenChange={setShowEvalSupplierModal}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Evaluar Proveedor: {selectedSupplier?.nombre}</DialogTitle>
            <DialogDescription>
              Califique al proveedor en cada criterio (1-5).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {evalCriteria.map((criterio, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-slate-700">{criterio.criterio}</span>
                  <span className="text-sm text-slate-500">Peso: {criterio.peso}</span>
                </div>
                <div className="flex items-center gap-4">
                  <Slider
                    value={[criterio.calificacion]}
                    onValueChange={([value]) => {
                      const updated = [...evalCriteria];
                      updated[idx].calificacion = value;
                      setEvalCriteria(updated);
                    }}
                    min={1}
                    max={5}
                    step={1}
                    className="flex-1"
                  />
                  <div className="flex items-center gap-1 min-w-[60px]">
                    <Star size={16} className="text-yellow-500 fill-yellow-500" />
                    <span className="font-bold">{criterio.calificacion}/5</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowEvalSupplierModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleEvaluateSupplier} data-testid="submit-supplier-eval">
              Guardar Evaluación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Complaint Modal */}
      <Dialog open={showEditComplaintModal} onOpenChange={setShowEditComplaintModal}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Editar Queja</DialogTitle>
            <DialogDescription>
              Modifique los datos de la queja {selectedComplaint?.numero}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditComplaint}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-cliente">Cliente *</Label>
                  <Input
                    id="edit-cliente"
                    value={editComplaintForm.cliente}
                    onChange={(e) => setEditComplaintForm({...editComplaintForm, cliente: e.target.value})}
                    required
                    data-testid="edit-complaint-cliente"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-contacto">Contacto</Label>
                  <Input
                    id="edit-contacto"
                    value={editComplaintForm.contacto}
                    onChange={(e) => setEditComplaintForm({...editComplaintForm, contacto: e.target.value})}
                    data-testid="edit-complaint-contacto"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-producto">Producto/Servicio</Label>
                <Input
                  id="edit-producto"
                  value={editComplaintForm.producto_servicio}
                  onChange={(e) => setEditComplaintForm({...editComplaintForm, producto_servicio: e.target.value})}
                  data-testid="edit-complaint-producto"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-desc">Descripción</Label>
                <Textarea
                  id="edit-desc"
                  value={editComplaintForm.descripcion}
                  onChange={(e) => setEditComplaintForm({...editComplaintForm, descripcion: e.target.value})}
                  data-testid="edit-complaint-descripcion"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-prioridad">Prioridad</Label>
                <Select 
                  value={editComplaintForm.prioridad}
                  onValueChange={(value) => setEditComplaintForm({...editComplaintForm, prioridad: value})}
                >
                  <SelectTrigger data-testid="edit-complaint-prioridad">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baja">Baja</SelectItem>
                    <SelectItem value="media">Media</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="critica">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-accion">Acción Inmediata</Label>
                <Textarea
                  id="edit-accion"
                  value={editComplaintForm.accion_inmediata}
                  onChange={(e) => setEditComplaintForm({...editComplaintForm, accion_inmediata: e.target.value})}
                  placeholder="Acciones tomadas de inmediato..."
                  data-testid="edit-complaint-accion"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-solucion">Solución</Label>
                <Textarea
                  id="edit-solucion"
                  value={editComplaintForm.solucion}
                  onChange={(e) => setEditComplaintForm({...editComplaintForm, solucion: e.target.value})}
                  placeholder="Solución aplicada..."
                  data-testid="edit-complaint-solucion"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditComplaintModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-complaint">
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Supplier Modal */}
      <Dialog open={showEditSupplierModal} onOpenChange={setShowEditSupplierModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Proveedor</DialogTitle>
            <DialogDescription>
              Modifique los datos del proveedor {selectedSupplier?.codigo}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSupplier}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-nombre">Nombre *</Label>
                <Input
                  id="edit-nombre"
                  value={editSupplierForm.nombre}
                  onChange={(e) => setEditSupplierForm({...editSupplierForm, nombre: e.target.value})}
                  required
                  data-testid="edit-supplier-nombre"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-s-contacto">Contacto</Label>
                  <Input
                    id="edit-s-contacto"
                    value={editSupplierForm.contacto}
                    onChange={(e) => setEditSupplierForm({...editSupplierForm, contacto: e.target.value})}
                    data-testid="edit-supplier-contacto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-s-email">Email</Label>
                  <Input
                    id="edit-s-email"
                    type="email"
                    value={editSupplierForm.email}
                    onChange={(e) => setEditSupplierForm({...editSupplierForm, email: e.target.value})}
                    data-testid="edit-supplier-email"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-s-telefono">Teléfono</Label>
                <Input
                  id="edit-s-telefono"
                  value={editSupplierForm.telefono}
                  onChange={(e) => setEditSupplierForm({...editSupplierForm, telefono: e.target.value})}
                  data-testid="edit-supplier-telefono"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-s-productos">Productos/Servicios</Label>
                <Textarea
                  id="edit-s-productos"
                  value={editSupplierForm.productos_servicios}
                  onChange={(e) => setEditSupplierForm({...editSupplierForm, productos_servicios: e.target.value})}
                  data-testid="edit-supplier-productos"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditSupplierModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="save-edit-supplier">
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

export default OperationsPage;
