// =============================================================================
// QualityWeb360 - Página de Control de Documentos (Versión Final Corregida)
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  FileCheck,
  AlertCircle,
  Download,
  Upload,
  X
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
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

// Asegúrate de que esta variable coincida con tu .env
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
  borrador: { label: 'Borrador', color: 'bg-slate-100 text-slate-700', icon: Clock },
  en_revision: { label: 'En Revisión', color: 'bg-amber-100 text-amber-700', icon: AlertCircle },
  aprobado: { label: 'Aprobado', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  obsoleto: { label: 'Obsoleto', color: 'bg-rose-100 text-rose-700', icon: FileCheck },
};

const DocumentsPage = () => {
  const { hasRole } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  // Form states (Sin 'descripcion' para evitar error 500)
  const [formData, setFormData] = useState({
    codigo: '', titulo: '', tipo: '', departamento: '', proceso: ''
  });
  
  const [editFormData, setEditFormData] = useState({
    titulo: '', departamento: '', proceso: '', status: ''
  });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`);
      setDocuments(response.data);
    } catch (error) {
      toast.error('Error al cargar documentos desde la base de datos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/documents`, formData);
      toast.success('Documento registrado en el listado maestro');
      setShowCreateModal(false);
      setFormData({ codigo: '', titulo: '', tipo: '', departamento: '', proceso: '' });
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear documento');
    }
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedDoc) return;
    setUploadingFile(true);
    const data = new FormData();
    data.append('file', selectedFile);
    try {
      await axios.post(`${API}/documents/${selectedDoc.id}/upload`, data);
      toast.success('Archivo guardado en carpeta por tipo');
      setShowUploadModal(false);
      fetchDocuments();
    } catch (error) {
      toast.error('Error al subir archivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          doc.codigo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || doc.tipo === filterType;
    const matchesStatus = filterStatus === 'all' || doc.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Control de Documentos</h2>
          <p className="text-slate-500 text-sm">Gestión del listado maestro ISO 9001:2015</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus size={18} className="mr-2" /> Nuevo Documento
        </Button>
      </div>

      {/* Buscador y Filtros */}
      <Card>
        <CardContent className="pt-6 flex gap-4">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input 
              placeholder="Buscar por código o título..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              className="pl-10" 
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Tipo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los tipos</SelectItem>
              {DOCUMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Tabla de Documentos */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocuments.map(doc => (
                <TableRow key={doc.id}>
                  <TableCell className="font-mono font-medium">{doc.codigo}</TableCell>
                  <TableCell>{doc.titulo}</TableCell>
                  <TableCell className="capitalize">{doc.tipo}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs flex items-center w-fit gap-1 ${DOCUMENT_STATUS[doc.status]?.color}`}>
                      {doc.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right flex justify-end gap-2">
                    {doc.archivo_url && (
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedDoc(doc); setShowPreviewModal(true); }} className="text-indigo-600" title="Vista Previa">
                        <Eye size={16} />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedDoc(doc); setShowUploadModal(true); }} className="text-slate-600" title="Subir Archivo">
                      <Upload size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* MODAL DE PREVIEW (Usa el endpoint /preview del backend) */}
      <Dialog open={showPreviewModal} onOpenChange={setShowPreviewModal}>
        <DialogContent className="max-w-[90vw] h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="p-4 border-b flex justify-between items-center bg-white">
            <DialogTitle className="flex items-center gap-2 text-indigo-700">
              <FileText size={20} /> Preview: {selectedDoc?.codigo}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={() => setShowPreviewModal(false)}><X size={20}/></Button>
          </div>
          <div className="flex-1 bg-slate-800">
            {selectedDoc && (
              <iframe 
                src={`${API}/documents/${selectedDoc.id}/preview`} 
                className="w-full h-full border-none"
                title="Document Preview"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Carga de Archivo */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjuntar Archivo</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <Input type="file" accept=".pdf" onChange={e => setSelectedFile(e.target.files[0])} />
            <p className="text-xs text-slate-500">Los archivos se organizan automáticamente en carpetas por tipo de documento.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadModal(false)}>Cancelar</Button>
            <Button onClick={handleUploadFile} disabled={!selectedFile || uploadingFile}>Subir a Carpeta</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Creación (Sin campo de descripción) */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nuevo Documento</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Código</Label>
                <Input value={formData.codigo} onChange={e => setFormData({...formData, codigo: e.target.value.toUpperCase()})} placeholder="PRO-001" />
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select onValueChange={v => setFormData({...formData, tipo: v})}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                  <SelectContent>{DOCUMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Título</Label>
              <Input value={formData.titulo} onChange={e => setFormData({...formData, titulo: e.target.value})} placeholder="Nombre del documento" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Departamento</Label>
                <Input value={formData.departamento} onChange={e => setFormData({...formData, departamento: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Proceso</Label>
                <Input value={formData.proceso} onChange={e => setFormData({...formData, proceso: e.target.value})} />
              </div>
            </div>
          </div>
          <DialogFooter><Button onClick={handleCreate}>Registrar Documento</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentsPage;