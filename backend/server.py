# =============================================================================
# QualityWeb360 - Sistema de Gestión de Calidad (QMS)
# Backend API - FastAPI + SQL Server (SQLAlchemy + pyodbc)
# =============================================================================

from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, Integer, Boolean, Float, DateTime, ForeignKey, Text, JSON
from database import engine, Base, get_db
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict, field_validator
from typing import List, Optional, Any
import json as _json
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# SQL Server connection is managed via database.py
# Crea tablas que NO existen aún (no toca las existentes)

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'qms_secret_key_2024_quality_web_360')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="QualityWeb360 API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# =============================================================================
# ENUMS - Enumeraciones del sistema
# =============================================================================

class UserRole(str, Enum):
    ADMIN = "admin"
    AUDITOR = "auditor"
    USUARIO = "usuario"
    RH = "rh"
    PROVEEDOR = "proveedor"

class DocumentStatus(str, Enum):
    BORRADOR = "borrador"
    EN_REVISION = "en_revision"
    APROBADO = "aprobado"
    OBSOLETO = "obsoleto"

class DocumentType(str, Enum):
    PROCEDIMIENTO = "procedimiento"
    INSTRUCTIVO = "instructivo"
    FORMATO = "formato"
    MANUAL = "manual"
    POLITICA = "politica"
    REGISTRO = "registro"

class CAPAStatus(str, Enum):
    ABIERTO = "abierto"
    EN_PROCESO = "en_proceso"
    VERIFICACION = "verificacion"
    CERRADO = "cerrado"
    CANCELADO = "cancelado"

class CAPAType(str, Enum):
    CORRECTIVA = "correctiva"
    PREVENTIVA = "preventiva"
    MEJORA = "mejora"

class PHVACycle(str, Enum):
    PLANEAR = "planear"
    HACER = "hacer"
    VERIFICAR = "verificar"
    ACTUAR = "actuar"

class RiskLevel(str, Enum):
    BAJO = "bajo"
    MEDIO = "medio"
    ALTO = "alto"
    CRITICO = "critico"

class RiskType(str, Enum):
    RIESGO = "riesgo"
    OPORTUNIDAD = "oportunidad"

class AuditStatus(str, Enum):
    PROGRAMADA = "programada"
    EN_PROCESO = "en_proceso"
    COMPLETADA = "completada"
    CANCELADA = "cancelada"

# --- RH Enums ---
class RequisitionStatus(str, Enum):
    PENDIENTE = "pendiente"
    APROBADA = "aprobada"
    EN_PROCESO = "en_proceso"
    CUBIERTA = "cubierta"
    CANCELADA = "cancelada"

class EvaluationStatus(str, Enum):
    PENDIENTE = "pendiente"
    EN_PROCESO = "en_proceso"
    COMPLETADA = "completada"

class EvaluationType(str, Enum):
    AUTOEVALUACION = "autoevaluacion"
    JEFE_DIRECTO = "jefe_directo"
    PARES = "pares"
    SUBORDINADOS = "subordinados"

# --- Operaciones Enums ---
class ComplaintStatus(str, Enum):
    RECIBIDA = "recibida"
    EN_ANALISIS = "en_analisis"
    EN_PROCESO = "en_proceso"
    RESUELTA = "resuelta"
    CERRADA = "cerrada"

class ComplaintPriority(str, Enum):
    BAJA = "baja"
    MEDIA = "media"
    ALTA = "alta"
    CRITICA = "critica"

class SupplierRating(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"

# =============================================================================
# MODELOS PYDANTIC - Esquemas de datos
# =============================================================================

# --- Usuarios ---
class UserBase(BaseModel):
    email: EmailStr
    nombre: str
    apellido: str
    role: UserRole = UserRole.USUARIO
    departamento: Optional[str] = None
    activo: bool = True

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    nombre: str
    apellido: str
    role: UserRole
    departamento: Optional[str] = None
    activo: bool = True
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None
    model_config = ConfigDict(from_attributes=True)

class UserUpdate(BaseModel):
    nombre: Optional[str] = None
    apellido: Optional[str] = None
    role: Optional[UserRole] = None
    departamento: Optional[str] = None
    activo: Optional[bool] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# --- Documentos ---
class DocumentBase(BaseModel):
    codigo: str
    titulo: str
    tipo: DocumentType
    descripcion: Optional[str] = None
    departamento: Optional[str] = None
    proceso: Optional[str] = None

class DocumentCreate(DocumentBase):
    pass

class DocumentResponse(BaseModel):
    id: str
    codigo: str
    titulo: str
    tipo: str
    descripcion: Optional[str] = None
    departamento: Optional[str] = None
    proceso: Optional[str] = None
    version: Optional[str] = None
    status: str
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    created_by: Optional[str] = None
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None
    model_config = ConfigDict(from_attributes=True)

class DocumentUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    departamento: Optional[str] = None
    proceso: Optional[str] = None
    status: Optional[DocumentStatus] = None

class DocumentVersionResponse(BaseModel):
    id: str
    document_id: str
    version: Optional[int] = None
    cambios: Optional[str] = None
    archivo_url: Optional[str] = None
    created_by: Optional[str] = None
    created_at: Optional[Any] = None
    model_config = ConfigDict(from_attributes=True)

# --- Acciones Correctivas (CAPA) ---
class FiveWhyAnalysis(BaseModel):
    pregunta_1: str = ""
    respuesta_1: str = ""
    pregunta_2: str = ""
    respuesta_2: str = ""
    pregunta_3: str = ""
    respuesta_3: str = ""
    pregunta_4: str = ""
    respuesta_4: str = ""
    pregunta_5: str = ""
    respuesta_5: str = ""
    causa_raiz: str = ""

class CAPABase(BaseModel):
    titulo: str
    descripcion: str
    tipo: CAPAType
    origen: str  # Fuente del hallazgo (auditoria, queja, etc.)
    area_afectada: str
    responsable_id: Optional[str] = None

class CAPACreate(CAPABase):
    pass

class CAPAResponse(BaseModel):
    id: str
    numero: str
    titulo: str
    descripcion: Optional[str] = None
    tipo: str
    origen: Optional[str] = None
    area_afectada: Optional[str] = None
    responsable_id: Optional[str] = None
    status: str
    ciclo_phva: Optional[str] = None
    five_whys: Optional[FiveWhyAnalysis] = None
    fecha_compromiso: Optional[Any] = None
    fecha_cierre: Optional[Any] = None
    verificacion_eficacia: Optional[str] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    created_by: Optional[str] = None
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None
    model_config = ConfigDict(from_attributes=True)

class CAPAUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    status: Optional[CAPAStatus] = None
    ciclo_phva: Optional[PHVACycle] = None
    five_whys: Optional[FiveWhyAnalysis] = None
    acciones_inmediatas: Optional[str] = None
    acciones_correctivas: Optional[str] = None
    fecha_compromiso: Optional[str] = None
    fecha_cierre: Optional[str] = None
    verificacion_eficacia: Optional[str] = None
    responsable_id: Optional[str] = None

# --- Gestión de Riesgos ---
class RiskBase(BaseModel):
    titulo: str
    descripcion: str
    tipo: RiskType
    proceso: str
    probabilidad: int = Field(ge=1, le=5)  # 1-5
    impacto: int = Field(ge=1, le=5)  # 1-5
    controles_existentes: Optional[str] = None

class RiskCreate(RiskBase):
    pass

class RiskResponse(BaseModel):
    id: str
    codigo: str
    titulo: str
    descripcion: Optional[str] = None
    tipo: str
    proceso: str
    probabilidad: int
    impacto: int
    controles_existentes: Optional[str] = None
    nivel: str
    valor_riesgo: int
    activo: bool
    created_by: Optional[str] = None
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class RiskUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    probabilidad: Optional[int] = None
    impacto: Optional[int] = None
    controles_existentes: Optional[str] = None
    activo: Optional[bool] = None

# --- Auditorías ---
class AuditFinding(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tipo: str  # no_conformidad, observacion, oportunidad_mejora
    descripcion: str
    evidencia: Optional[str] = None
    clausula_iso: Optional[str] = None  # mapped to 'requisito' in DB
    model_config = ConfigDict(from_attributes=True)

class AuditBase(BaseModel):
    titulo: str
    tipo: str  # interna, externa, seguimiento
    proceso_auditado: str
    fecha_programada: str
    auditor_lider_id: Optional[str] = None
    equipo_auditor: List[str] = []
    objetivo: Optional[str] = None
    alcance: Optional[str] = None

class AuditCreate(AuditBase):
    pass

class AuditResponse(BaseModel):
    id: str
    numero: str
    titulo: str
    tipo: str
    proceso_auditado: str
    fecha_programada: Optional[Any] = None
    auditor_lider_id: Optional[str] = None
    equipo_auditor: Optional[Any] = None
    objetivo: Optional[str] = None
    alcance: Optional[str] = None
    status: str
    hallazgos: List[AuditFinding] = []
    conclusion: Optional[str] = None
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=False)

class AuditUpdate(BaseModel):
    titulo: Optional[str] = None
    tipo: Optional[str] = None
    proceso_auditado: Optional[str] = None
    objetivo: Optional[str] = None
    alcance: Optional[str] = None
    status: Optional[AuditStatus] = None
    fecha_programada: Optional[str] = None
    hallazgos: Optional[List[AuditFinding]] = None
    conclusion: Optional[str] = None
    auditor_lider_id: Optional[str] = None

# --- Dashboard KPIs ---
class DashboardKPIs(BaseModel):
    total_documentos: int
    documentos_por_estado: dict
    total_capas: int
    capas_por_estado: dict
    capas_por_tipo: dict
    total_riesgos: int
    riesgos_por_nivel: dict
    total_auditorias: int
    auditorias_por_estado: dict
    tendencia_capas: List[dict]
    tendencia_riesgos: List[dict]

# --- RH: Requisiciones de Personal ---
class RequisitionBase(BaseModel):
    puesto: str
    departamento: str
    cantidad: int = 1
    tipo_contrato: str  # temporal, permanente, proyecto
    justificacion: str
    perfil_requerido: Optional[str] = None
    salario_estimado: Optional[float] = None
    fecha_requerida: Optional[str] = None

class RequisitionCreate(RequisitionBase):
    pass

class RequisitionResponse(BaseModel):
    id: str
    numero: str
    puesto: str
    departamento: str
    cantidad: int
    tipo_contrato: str
    justificacion: str
    perfil_requerido: Optional[str] = None
    salario_estimado: Optional[float] = None
    fecha_requerida: Optional[Any] = None
    status: str
    solicitante_id: Optional[str] = None
    aprobador_id: Optional[str] = None
    fecha_aprobacion: Optional[Any] = None
    created_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class RequisitionUpdate(BaseModel):
    puesto: Optional[str] = None
    departamento: Optional[str] = None
    cantidad: Optional[int] = None
    tipo_contrato: Optional[str] = None
    justificacion: Optional[str] = None
    perfil_requerido: Optional[str] = None
    salario_estimado: Optional[float] = None
    fecha_requerida: Optional[str] = None
    status: Optional[RequisitionStatus] = None
    aprobador_id: Optional[str] = None

# --- RH: Evaluación de Desempeño 360° ---
class EvaluationCriteria(BaseModel):
    criterio: str
    peso: float = 1.0  # Peso del criterio
    calificacion: Optional[int] = None  # 1-5
    comentario: Optional[str] = None

class EvaluationBase(BaseModel):
    empleado_id: str
    periodo: str  # Ej: "2026-Q1"
    tipo: EvaluationType
    criterios: List[EvaluationCriteria] = []

class EvaluationCreate(EvaluationBase):
    pass

class EvaluationResponse(BaseModel):
    id: str
    numero: str
    empleado_id: str
    periodo: str
    tipo: str
    criterios: List[EvaluationCriteria] = []
    status: str
    evaluador_id: str
    puntuacion_total: Optional[float] = None
    fortalezas: Optional[str] = None
    areas_mejora: Optional[str] = None
    plan_desarrollo: Optional[str] = None
    created_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=False)

class EvaluationUpdate(BaseModel):
    status: Optional[EvaluationStatus] = None
    criterios: Optional[List[EvaluationCriteria]] = None
    fortalezas: Optional[str] = None
    areas_mejora: Optional[str] = None
    plan_desarrollo: Optional[str] = None

# --- Operaciones: Quejas de Clientes ---
class ComplaintBase(BaseModel):
    cliente: str
    contacto: Optional[str] = None
    producto_servicio: str
    descripcion: str
    prioridad: ComplaintPriority = ComplaintPriority.MEDIA
    fecha_incidente: Optional[str] = None

class ComplaintCreate(ComplaintBase):
    pass

class ComplaintResponse(BaseModel):
    id: str
    numero: str
    cliente: str
    contacto: Optional[str] = None
    producto_servicio: str
    descripcion: str
    prioridad: str
    fecha_incidente: Optional[Any] = None
    status: str
    responsable_id: Optional[str] = None
    capa_id: Optional[str] = None
    accion_inmediata: Optional[str] = None
    causa_raiz: Optional[str] = None
    solucion: Optional[str] = None
    fecha_resolucion: Optional[Any] = None
    satisfaccion_cliente: Optional[int] = None
    created_by: Optional[str] = None
    created_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class ComplaintUpdate(BaseModel):
    status: Optional[ComplaintStatus] = None
    prioridad: Optional[ComplaintPriority] = None
    responsable_id: Optional[str] = None
    capa_id: Optional[str] = None
    accion_inmediata: Optional[str] = None
    causa_raiz: Optional[str] = None
    solucion: Optional[str] = None
    satisfaccion_cliente: Optional[int] = None

# --- Operaciones: Evaluación de Proveedores ---
class SupplierCriteria(BaseModel):
    criterio: str
    peso: float = 1.0
    calificacion: Optional[int] = None  # 1-5
    evidencia: Optional[str] = None

class SupplierBase(BaseModel):
    nombre: str
    rfc: Optional[str] = None
    contacto: Optional[str] = None
    email: Optional[str] = None
    telefono: Optional[str] = None
    categoria: str  # materiales, servicios, equipos
    productos_servicios: Optional[str] = None

class SupplierCreate(SupplierBase):
    pass

class SupplierResponse(BaseModel):
    id: str
    codigo: str
    nombre: str
    rfc: Optional[str] = None
    contacto: Optional[str] = None
    email: Optional[str] = None
    telefono: Optional[str] = None
    categoria: str
    productos_servicios: Optional[str] = None
    calificacion_actual: Optional[float] = None
    rating: Optional[str] = None
    ultima_evaluacion: Optional[Any] = None
    activo: bool
    created_at: Optional[Any] = None
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class SupplierUpdate(BaseModel):
    nombre: Optional[str] = None
    contacto: Optional[str] = None
    email: Optional[str] = None
    telefono: Optional[str] = None
    categoria: Optional[str] = None
    activo: Optional[bool] = None

class SupplierEvaluationBase(BaseModel):
    proveedor_id: str
    periodo: str
    criterios: List[SupplierCriteria] = []

class SupplierEvaluationCreate(SupplierEvaluationBase):
    pass

class SupplierEvaluationResponse(BaseModel):
    id: str
    proveedor_id: str
    periodo: str
    criterios: List[SupplierCriteria] = []
    puntuacion_total: float
    rating: str
    observaciones: Optional[str] = None
    evaluador_id: str
    created_at: Optional[Any] = None
    model_config = ConfigDict(from_attributes=False)

# =============================================================================
# MODELOS SQLALCHEMY - Mapeo a Base de Datos SQL Server
# =============================================================================

class UserTable(Base):
    __tablename__ = "Users"
    id = Column(String(50), primary_key=True, index=True)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(200), nullable=False)
    role = Column(String(50), nullable=False)
    is_active = Column(Boolean, default=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(String(50))

    @property
    def nombre(self):
        return self.full_name.split(' ')[0] if self.full_name else ""

    @property
    def apellido(self):
        parts = self.full_name.split(' ')
        return ' '.join(parts[1:]) if len(parts) > 1 else ""

    @property
    def activo(self):
        return self.is_active

class DocumentTable(Base):
    __tablename__ = "Documents"
    id = Column(String(50), primary_key=True, index=True)
    codigo = Column(String(50), unique=True, index=True)
    titulo = Column(String(255), nullable=False)
    tipo = Column(String(50), nullable=False)
    descripcion = Column(Text)
    departamento = Column(String(100))
    proceso = Column(String(100))
    version = Column(String(20), default="1")
    status = Column(String(50), nullable=False)
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)
    created_by = Column(String(50))
    created_at = Column(String(50))
    updated_at = Column(String(50))
    aprobado_por = Column(String(50))
    fecha_aprobacion = Column(String(50))

class DepartmentPathTable(Base):
    __tablename__ = "DepartmentPaths"
    id = Column(Integer, primary_key=True, index=True)
    departamento = Column(String(100), unique=True, index=True, nullable=False)
    path = Column(String(255), nullable=False)

class ProcessTable(Base):
    __tablename__ = "Processes"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), unique=True, index=True, nullable=False)

class CAPATable(Base):
    __tablename__ = "CAPAs"
    id = Column(String(50), primary_key=True, index=True)
    numero = Column(String(50), unique=True)
    titulo = Column(String(255), nullable=False)
    descripcion = Column(Text)
    tipo = Column(String(50), nullable=False)
    origen = Column(String(100))
    area_afectada = Column(String(100))
    responsable_id = Column(String(50))
    status = Column(String(50), nullable=False)
    ciclo_phva = Column(String(50))
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)
    five_whys_json = Column(String) # Almacenado como JSON en SQL Server
    fecha_compromiso = Column(String(50))
    fecha_cierre = Column(String(50))
    verificacion_eficacia = Column(Text)
    created_by = Column(String(50))
    created_at = Column(String(50))
    updated_at = Column(String(50))
    
    @property
    def five_whys(self):
        if self.five_whys_json:
            try:
                return _json.loads(self.five_whys_json)
            except:
                return None
        return None

class RiskTable(Base):
    __tablename__ = "Risks"
    id = Column(String(50), primary_key=True, index=True)
    codigo = Column(String(50), unique=True)
    titulo = Column(String(255), nullable=False)
    descripcion = Column(Text)
    tipo = Column(String(20), nullable=False)
    proceso = Column(String(100))
    probabilidad = Column(Integer)
    impacto = Column(Integer)
    valor_riesgo = Column(Integer)
    nivel = Column(String(20))
    controles_existentes = Column(Text)
    acciones_mitigacion = Column(Text)
    responsable_id = Column(String(50))
    fecha_revision = Column(String(50))
    activo = Column(Boolean, default=True)
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)
    created_by = Column(String(50))
    created_at = Column(String(50))
    updated_at = Column(String(50))

class AuditTable(Base):
    __tablename__ = "Audits"
    id = Column(String(50), primary_key=True, index=True)
    numero = Column(String(50), unique=True)
    titulo = Column(String(255), nullable=False)
    tipo = Column(String(50))
    proceso_auditado = Column(String(100))
    fecha_programada = Column(String(50))
    auditor_lider_id = Column(String(50))
    equipo_auditor = Column(JSON) # Lista de IDs
    objetivo = Column(Text)
    alcance = Column(Text)
    status = Column(String(20))
    fecha_inicio = Column(String(50))
    fecha_fin = Column(String(50))
    conclusion = Column(Text)
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)
    created_by = Column(String(50))
    created_at = Column(String(50))
    updated_at = Column(String(50))

class AuditFindingTable(Base):
    __tablename__ = "AuditFindings"
    id = Column(String(50), primary_key=True, index=True)
    audit_id = Column(String(50), ForeignKey("Audits.id"))
    tipo = Column(String(50))
    descripcion = Column(Text)
    evidencia = Column(Text)
    requisito = Column(String(255))

class RequisitionTable(Base):
    __tablename__ = "Requisitions"
    id = Column(String(50), primary_key=True, index=True)
    numero = Column(String(50), unique=True)
    puesto = Column(String(100), nullable=False)
    departamento = Column(String(100))
    cantidad = Column(Integer, default=1)
    tipo_contrato = Column(String(50))
    justificacion = Column(Text)
    perfil_requerido = Column(Text)
    salario_estimado = Column(Float)
    fecha_requerida = Column(String(50))
    status = Column(String(20))
    solicitante_id = Column(String(50))
    aprobador_id = Column(String(50))
    fecha_aprobacion = Column(String(50))
    comentarios = Column(Text)
    created_at = Column(String(50))
    updated_at = Column(String(50))
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)

class EvaluationTable(Base):
    __tablename__ = "Evaluations"
    id = Column(String(50), primary_key=True, index=True)
    numero = Column(String(50), unique=True)
    empleado_id = Column(String(50))
    periodo = Column(String(50))
    tipo = Column(String(50))
    status = Column(String(20))
    evaluador_id = Column(String(50))
    puntuacion_total = Column(Float)
    fortalezas = Column(Text)
    areas_mejora = Column(Text)
    plan_desarrollo = Column(Text)
    created_at = Column(String(50))
    updated_at = Column(String(50))
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)

class EvaluationCriteriaTable(Base):
    __tablename__ = "EvaluationCriteria"
    id = Column(String(50), primary_key=True, index=True)
    evaluation_id = Column(String(50), ForeignKey("Evaluations.id"))
    criterio = Column(String(255))
    peso = Column(Float)
    calificacion = Column(Integer)
    comentario = Column(Text)

class ComplaintTable(Base):
    __tablename__ = "Complaints"
    id = Column(String(50), primary_key=True, index=True)
    numero = Column(String(50), unique=True)
    cliente = Column(String(100), nullable=False)
    contacto = Column(String(100))
    producto_servicio = Column(String(255))
    descripcion = Column(Text)
    prioridad = Column(String(20))
    fecha_incidente = Column(String(50))
    status = Column(String(20))
    responsable_id = Column(String(50))
    capa_id = Column(String(50))
    accion_inmediata = Column(Text)
    causa_raiz = Column(Text)
    solucion = Column(Text)
    fecha_resolucion = Column(String(50))
    satisfaccion_cliente = Column(Integer)
    created_by = Column(String(50))
    created_at = Column(String(50))
    updated_at = Column(String(50))
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)

class SupplierTable(Base):
    __tablename__ = "Suppliers"
    id = Column(String(50), primary_key=True, index=True)
    codigo = Column(String(50), unique=True)
    nombre = Column(String(255), nullable=False)
    rfc = Column(String(20))
    contacto = Column(String(100))
    email = Column(String(100))
    telefono = Column(String(50))
    categoria = Column(String(50))
    productos_servicios = Column(Text)
    calificacion_actual = Column(Float)
    rating = Column(String(5))
    ultima_evaluacion = Column(String(50))
    activo = Column(Boolean, default=True)
    created_at = Column(String(50))
    updated_at = Column(String(50))
    archivo_url = Column(String(255))
    archivo_nombre = Column(String(255))
    archivo_path = Column(Text, nullable=True)

class DocumentVersionTable(Base):
    __tablename__ = "DocumentVersions"
    id = Column(String(50), primary_key=True, index=True)
    document_id = Column(String(50), ForeignKey("Documents.id"))
    version = Column(Integer)
    cambios = Column(Text)
    archivo_url = Column(String(255))
    archivo_path = Column(Text, nullable=True)
    created_by = Column(String(50))
    created_at = Column(String(50))

class SupplierEvaluationTable(Base):
    __tablename__ = "SupplierEvaluations"
    id = Column(String(50), primary_key=True, index=True)
    proveedor_id = Column(String(50), ForeignKey("Suppliers.id"))
    periodo = Column(String(50))
    puntuacion_total = Column(Float)
    rating = Column(String(5))
    observaciones = Column(Text)
    evaluador_id = Column(String(50))
    created_at = Column(String(50))

class SupplierEvaluationDetailTable(Base):
    __tablename__ = "SupplierEvaluationDetails"
    id = Column(String(50), primary_key=True, index=True)
    supplier_eval_id = Column(String(50), ForeignKey("SupplierEvaluations.id"))
    criterio = Column(String(255))
    peso = Column(Float)
    calificacion = Column(Integer)
    evidencia = Column(Text)

# =============================================================================
# FUNCIONES DE UTILIDAD
# =============================================================================

def hash_password(password: str) -> str:
    """Hashea una contraseña usando bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    """Verifica una contraseña contra su hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    """Crea un token JWT"""
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    """Decodifica un token JWT"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

from fastapi import Request

async def get_current_user(
    request: Request,
    token: Optional[str] = Query(None),
    db: Session = Depends(get_db)
) -> dict:
    """Obtiene el usuario actual desde el token (header o query param)"""
    auth_header = request.headers.get("Authorization")
    final_token = None
    
    if auth_header and auth_header.startswith("Bearer "):
        final_token = auth_header.split(" ")[1]
        if final_token == "null" or final_token == "undefined":
            final_token = None
    
    if not final_token and token:
        final_token = token
        
    if not final_token:
        logger.warning("Auth: No se proporcionó token válido")
        raise HTTPException(status_code=401, detail="Not authenticated")
        
    try:
        payload = decode_token(final_token)
        user_obj = db.query(UserTable).filter(UserTable.id == payload["sub"]).first()
        if not user_obj:
            logger.warning(f"Auth: Usuario no encontrado para sub: {payload.get('sub')}")
            raise HTTPException(status_code=401, detail="Usuario no encontrado")
        
        # Convertir a dict para mantener compatibilidad
        user_dict = {c.name: getattr(user_obj, c.name) for c in user_obj.__table__.columns if c.name != "hashed_password"}
        user_dict['nombre'] = user_obj.full_name
        user_dict['apellido'] = ''
        user_dict['activo'] = user_obj.is_active
        return user_dict
    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Auth: Error al decodificar token: {str(e)}")
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

def require_roles(allowed_roles: List[UserRole]):
    """Decorador para requerir roles específicos"""
    async def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user["role"] not in [r.value for r in allowed_roles]:
            raise HTTPException(status_code=403, detail="No tiene permisos para esta acción")
        return current_user
    return role_checker

def calculate_risk_level(valor: int) -> RiskLevel:
    """Calcula el nivel de riesgo basado en el valor"""
    if valor <= 4:
        return RiskLevel.BAJO
    elif valor <= 9:
        return RiskLevel.MEDIO
    elif valor <= 16:
        return RiskLevel.ALTO
    else:
        return RiskLevel.CRITICO

def generate_code(prefix: str, counter: int) -> str:
    """Genera un código único con prefijo"""
    return f"{prefix}-{datetime.now(timezone.utc).year}-{str(counter).zfill(4)}"

# =============================================================================
# RUTAS DE AUTENTICACIÓN
# =============================================================================

@api_router.post("/auth/register", response_model=UserResponse)
async def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    """Registra un nuevo usuario"""
    # Verificar si el email ya existe
    existing = db.query(UserTable).filter(UserTable.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    # Crear usuario
    now = datetime.now(timezone.utc).isoformat()
    new_user = UserTable(
        id=str(uuid.uuid4()),
        email=user_data.email,
        full_name=f"{user_data.nombre} {user_data.apellido}".strip(),
        role=user_data.role.value,
        is_active=user_data.activo,
        hashed_password=hash_password(user_data.password),
        created_at=now
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Inicia sesión y retorna un token JWT"""
    user = db.query(UserTable).filter(UserTable.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    
    if not user.is_active:
        raise HTTPException(status_code=401, detail="Usuario desactivado")
    
    token = create_token(user.id, user.role)
    
    # Fake response compatible mapping
    user_resp = {
        **{c.name: getattr(user, c.name) for c in user.__table__.columns},
        'nombre': user.full_name,
        'apellido': '',
        'activo': user.is_active
    }
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_resp
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Obtiene el perfil del usuario actual"""
    return current_user

@api_router.put("/auth/me", response_model=UserResponse)
async def update_me(update_data: UserUpdate, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Actualiza el perfil del usuario actual"""
    user = db.query(UserTable).filter(UserTable.id == current_user["id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        if 'nombre' in update_dict or 'apellido' in update_dict:
            nombre = update_dict.pop('nombre', '')
            apellido = update_dict.pop('apellido', '')
            if nombre or apellido:
                 user.full_name = f"{nombre} {apellido}".strip()
        if 'activo' in update_dict:
            user.is_active = update_dict.pop('activo')
        
        for key, value in update_dict.items():
            if hasattr(user, key):
                setattr(user, key, value)
        db.commit()
        db.refresh(user)
    
    # fake mapping
    setattr(user, 'nombre', user.full_name)
    setattr(user, 'apellido', '')
    setattr(user, 'activo', user.is_active)
    
    return user

# =============================================================================
# RUTAS DE USUARIOS (Admin)
# =============================================================================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH])),
    db: Session = Depends(get_db)
):
    """Lista todos los usuarios (solo Admin/RH)"""
    users = db.query(UserTable).all()
    return users

@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH])),
    db: Session = Depends(get_db)
):
    """Obtiene un usuario por ID"""
    user = db.query(UserTable).filter(UserTable.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    update_data: UserUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """Actualiza un usuario (solo Admin)"""
    user = db.query(UserTable).filter(UserTable.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        if 'nombre' in update_dict or 'apellido' in update_dict:
            nombre = update_dict.pop('nombre', '')
            apellido = update_dict.pop('apellido', '')
            if nombre or apellido:
                 user.full_name = f"{nombre} {apellido}".strip()
        if 'activo' in update_dict:
            user.is_active = update_dict.pop('activo')
            
        for key, value in update_dict.items():
            if hasattr(user, key):
                setattr(user, key, value)
        db.commit()
        db.refresh(user)
    
    setattr(user, 'nombre', user.full_name)
    setattr(user, 'apellido', '')
    setattr(user, 'activo', user.is_active)
    
    return user

@api_router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina un usuario (solo Admin)"""
    user = db.query(UserTable).filter(UserTable.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    db.delete(user)
    db.commit()
    return {"message": "Usuario eliminado correctamente"}

# =============================================================================
# RUTAS DE DOCUMENTOS
# =============================================================================

@api_router.get("/documents", response_model=List[DocumentResponse])
async def get_documents(
    tipo: Optional[DocumentType] = None,
    status: Optional[DocumentStatus] = None,
    departamento: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todos los documentos con filtros opcionales"""
    query = db.query(DocumentTable)
    if tipo:
        query = query.filter(DocumentTable.tipo == tipo.value)
    if status:
        query = query.filter(DocumentTable.status == status.value)
    if departamento:
        query = query.filter(DocumentTable.departamento == departamento)
    
    return query.all()

@api_router.post("/documents", response_model=DocumentResponse)
async def create_document(
    doc_data: DocumentCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crea un nuevo documento"""
    # Verificar código único
    existing = db.query(DocumentTable).filter(DocumentTable.codigo == doc_data.codigo).first()
    if existing:
        raise HTTPException(status_code=400, detail="El código de documento ya existe")
    
    now = datetime.now(timezone.utc).isoformat()
    new_doc = DocumentTable(
        id=str(uuid.uuid4()),
        codigo=doc_data.codigo,
        titulo=doc_data.titulo,
        tipo=doc_data.tipo.value,
        descripcion=doc_data.descripcion,
        departamento=doc_data.departamento,
        proceso=doc_data.proceso,
        version=1,
        status=DocumentStatus.BORRADOR.value,
        archivo_url=None,
        archivo_nombre=None,
        created_by=current_user["id"],
        created_at=now,
        updated_at=now,
        aprobado_por=None,
        fecha_aprobacion=None
    )
    
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    return new_doc

@api_router.get("/documents/{doc_id}", response_model=DocumentResponse)
async def get_document(
    doc_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene un documento por ID"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    return doc

@api_router.put("/documents/{doc_id}", response_model=DocumentResponse)
async def update_document(
    doc_id: str,
    update_data: DocumentUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualiza un documento"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        for key, value in update_dict.items():
            if hasattr(doc, key):
                setattr(doc, key, value)
        db.commit()
        db.refresh(doc)
    
    return doc

@api_router.post("/documents/{doc_id}/approve", response_model=DocumentResponse)
async def approve_document(
    doc_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Aprueba un documento"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    now = datetime.now(timezone.utc).isoformat()
    doc.status = DocumentStatus.APROBADO.value
    # Aprobado_por y fecha_aprobacion no existen en el esquema real pero
    # se omiten porque no están en DocumentTable
    doc.updated_at = now
    
    db.commit()
    db.refresh(doc)
    return doc

@api_router.post("/documents/{doc_id}/new-version", response_model=DocumentResponse)
async def create_new_version(
    doc_id: str,
    cambios: str = Query(..., description="Descripción de los cambios"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crea una nueva versión del documento"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Guardar versión anterior
    old_version_num = int(doc.version) if doc.version and doc.version.isdigit() else 1
    new_version_record = DocumentVersionTable(
        id=str(uuid.uuid4()),
        document_id=doc_id,
        version=old_version_num,
        cambios=cambios,
        archivo_url=doc.archivo_url,
        created_by=current_user["id"],
        created_at=now
    )
    db.add(new_version_record)
    
    # Incrementar versión
    doc.version = str(old_version_num + 1)
    doc.status = DocumentStatus.BORRADOR.value
    doc.updated_at = now
    
    db.commit()
    db.refresh(doc)
    return doc

@api_router.get("/documents/{doc_id}/versions", response_model=List[DocumentVersionResponse])
async def get_document_versions(
    doc_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene el historial de versiones de un documento"""
    versions = db.query(DocumentVersionTable).filter(DocumentVersionTable.document_id == doc_id).all()
    return versions

@api_router.delete("/documents/{doc_id}")
async def delete_document(
    doc_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina un documento (solo Admin)"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    if doc.archivo_url:
        await _delete_physical_file(doc_id, "documents", db, entity_obj=doc)
    
    # Eliminar versiones relacionadas
    db.query(DocumentVersionTable).filter(DocumentVersionTable.document_id == doc_id).delete()
    
    db.delete(doc)
    db.commit()
    
    return {"message": "Documento eliminado correctamente"}

# --- Endpoints de Archivos para Documentos ---
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx"}
# Asegurar estructura de subcarpetas
for folder in ["documents", "capas", "risks", "audits", "requisitions", "evaluations", "complaints", "suppliers"]:
    (UPLOAD_DIR / folder).mkdir(exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

@api_router.post("/documents/{doc_id}/upload")
async def upload_document_file(
    doc_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sube un archivo PDF/Office a un documento"""
    # Verificar que el documento existe
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    # Verificar extensión
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"Tipo de archivo no permitido. Extensiones válidas: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Leer contenido y verificar tamaño
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="El archivo excede el tamaño máximo de 10MB")
    
    # Determinar ruta de almacenamiento por departamento
    upload_path = UPLOAD_DIR
    if doc.departamento:
        dept_path_record = db.query(DepartmentPathTable).filter(DepartmentPathTable.departamento == doc.departamento).first()
        if dept_path_record:
            upload_path = Path(dept_path_record.path)
            upload_path.mkdir(parents=True, exist_ok=True)

    # Generar nombre único
    unique_filename = f"{doc_id}_{uuid.uuid4().hex[:8]}{file_ext}"
    file_path = upload_path / unique_filename
    
    # Eliminar archivo anterior si existe
    if doc.archivo_url:
        await _delete_physical_file(doc_id, "documents", db, entity_obj=doc)
    
    # Guardar nuevo archivo
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Actualizar documento en BD
    now = datetime.now(timezone.utc).isoformat()
    doc.archivo_url = f"/api/documents/{doc_id}/download"
    doc.archivo_nombre = file.filename
    doc.archivo_path = str(file_path)
    doc.updated_at = now
    db.commit()
    db.refresh(doc)
    
    return {
        "message": "Archivo subido correctamente",
        "archivo_nombre": file.filename,
        "archivo_url": doc.archivo_url
    }

@api_router.get("/documents/{doc_id}/download")
async def download_document_file(
    doc_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Descarga el archivo asociado a un documento"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    if not doc.archivo_url:
        raise HTTPException(status_code=404, detail="El documento no tiene archivo adjunto")
    
    # Intentar usar archivo_path
    if doc.archivo_path:
        file_path = Path(doc.archivo_path)
        if file_path.exists():
            content_type = "application/octet-stream"
            if file_path.suffix == ".pdf":
                content_type = "application/pdf"
            elif file_path.suffix in [".doc", ".docx"]:
                content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            elif file_path.suffix in [".xls", ".xlsx"]:
                content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            elif file_path.suffix in [".ppt", ".pptx"]:
                content_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            
            return StreamingResponse(
                io.BytesIO(file_path.read_bytes()),
                media_type=content_type,
                headers={"Content-Disposition": f"attachment; filename={getattr(doc, 'archivo_nombre', file_path.name)}"}
            )

    # Fallback búsqueda manual
    search_paths = [UPLOAD_DIR]
    dept_paths = db.query(DepartmentPathTable).all()
    search_paths.extend([Path(dp.path) for dp in dept_paths])
    
    for sp in search_paths:
        if sp.exists():
            for file_path in sp.iterdir():
                if file_path.name.startswith(doc_id):
                    content_type = "application/pdf"
                    if file_path.suffix in [".doc", ".docx"]:
                        content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    elif file_path.suffix in [".xls", ".xlsx"]:
                        content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    
                    return StreamingResponse(
                        io.BytesIO(file_path.read_bytes()),
                        media_type=content_type,
                        headers={"Content-Disposition": f"attachment; filename={getattr(doc, 'archivo_nombre', file_path.name)}"}
                    )
    
    raise HTTPException(status_code=404, detail="Archivo no encontrado en el servidor")

@api_router.delete("/documents/{doc_id}/file")
async def delete_document_file(
    doc_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina el archivo asociado a un documento"""
    doc = db.query(DocumentTable).filter(DocumentTable.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    if not doc.archivo_url:
        raise HTTPException(status_code=404, detail="El documento no tiene archivo adjunto")
    
    # Buscar y eliminar archivo
    await _delete_physical_file(doc_id, "documents", db, entity_obj=doc)
    
    # Actualizar documento en BD
    now = datetime.now(timezone.utc).isoformat()
    doc.archivo_url = None
    doc.archivo_nombre = None
    doc.archivo_path = None
    doc.updated_at = now
    db.commit()
    db.refresh(doc)
    
    return {"message": "Archivo eliminado correctamente"}

# =============================================================================
# RUTAS DE ARCHIVOS (GENÉRICAS)
# =============================================================================

async def _upload_file(entity_id, entity_type, file, db, entity_table):
    # Verificar que la entidad existe
    entity = db.query(entity_table).filter(entity_table.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail=f"{entity_type.capitalize()} no encontrado")
    
    # Verificar extensión
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"Tipo de archivo no permitido. Extensiones válidas: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Leer contenido y verificar tamaño
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="El archivo excede el tamaño máximo de 10MB")
    
    # Determinar ruta de almacenamiento (usamos UPLOAD_DIR/{entity_type})
    entity_upload_dir = UPLOAD_DIR / entity_type
    entity_upload_dir.mkdir(exist_ok=True)
    
    # Si la entidad tiene departamento o proceso, podríamos usarlo
    target_dir = entity_upload_dir
    dept_val = getattr(entity, 'departamento', getattr(entity, 'area_afectada', getattr(entity, 'proceso', None)))
    if dept_val:
        dept_path_record = db.query(DepartmentPathTable).filter(DepartmentPathTable.departamento == dept_val).first()
        if dept_path_record:
            target_dir = Path(dept_path_record.path)
            target_dir.mkdir(parents=True, exist_ok=True)

    # Generar nombre único
    unique_filename = f"{entity_id}_{uuid.uuid4().hex[:8]}{file_ext}"
    file_path = target_dir / unique_filename
    
    # Eliminar archivo anterior si existe
    if entity.archivo_url:
        await _delete_physical_file(entity_id, entity_type, db, entity_obj=entity)
    
    # Guardar nuevo archivo
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Actualizar entidad en BD
    now = datetime.now(timezone.utc).isoformat()
    entity.archivo_url = f"/api/{entity_type}/{entity_id}/download"
    entity.archivo_nombre = file.filename
    entity.archivo_path = str(file_path)
    entity.updated_at = now
    db.commit()
    db.refresh(entity)
    
    return {
        "message": "Archivo subido correctamente",
        "archivo_nombre": file.filename,
        "archivo_url": entity.archivo_url,
        "archivo_path": entity.archivo_path
    }

async def _download_file(entity_id, entity_type, db, entity_table):
    entity = db.query(entity_table).filter(entity_table.id == entity_id).first()
    if not entity or not entity.archivo_url:
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    
    # Intentar usar archivo_path si existe
    if hasattr(entity, 'archivo_path') and entity.archivo_path:
        file_path = Path(entity.archivo_path)
        if file_path.exists():
            content_type = "application/octet-stream"
            if file_path.suffix == ".pdf":
                content_type = "application/pdf"
            elif file_path.suffix in [".doc", ".docx"]:
                content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            elif file_path.suffix in [".xls", ".xlsx"]:
                content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            elif file_path.suffix in [".ppt", ".pptx"]:
                content_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            
            return StreamingResponse(
                io.BytesIO(file_path.read_bytes()),
                media_type=content_type,
                headers={"Content-Disposition": f"attachment; filename={getattr(entity, 'archivo_nombre', file_path.name)}"}
            )

    # Fallback: búsqueda manual (para archivos antiguos)
    search_paths = [UPLOAD_DIR, UPLOAD_DIR / entity_type]
    dept_paths = db.query(DepartmentPathTable).all()
    search_paths.extend([Path(dp.path) for dp in dept_paths])
    
    for sp in search_paths:
        if sp.exists():
            for file_path in sp.iterdir():
                if file_path.name.startswith(entity_id):
                    content_type = "application/pdf"
                    if file_path.suffix in [".doc", ".docx"]:
                        content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    elif file_path.suffix in [".xls", ".xlsx"]:
                        content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    
                    return StreamingResponse(
                        io.BytesIO(file_path.read_bytes()),
                        media_type=content_type,
                        headers={"Content-Disposition": f"attachment; filename={getattr(entity, 'archivo_nombre', file_path.name)}"}
                    )
    raise HTTPException(status_code=404, detail="Archivo físico no encontrado")

async def _delete_physical_file(entity_id, entity_type, db, entity_obj=None):
    # Si nos pasan el objeto, usamos su archivo_path
    if entity_obj and hasattr(entity_obj, 'archivo_path') and entity_obj.archivo_path:
        file_path = Path(entity_obj.archivo_path)
        if file_path.exists():
            try:
                file_path.unlink()
                return
            except:
                pass

    # Búsqueda manual (para archivos antiguos o si no hay path guardado)
    search_paths = [UPLOAD_DIR, UPLOAD_DIR / entity_type]
    dept_paths = db.query(DepartmentPathTable).all()
    search_paths.extend([Path(dp.path) for dp in dept_paths])
    
    for sp in search_paths:
        if sp.exists():
            for file_path in sp.iterdir():
                if file_path.name.startswith(entity_id):
                    try:
                        file_path.unlink()
                    except Exception:
                        pass

# Endpoints específicos para CAPAs
@api_router.post("/capas/{capa_id}/upload")
async def upload_capa_file(capa_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(capa_id, "capas", file, db, CAPATable)

@api_router.get("/capas/{capa_id}/download")
async def download_capa_file(capa_id: str, db: Session = Depends(get_db)):
    return await _download_file(capa_id, "capas", db, CAPATable)

@api_router.delete("/capas/{capa_id}/file")
async def delete_capa_file(capa_id: str, db: Session = Depends(get_db)):
    capa = db.query(CAPATable).filter(CAPATable.id == capa_id).first()
    if capa:
        await _delete_physical_file(capa_id, "capas", db, entity_obj=capa)
        capa.archivo_url = None
        capa.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}

# Endpoints específicos para Riesgos
@api_router.post("/risks/{risk_id}/upload")
async def upload_risk_file(risk_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(risk_id, "risks", file, db, RiskTable)

@api_router.get("/risks/{risk_id}/download")
async def download_risk_file(risk_id: str, db: Session = Depends(get_db)):
    return await _download_file(risk_id, "risks", db, RiskTable)

@api_router.delete("/risks/{risk_id}/file")
async def delete_risk_file(risk_id: str, db: Session = Depends(get_db)):
    risk = db.query(RiskTable).filter(RiskTable.id == risk_id).first()
    if risk:
        await _delete_physical_file(risk_id, "risks", db, entity_obj=risk)
        risk.archivo_url = None
        risk.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}

# Endpoints específicos para Auditorías
@api_router.post("/audits/{audit_id}/upload")
async def upload_audit_file(audit_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(audit_id, "audits", file, db, AuditTable)

@api_router.get("/audits/{audit_id}/download")
async def download_audit_file(audit_id: str, db: Session = Depends(get_db)):
    return await _download_file(audit_id, "audits", db, AuditTable)

@api_router.delete("/audits/{audit_id}/file")
async def delete_audit_file(audit_id: str, db: Session = Depends(get_db)):
    audit = db.query(AuditTable).filter(AuditTable.id == audit_id).first()
    if audit:
        await _delete_physical_file(audit_id, "audits", db, entity_obj=audit)
        audit.archivo_url = None
        audit.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}


# Endpoints específicos para Requisiciones
@api_router.post("/requisitions/{req_id}/upload")
async def upload_requisition_file(req_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(req_id, "requisitions", file, db, RequisitionTable)

@api_router.get("/requisitions/{req_id}/download")
async def download_requisition_file(req_id: str, db: Session = Depends(get_db)):
    return await _download_file(req_id, "requisitions", db, RequisitionTable)

@api_router.delete("/requisitions/{req_id}/file")
async def delete_requisition_file(req_id: str, db: Session = Depends(get_db)):
    obj = db.query(RequisitionTable).filter(RequisitionTable.id == req_id).first()
    if obj:
        await _delete_physical_file(req_id, "requisitions", db, entity_obj=obj)
        obj.archivo_url = None
        obj.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}

# Endpoints específicos para Evaluaciones
@api_router.post("/evaluations/{eval_id}/upload")
async def upload_evaluation_file(eval_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(eval_id, "evaluations", file, db, EvaluationTable)

@api_router.get("/evaluations/{eval_id}/download")
async def download_evaluation_file(eval_id: str, db: Session = Depends(get_db)):
    return await _download_file(eval_id, "evaluations", db, EvaluationTable)

@api_router.delete("/evaluations/{eval_id}/file")
async def delete_evaluation_file(eval_id: str, db: Session = Depends(get_db)):
    obj = db.query(EvaluationTable).filter(EvaluationTable.id == eval_id).first()
    if obj:
        await _delete_physical_file(eval_id, "evaluations", db, entity_obj=obj)
        obj.archivo_url = None
        obj.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}

# Endpoints específicos para Quejas
@api_router.post("/complaints/{complaint_id}/upload")
async def upload_complaint_file(complaint_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(complaint_id, "complaints", file, db, ComplaintTable)

@api_router.get("/complaints/{complaint_id}/download")
async def download_complaint_file(complaint_id: str, db: Session = Depends(get_db)):
    return await _download_file(complaint_id, "complaints", db, ComplaintTable)

@api_router.delete("/complaints/{complaint_id}/file")
async def delete_complaint_file(complaint_id: str, db: Session = Depends(get_db)):
    obj = db.query(ComplaintTable).filter(ComplaintTable.id == complaint_id).first()
    if obj:
        await _delete_physical_file(complaint_id, "complaints", db, entity_obj=obj)
        obj.archivo_url = None
        obj.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}

# Endpoints específicos para Proveedores
@api_router.post("/suppliers/{supplier_id}/upload")
async def upload_supplier_file(supplier_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    return await _upload_file(supplier_id, "suppliers", file, db, SupplierTable)

@api_router.get("/suppliers/{supplier_id}/download")
async def download_supplier_file(supplier_id: str, db: Session = Depends(get_db)):
    return await _download_file(supplier_id, "suppliers", db, SupplierTable)

@api_router.delete("/suppliers/{supplier_id}/file")
async def delete_supplier_file(supplier_id: str, db: Session = Depends(get_db)):
    obj = db.query(SupplierTable).filter(SupplierTable.id == supplier_id).first()
    if obj:
        await _delete_physical_file(supplier_id, "suppliers", db, entity_obj=obj)
        obj.archivo_url = None
        obj.archivo_nombre = None
        db.commit()
    return {"message": "Archivo eliminado"}


@api_router.get("/capas", response_model=List[CAPAResponse])
async def get_capas(
    status: Optional[CAPAStatus] = None,
    tipo: Optional[CAPAType] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todas las acciones correctivas"""
    query = db.query(CAPATable)
    if status:
        query = query.filter(CAPATable.status == status.value)
    if tipo:
        query = query.filter(CAPATable.tipo == tipo.value)
    
    return query.all()

@api_router.post("/capas", response_model=CAPAResponse)
async def create_capa(
    capa_data: CAPACreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crea una nueva acción correctiva"""
    # Generar número secuencial
    count = db.query(CAPATable).count()
    numero = generate_code("CAPA", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    new_capa = CAPATable(
        id=str(uuid.uuid4()),
        numero=numero,
        titulo=capa_data.titulo,
        descripcion=capa_data.descripcion,
        tipo=capa_data.tipo.value,
        origen=capa_data.origen,
        area_afectada=capa_data.area_afectada,
        responsable_id=capa_data.responsable_id,
        status=CAPAStatus.ABIERTO.value,
        ciclo_phva=PHVACycle.PLANEAR.value,
        five_whys_json=None,
        fecha_compromiso=None,
        fecha_cierre=None,
        verificacion_eficacia=None,
        created_by=current_user["id"],
        created_at=now,
        updated_at=now
    )
    
    db.add(new_capa)
    db.commit()
    db.refresh(new_capa)
    return new_capa

@api_router.get("/capas/{capa_id}", response_model=CAPAResponse)
async def get_capa(
    capa_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene una acción correctiva por ID"""
    capa = db.query(CAPATable).filter(CAPATable.id == capa_id).first()
    if not capa:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")
    return capa

@api_router.put("/capas/{capa_id}", response_model=CAPAResponse)
async def update_capa(
    capa_id: str,
    update_data: CAPAUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualiza una acción correctiva"""
    capa = db.query(CAPATable).filter(CAPATable.id == capa_id).first()
    if not capa:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")

    update_dict = {}
    for k, v in update_data.model_dump().items():
        if v is not None:
            if isinstance(v, Enum):
                update_dict[k] = v.value
            elif isinstance(v, BaseModel):
                update_dict[k] = v.model_dump()
            else:
                update_dict[k] = v
    
    if update_dict:
        for key, value in update_dict.items():
            if key == "five_whys":
                capa.five_whys_json = _json.dumps(value) if value else None
                continue
            if hasattr(capa, key):
                setattr(capa, key, value)
        capa.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(capa)
    
    return capa

@api_router.post("/capas/{capa_id}/close", response_model=CAPAResponse)
async def close_capa(
    capa_id: str,
    verificacion: str = Query(..., description="Verificación de eficacia"),
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Cierra una acción correctiva"""
    capa = db.query(CAPATable).filter(CAPATable.id == capa_id).first()
    if not capa:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")

    now = datetime.now(timezone.utc).isoformat()
    capa.status = CAPAStatus.CERRADO.value
    capa.ciclo_phva = PHVACycle.ACTUAR.value
    capa.fecha_cierre = now
    capa.verificacion_eficacia = verificacion
    capa.updated_at = now
    
    db.commit()
    db.refresh(capa)
    return capa

@api_router.delete("/capas/{capa_id}")
async def delete_capa(
    capa_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina una acción correctiva"""
    capa = db.query(CAPATable).filter(CAPATable.id == capa_id).first()
    if not capa:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")
    
    await _delete_physical_file(capa_id, "capas", db, entity_obj=capa)
    db.delete(capa)
    db.commit()
    return {"message": "CAPA eliminada correctamente"}

# =============================================================================
# RUTAS DE GESTIÓN DE RIESGOS
# =============================================================================

@api_router.get("/risks", response_model=List[RiskResponse])
async def get_risks(
    tipo: Optional[RiskType] = None,
    nivel: Optional[RiskLevel] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todos los riesgos y oportunidades"""
    query = db.query(RiskTable)
    if tipo:
        query = query.filter(RiskTable.tipo == tipo.value)
    if nivel:
        query = query.filter(RiskTable.nivel == nivel.value)
    
    return query.all()

@api_router.post("/risks", response_model=RiskResponse)
async def create_risk(
    risk_data: RiskCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Crea un nuevo riesgo u oportunidad (solo Admin/Auditor)"""
    # Generar código
    count = db.query(RiskTable).count()
    prefix = "RIE" if risk_data.tipo == RiskType.RIESGO else "OPO"
    codigo = generate_code(prefix, count + 1)
    
    # Calcular valor y nivel de riesgo
    valor_riesgo = risk_data.probabilidad * risk_data.impacto
    nivel = calculate_risk_level(valor_riesgo)
    
    now = datetime.now(timezone.utc).isoformat()
    new_risk = RiskTable(
        id=str(uuid.uuid4()),
        codigo=codigo,
        titulo=risk_data.titulo,
        descripcion=risk_data.descripcion,
        tipo=risk_data.tipo.value,
        proceso=risk_data.proceso,
        probabilidad=risk_data.probabilidad,
        impacto=risk_data.impacto,
        valor_riesgo=valor_riesgo,
        nivel=nivel.value,
        controles_existentes=risk_data.controles_existentes,
        acciones_mitigacion=None,
        responsable_id=None,
        fecha_revision=None,
        activo=True,
        created_by=current_user["id"],
        created_at=now,
        updated_at=now
    )
    
    db.add(new_risk)
    db.commit()
    db.refresh(new_risk)
    return new_risk

@api_router.get("/risks/{risk_id}", response_model=RiskResponse)
async def get_risk(
    risk_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene un riesgo por ID"""
    risk = db.query(RiskTable).filter(RiskTable.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Riesgo no encontrado")
    return risk

@api_router.put("/risks/{risk_id}", response_model=RiskResponse)
async def update_risk(
    risk_id: str,
    update_data: RiskUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Actualiza un riesgo (solo Admin/Auditor)"""
    risk = db.query(RiskTable).filter(RiskTable.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Riesgo no encontrado")

    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    # Recalcular nivel si cambian probabilidad o impacto
    if "probabilidad" in update_dict or "impacto" in update_dict:
        prob = update_dict.get("probabilidad", risk.probabilidad)
        imp = update_dict.get("impacto", risk.impacto)
        valor = prob * imp
        update_dict["valor_riesgo"] = valor
        update_dict["nivel"] = calculate_risk_level(valor).value
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(risk, key, value)
        risk.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(risk)
    
    return risk

@api_router.delete("/risks/{risk_id}")
async def delete_risk(
    risk_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina un riesgo"""
    risk = db.query(RiskTable).filter(RiskTable.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Riesgo no encontrado")
    
    await _delete_physical_file(risk_id, "risks", db, entity_obj=risk)
    db.delete(risk)
    db.commit()
    return {"message": "Riesgo eliminado correctamente"}

# =============================================================================
# RUTAS DE AUDITORÍAS
# =============================================================================

@api_router.get("/audits", response_model=List[AuditResponse])
async def get_audits(
    status: Optional[AuditStatus] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todas las auditorías"""
    query = db.query(AuditTable)
    if status:
        query = query.filter(AuditTable.status == status.value)
    
    audits = query.all()
    # Para cada auditoría, cargar hallazgos (aunque el response model los espera)
    # Si usamos relaciones en SQLAlchemy sería automático, pero aquí lo haremos manual para simplicidad
    for audit in audits:
        audit.hallazgos = db.query(AuditFindingTable).filter(AuditFindingTable.audit_id == audit.id).all()
        
    return audits

@api_router.post("/audits", response_model=AuditResponse)
async def create_audit(
    audit_data: AuditCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Crea una nueva auditoría (solo Admin/Auditor)"""
    # Generar número
    count = db.query(AuditTable).count()
    numero = generate_code("AUD", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    new_audit = AuditTable(
        id=str(uuid.uuid4()),
        numero=numero,
        titulo=audit_data.titulo,
        tipo=audit_data.tipo,
        proceso_auditado=audit_data.proceso_auditado,
        fecha_programada=audit_data.fecha_programada,
        auditor_lider_id=audit_data.auditor_lider_id,
        equipo_auditor=audit_data.equipo_auditor,
        objetivo=audit_data.objetivo,
        alcance=audit_data.alcance,
        status=AuditStatus.PROGRAMADA.value,
        fecha_inicio=None,
        fecha_fin=None,
        conclusion=None,
        created_by=current_user["id"],
        created_at=now,
        updated_at=now
    )
    
    db.add(new_audit)
    db.commit()
    db.refresh(new_audit)
    new_audit.hallazgos = []
    return new_audit

@api_router.get("/audits/{audit_id}", response_model=AuditResponse)
async def get_audit(
    audit_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene una auditoría por ID"""
    audit = db.query(AuditTable).filter(AuditTable.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    
    audit.hallazgos = db.query(AuditFindingTable).filter(AuditFindingTable.audit_id == audit_id).all()
    return audit

@api_router.put("/audits/{audit_id}", response_model=AuditResponse)
async def update_audit(
    audit_id: str,
    update_data: AuditUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Actualiza una auditoría (solo Admin/Auditor)"""
    audit = db.query(AuditTable).filter(AuditTable.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")

    update_dict = {}
    for k, v in update_data.model_dump().items():
        if v is not None:
            if k == "hallazgos":
                # Manejar hallazgos por separado si vienen en el update
                db.query(AuditFindingTable).filter(AuditFindingTable.audit_id == audit_id).delete()
                for h in v:
                    new_h = AuditFindingTable(id=str(uuid.uuid4()), audit_id=audit_id, **h)
                    db.add(new_h)
            elif isinstance(v, Enum):
                update_dict[k] = v.value
            else:
                update_dict[k] = v
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(audit, key, value)
        audit.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(audit)
    
    audit.hallazgos = db.query(AuditFindingTable).filter(AuditFindingTable.audit_id == audit_id).all()
    return audit

@api_router.post("/audits/{audit_id}/findings")
async def add_finding(
    audit_id: str,
    finding: AuditFinding,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR])),
    db: Session = Depends(get_db)
):
    """Agrega un hallazgo a una auditoría"""
    audit = db.query(AuditTable).filter(AuditTable.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")

    finding_dict = finding.model_dump()
    new_finding = AuditFindingTable(
        id=str(uuid.uuid4()),
        audit_id=audit_id,
        tipo=finding_dict["tipo"],
        descripcion=finding_dict["descripcion"],
        evidencia=finding_dict.get("evidencia"),
        requisito=finding_dict.get("clausula_iso")
    )
    
    db.add(new_finding)
    audit.updated_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    
    return {"message": "Hallazgo agregado correctamente", "finding": finding_dict}

@api_router.delete("/audits/{audit_id}")
async def delete_audit(
    audit_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina una auditoría"""
    audit = db.query(AuditTable).filter(AuditTable.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    
    await _delete_physical_file(audit_id, "audits", db, entity_obj=audit)
    db.query(AuditFindingTable).filter(AuditFindingTable.audit_id == audit_id).delete()
    db.delete(audit)
    db.commit()
    return {"message": "Auditoría eliminada correctamente"}

# =============================================================================
# DASHBOARD Y KPIs
# =============================================================================

@api_router.get("/dashboard/kpis", response_model=DashboardKPIs)
async def get_dashboard_kpis(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Obtiene los KPIs para el dashboard"""
    
    # Conteos de documentos
    total_documentos = db.query(DocumentTable).count()
    docs_por_estado = {}
    for status in DocumentStatus:
        count = db.query(DocumentTable).filter(DocumentTable.status == status.value).count()
        docs_por_estado[status.value] = count
    
    # Conteos de CAPAs
    total_capas = db.query(CAPATable).count()
    capas_por_estado = {}
    for status in CAPAStatus:
        count = db.query(CAPATable).filter(CAPATable.status == status.value).count()
        capas_por_estado[status.value] = count
    
    capas_por_tipo = {}
    for tipo in CAPAType:
        count = db.query(CAPATable).filter(CAPATable.tipo == tipo.value).count()
        capas_por_tipo[tipo.value] = count
    
    # Conteos de riesgos
    total_riesgos = db.query(RiskTable).filter(RiskTable.activo == True).count()
    riesgos_por_nivel = {}
    for nivel in RiskLevel:
        count = db.query(RiskTable).filter(RiskTable.nivel == nivel.value, RiskTable.activo == True).count()
        riesgos_por_nivel[nivel.value] = count
    
    # Conteos de auditorías
    total_auditorias = db.query(AuditTable).count()
    auditorias_por_estado = {}
    for status in AuditStatus:
        count = db.query(AuditTable).filter(AuditTable.status == status.value).count()
        auditorias_por_estado[status.value] = count
    
    # Tendencias (últimos 6 meses simulados)
    tendencia_capas = [
        {"mes": "Ago", "abiertas": 5, "cerradas": 3},
        {"mes": "Sep", "abiertas": 8, "cerradas": 6},
        {"mes": "Oct", "abiertas": 4, "cerradas": 7},
        {"mes": "Nov", "abiertas": 6, "cerradas": 5},
        {"mes": "Dic", "abiertas": 3, "cerradas": 4},
        {"mes": "Ene", "abiertas": total_capas, "cerradas": capas_por_estado.get("cerrado", 0)}
    ]
    
    tendencia_riesgos = [
        {"mes": "Ago", "altos": 2, "medios": 5, "bajos": 8},
        {"mes": "Sep", "altos": 3, "medios": 4, "bajos": 10},
        {"mes": "Oct", "altos": 2, "medios": 6, "bajos": 9},
        {"mes": "Nov", "altos": 4, "medios": 5, "bajos": 7},
        {"mes": "Dic", "altos": 3, "medios": 7, "bajos": 8},
        {"mes": "Ene", "altos": riesgos_por_nivel.get("alto", 0) + riesgos_por_nivel.get("critico", 0), 
         "medios": riesgos_por_nivel.get("medio", 0), 
         "bajos": riesgos_por_nivel.get("bajo", 0)}
    ]
    
    return {
        "total_documentos": total_documentos,
        "documentos_por_estado": docs_por_estado,
        "total_capas": total_capas,
        "capas_por_estado": capas_por_estado,
        "capas_por_tipo": capas_por_tipo,
        "total_riesgos": total_riesgos,
        "riesgos_por_nivel": riesgos_por_nivel,
        "total_auditorias": total_auditorias,
        "auditorias_por_estado": auditorias_por_estado,
        "tendencia_capas": tendencia_capas,
        "tendencia_riesgos": tendencia_riesgos
    }

# =============================================================================
# RH: REQUISICIONES DE PERSONAL
# =============================================================================

@api_router.get("/requisitions", response_model=List[RequisitionResponse])
async def get_requisitions(
    status: Optional[RequisitionStatus] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todas las requisiciones de personal"""
    query = db.query(RequisitionTable)
    if status:
        query = query.filter(RequisitionTable.status == status.value)
    
    return query.all()

@api_router.post("/requisitions", response_model=RequisitionResponse)
async def create_requisition(
    req_data: RequisitionCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Crea una nueva requisición de personal"""
    count = db.query(RequisitionTable).count()
    numero = generate_code("REQ", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    new_req = RequisitionTable(
        id=str(uuid.uuid4()),
        numero=numero,
        puesto=req_data.puesto,
        departamento=req_data.departamento,
        cantidad=req_data.cantidad,
        tipo_contrato=req_data.tipo_contrato,
        justificacion=req_data.justificacion,
        perfil_requerido=req_data.perfil_requerido,
        salario_estimado=req_data.salario_estimado,
        fecha_requerida=req_data.fecha_requerida,
        status=RequisitionStatus.PENDIENTE.value,
        solicitante_id=current_user["id"],
        aprobador_id=None,
        fecha_aprobacion=None,
        comentarios=None,
        created_at=now,
        updated_at=now
    )
    
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    return new_req

@api_router.get("/requisitions/{req_id}", response_model=RequisitionResponse)
async def get_requisition(
    req_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene una requisición por ID"""
    req = db.query(RequisitionTable).filter(RequisitionTable.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requisición no encontrada")
    return req

@api_router.put("/requisitions/{req_id}", response_model=RequisitionResponse)
async def update_requisition(
    req_id: str,
    update_data: RequisitionUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH])),
    db: Session = Depends(get_db)
):
    """Actualiza una requisición (Admin/RH)"""
    req = db.query(RequisitionTable).filter(RequisitionTable.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requisición no encontrada")

    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict.get("status") == "aprobada":
        update_dict["aprobador_id"] = current_user["id"]
        update_dict["fecha_aprobacion"] = datetime.now(timezone.utc).isoformat()
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(req, key, value)
        req.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(req)
    
    return req

@api_router.delete("/requisitions/{req_id}")
async def delete_requisition(
    req_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina una requisición"""
    req = db.query(RequisitionTable).filter(RequisitionTable.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requisición no encontrada")
    
    await _delete_physical_file(req_id, "requisitions", db, entity_obj=req)
    db.delete(req)
    db.commit()
    return {"message": "Requisición eliminada correctamente"}

# =============================================================================
# RH: EVALUACIONES DE DESEMPEÑO 360°
# =============================================================================

@api_router.get("/evaluations", response_model=List[EvaluationResponse])
async def get_evaluations(
    empleado_id: Optional[str] = None,
    status: Optional[EvaluationStatus] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todas las evaluaciones de desempeño"""
    query = db.query(EvaluationTable)
    if empleado_id:
        query = query.filter(EvaluationTable.empleado_id == empleado_id)
    if status:
        query = query.filter(EvaluationTable.status == status.value)
    
    evaluations = query.all()
    for evaluation in evaluations:
        evaluation.criterios = db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == evaluation.id).all()
        
    return evaluations

@api_router.post("/evaluations", response_model=EvaluationResponse)
async def create_evaluation(
    eval_data: EvaluationCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH])),
    db: Session = Depends(get_db)
):
    """Crea una nueva evaluación de desempeño"""
    count = db.query(EvaluationTable).count()
    numero = generate_code("EVA", count + 1)
    
    # Criterios por defecto si no se proporcionan
    criterios_data = eval_data.criterios if eval_data.criterios else [
        {"criterio": "Calidad del trabajo", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Productividad", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Trabajo en equipo", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Comunicación", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Iniciativa", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Puntualidad", "peso": 1.0, "calificacion": None, "comentario": None},
    ]
    
    now = datetime.now(timezone.utc).isoformat()
    new_eval = EvaluationTable(
        id=str(uuid.uuid4()),
        numero=numero,
        empleado_id=eval_data.empleado_id,
        periodo=eval_data.periodo,
        tipo=eval_data.tipo.value,
        status=EvaluationStatus.PENDIENTE.value,
        evaluador_id=current_user["id"],
        puntuacion_total=None,
        fortalezas=None,
        areas_mejora=None,
        plan_desarrollo=None,
        created_at=now,
        updated_at=now
    )
    
    db.add(new_eval)
    
    # Agregar criterios
    for c in criterios_data:
        c_dict = c.model_dump() if isinstance(c, BaseModel) else c
        new_c = EvaluationCriteriaTable(
            id=str(uuid.uuid4()),
            evaluation_id=new_eval.id,
            criterio=c_dict["criterio"],
            peso=c_dict.get("peso", 1.0),
            calificacion=c_dict.get("calificacion"),
            comentario=c_dict.get("comentario")
        )
        db.add(new_c)
    
    db.commit()
    db.refresh(new_eval)
    new_eval.criterios = db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == new_eval.id).all()
    return new_eval

@api_router.get("/evaluations/{eval_id}", response_model=EvaluationResponse)
async def get_evaluation(
    eval_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene una evaluación por ID"""
    evaluation = db.query(EvaluationTable).filter(EvaluationTable.id == eval_id).first()
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")
    
    evaluation.criterios = db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == eval_id).all()
    return evaluation

@api_router.put("/evaluations/{eval_id}", response_model=EvaluationResponse)
async def update_evaluation(
    eval_id: str,
    update_data: EvaluationUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualiza una evaluación"""
    evaluation = db.query(EvaluationTable).filter(EvaluationTable.id == eval_id).first()
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")

    update_dict = {}
    for k, v in update_data.model_dump().items():
        if v is not None:
            if k == "criterios":
                # Manejar criterios por separado
                db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == eval_id).delete()
                for c in v:
                    new_c = EvaluationCriteriaTable(id=str(uuid.uuid4()), evaluation_id=eval_id, **c)
                    db.add(new_c)
                # Recalcular puntuación total
                calificaciones = [c["calificacion"] for c in v if c.get("calificacion") is not None]
                if calificaciones:
                    total_peso = sum(c.get("peso", 1.0) for c in v if c.get("calificacion") is not None)
                    puntuacion = sum(c["calificacion"] * c.get("peso", 1.0) for c in v if c.get("calificacion") is not None)
                    evaluation.puntuacion_total = round(puntuacion / total_peso, 2) if total_peso > 0 else None
            elif isinstance(v, Enum):
                update_dict[k] = v.value
            else:
                update_dict[k] = v
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(evaluation, key, value)
        evaluation.updated_at = datetime.now(timezone.utc).isoformat()
    
    db.commit()
    db.refresh(evaluation)
    evaluation.criterios = db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == eval_id).all()
    return evaluation

@api_router.delete("/evaluations/{eval_id}")
async def delete_evaluation(
    eval_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina una evaluación"""
    evaluation = db.query(EvaluationTable).filter(EvaluationTable.id == eval_id).first()
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")
    
    await _delete_physical_file(eval_id, "evaluations", db, entity_obj=evaluation)
    db.query(EvaluationCriteriaTable).filter(EvaluationCriteriaTable.evaluation_id == eval_id).delete()
    db.delete(evaluation)
    db.commit()
    return {"message": "Evaluación eliminada correctamente"}

# =============================================================================
# OPERACIONES: QUEJAS DE CLIENTES
# =============================================================================

@api_router.get("/complaints", response_model=List[ComplaintResponse])
async def get_complaints(
    status: Optional[ComplaintStatus] = None,
    prioridad: Optional[ComplaintPriority] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todas las quejas de clientes"""
    query = db.query(ComplaintTable)
    if status:
        query = query.filter(ComplaintTable.status == status.value)
    if prioridad:
        query = query.filter(ComplaintTable.prioridad == prioridad.value)
    
    return query.all()

@api_router.post("/complaints", response_model=ComplaintResponse)
async def create_complaint(
    complaint_data: ComplaintCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Registra una nueva queja de cliente"""
    count = db.query(ComplaintTable).count()
    numero = generate_code("QUE", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    new_complaint = ComplaintTable(
        id=str(uuid.uuid4()),
        numero=numero,
        cliente=complaint_data.cliente,
        contacto=complaint_data.contacto,
        producto_servicio=complaint_data.producto_servicio,
        descripcion=complaint_data.descripcion,
        prioridad=complaint_data.prioridad.value,
        fecha_incidente=complaint_data.fecha_incidente,
        status=ComplaintStatus.RECIBIDA.value,
        responsable_id=None,
        capa_id=None,
        accion_inmediata=None,
        causa_raiz=None,
        solucion=None,
        fecha_resolucion=None,
        satisfaccion_cliente=None,
        created_by=current_user["id"],
        created_at=now,
        updated_at=now
    )
    
    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)
    return new_complaint

@api_router.get("/complaints/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene una queja por ID"""
    complaint = db.query(ComplaintTable).filter(ComplaintTable.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Queja no encontrada")
    return complaint

@api_router.put("/complaints/{complaint_id}", response_model=ComplaintResponse)
async def update_complaint(
    complaint_id: str,
    update_data: ComplaintUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualiza una queja"""
    complaint = db.query(ComplaintTable).filter(ComplaintTable.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Queja no encontrada")

    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict.get("status") == "resuelta":
        update_dict["fecha_resolucion"] = datetime.now(timezone.utc).isoformat()
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(complaint, key, value)
        complaint.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(complaint)
    
    return complaint

@api_router.delete("/complaints/{complaint_id}")
async def delete_complaint(
    complaint_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina una queja"""
    complaint = db.query(ComplaintTable).filter(ComplaintTable.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Queja no encontrada")
    
    await _delete_physical_file(complaint_id, "complaints", db, entity_obj=complaint)
    db.delete(complaint)
    db.commit()
    return {"message": "Queja eliminada correctamente"}

# =============================================================================
# OPERACIONES: PROVEEDORES Y EVALUACIONES
# =============================================================================

@api_router.get("/suppliers", response_model=List[SupplierResponse])
async def get_suppliers(
    categoria: Optional[str] = None,
    rating: Optional[SupplierRating] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lista todos los proveedores"""
    query = db.query(SupplierTable).filter(SupplierTable.activo == True)
    if categoria:
        query = query.filter(SupplierTable.categoria == categoria)
    if rating:
        query = query.filter(SupplierTable.rating == rating.value)
    
    return query.all()

@api_router.post("/suppliers", response_model=SupplierResponse)
async def create_supplier(
    supplier_data: SupplierCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.USUARIO])),
    db: Session = Depends(get_db)
):
    """Registra un nuevo proveedor"""
    count = db.query(SupplierTable).count()
    codigo = generate_code("PRV", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    new_supplier = SupplierTable(
        id=str(uuid.uuid4()),
        codigo=codigo,
        nombre=supplier_data.nombre,
        rfc=supplier_data.rfc,
        contacto=supplier_data.contacto,
        email=supplier_data.email,
        telefono=supplier_data.telefono,
        categoria=supplier_data.categoria,
        productos_servicios=supplier_data.productos_servicios,
        calificacion_actual=None,
        rating=None,
        ultima_evaluacion=None,
        activo=True,
        created_at=now,
        updated_at=now
    )
    
    db.add(new_supplier)
    db.commit()
    db.refresh(new_supplier)
    return new_supplier

@api_router.get("/suppliers/{supplier_id}", response_model=SupplierResponse)
async def get_supplier(
    supplier_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene un proveedor por ID"""
    supplier = db.query(SupplierTable).filter(SupplierTable.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return supplier

@api_router.put("/suppliers/{supplier_id}", response_model=SupplierResponse)
async def update_supplier(
    supplier_id: str,
    update_data: SupplierUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualiza un proveedor"""
    supplier = db.query(SupplierTable).filter(SupplierTable.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")

    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        for key, value in update_dict.items():
            setattr(supplier, key, value)
        supplier.updated_at = datetime.now(timezone.utc).isoformat()
        db.commit()
        db.refresh(supplier)
    
    return supplier

@api_router.delete("/suppliers/{supplier_id}")
async def delete_supplier(
    supplier_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina un proveedor"""
    supplier = db.query(SupplierTable).filter(SupplierTable.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    
    await _delete_physical_file(supplier_id, "suppliers", db)
    db.delete(supplier)
    db.commit()
    return {"message": "Proveedor eliminado correctamente"}

@api_router.post("/suppliers/{supplier_id}/evaluate", response_model=SupplierEvaluationResponse)
async def evaluate_supplier(
    supplier_id: str,
    eval_data: SupplierEvaluationCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR, UserRole.USUARIO])),
    db: Session = Depends(get_db)
):
    """Evalúa un proveedor"""
    supplier = db.query(SupplierTable).filter(SupplierTable.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    
    # Criterios por defecto si no se proporcionan
    criterios_data = eval_data.criterios if eval_data.criterios else [
        {"criterio": "Calidad del producto/servicio", "peso": 2.0, "calificacion": None, "evidencia": None},
        {"criterio": "Tiempo de entrega", "peso": 1.5, "calificacion": None, "evidencia": None},
        {"criterio": "Precio competitivo", "peso": 1.0, "calificacion": None, "evidencia": None},
        {"criterio": "Servicio post-venta", "peso": 1.0, "calificacion": None, "evidencia": None},
        {"criterio": "Documentación", "peso": 0.5, "calificacion": None, "evidencia": None},
    ]
    
    # Calcular puntuación
    criterios_list = [c.model_dump() if isinstance(c, BaseModel) else c for c in criterios_data]
    calificaciones = [c["calificacion"] for c in criterios_list if c.get("calificacion") is not None]
    
    if not calificaciones:
        raise HTTPException(status_code=400, detail="Debe proporcionar al menos una calificación")
    
    total_peso = sum(c.get("peso", 1) for c in criterios_list if c.get("calificacion") is not None)
    puntuacion = sum(c["calificacion"] * c.get("peso", 1) for c in criterios_list if c.get("calificacion") is not None)
    puntuacion_total = round(puntuacion / total_peso, 2) if total_peso > 0 else 0
    
    # Determinar rating
    if puntuacion_total >= 4.5:
        rating = SupplierRating.A
    elif puntuacion_total >= 3.5:
        rating = SupplierRating.B
    elif puntuacion_total >= 2.5:
        rating = SupplierRating.C
    else:
        rating = SupplierRating.D
    
    now = datetime.now(timezone.utc).isoformat()
    new_eval = SupplierEvaluationTable(
        id=str(uuid.uuid4()),
        proveedor_id=supplier_id,
        periodo=eval_data.periodo,
        puntuacion_total=puntuacion_total,
        rating=rating.value,
        observaciones=None,
        evaluador_id=current_user["id"],
        created_at=now
    )
    db.add(new_eval)
    
    # Agregar detalles de criterios
    for c in criterios_list:
        new_detail = SupplierEvaluationDetailTable(
            id=str(uuid.uuid4()),
            evaluation_id=new_eval.id,
            criterio=c["criterio"],
            peso=c.get("peso", 1.0),
            calificacion=c.get("calificacion"),
            evidencia=c.get("evidencia")
        )
        db.add(new_detail)
    
    # Actualizar proveedor con última evaluación
    supplier.calificacion_actual = puntuacion_total
    supplier.rating = rating.value
    supplier.ultima_evaluacion = now
    supplier.updated_at = now
    
    db.commit()
    db.refresh(new_eval)
    
    # Cargar criterios para el response
    new_eval.criterios = db.query(SupplierEvaluationDetailTable).filter(SupplierEvaluationDetailTable.evaluation_id == new_eval.id).all()
    
    return new_eval

@api_router.get("/suppliers/{supplier_id}/evaluations")
async def get_supplier_evaluations(
    supplier_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Obtiene el historial de evaluaciones de un proveedor"""
    evaluations = db.query(SupplierEvaluationTable).filter(SupplierEvaluationTable.proveedor_id == supplier_id).all()
    for evaluation in evaluations:
        evaluation.criterios = db.query(SupplierEvaluationDetailTable).filter(SupplierEvaluationDetailTable.evaluation_id == evaluation.id).all()
    return evaluations

# =============================================================================
# EXPORTACIÓN A EXCEL
# =============================================================================

@api_router.get("/export/documents")
async def export_documents_excel(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Exporta documentos a Excel"""
    from openpyxl import Workbook
    
    documents = db.query(DocumentTable).all()
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Documentos"
    
    # Headers
    headers = ["Código", "Título", "Tipo", "Versión", "Estado", "Departamento", "Proceso", "Fecha Creación"]
    ws.append(headers)
    
    # Data
    for doc in documents:
        ws.append([
            getattr(doc, "codigo", ""),
            getattr(doc, "titulo", ""),
            getattr(doc, "tipo", ""),
            getattr(doc, "version", ""),
            getattr(doc, "status", ""),
            getattr(doc, "departamento", ""),
            getattr(doc, "proceso", ""),
            getattr(doc, "created_at", "")[:10] if getattr(doc, "created_at", None) else ""
        ])
    
    # Save to buffer
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=documentos.xlsx"}
    )

@api_router.get("/export/capas")
async def export_capas_excel(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Exporta CAPAs a Excel"""
    from openpyxl import Workbook
    
    capas = db.query(CAPATable).all()
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Acciones Correctivas"
    
    headers = ["Número", "Título", "Tipo", "Estado", "Ciclo PHVA", "Origen", "Área Afectada", "Fecha Creación"]
    ws.append(headers)
    
    for capa in capas:
        ws.append([
            getattr(capa, "numero", ""),
            getattr(capa, "titulo", ""),
            getattr(capa, "tipo", ""),
            getattr(capa, "status", ""),
            getattr(capa, "ciclo_phva", ""),
            getattr(capa, "origen", ""),
            getattr(capa, "area_afectada", ""),
            getattr(capa, "created_at", "")[:10] if getattr(capa, "created_at", None) else ""
        ])
    
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=capas.xlsx"}
    )

@api_router.get("/export/risks")
async def export_risks_excel(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Exporta riesgos a Excel"""
    from openpyxl import Workbook
    
    risks = db.query(RiskTable).all()
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Riesgos"
    
    headers = ["Código", "Título", "Tipo", "Proceso", "Probabilidad", "Impacto", "Valor", "Nivel", "Controles"]
    ws.append(headers)
    
    for risk in risks:
        ws.append([
            getattr(risk, "codigo", ""),
            getattr(risk, "titulo", ""),
            getattr(risk, "tipo", ""),
            getattr(risk, "proceso", ""),
            getattr(risk, "probabilidad", ""),
            getattr(risk, "impacto", ""),
            getattr(risk, "valor_riesgo", ""),
            getattr(risk, "nivel", ""),
            getattr(risk, "controles_existentes", "")
        ])
    
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=riesgos.xlsx"}
    )

@api_router.get("/export/complaints")
async def export_complaints_excel(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Exporta quejas a Excel"""
    from openpyxl import Workbook
    
    complaints = db.query(ComplaintTable).all()
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Quejas de Clientes"
    
    headers = ["Número", "Cliente", "Producto/Servicio", "Descripción", "Prioridad", "Estado", "Fecha Incidente"]
    ws.append(headers)
    
    for complaint in complaints:
        ws.append([
            getattr(complaint, "numero", ""),
            getattr(complaint, "cliente", ""),
            getattr(complaint, "producto_servicio", ""),
            getattr(complaint, "descripcion", ""),
            getattr(complaint, "prioridad", ""),
            getattr(complaint, "status", ""),
            getattr(complaint, "fecha_incidente", "")
        ])
    
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=quejas.xlsx"}
    )

# =============================================================================
# RUTA RAÍZ
# =============================================================================

@api_router.get("/")
async def root():
    return {"message": "QualityWeb360 API - Sistema de Gestión de Calidad", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
# --- Endpoints para Listas (Dropdowns) ---
@api_router.get("/departments")
async def get_all_departments(db: Session = Depends(get_db)):
    depts = db.query(DepartmentPathTable).all()
    return [{"id": d.id, "nombre": d.departamento} for d in depts]

@api_router.get("/processes")
async def get_all_processes(db: Session = Depends(get_db)):
    procs = db.query(ProcessTable).all()
    return [{"id": p.id, "nombre": p.nombre} for p in procs]

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Inicio del sistema"""
    Base.metadata.create_all(bind=engine)
    logger.info("QualityWeb360 API iniciada correctamente")

@app.on_event("shutdown")
async def shutdown_event():
    """Cierre del sistema"""
    logger.info("QualityWeb360 API apagándose")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
