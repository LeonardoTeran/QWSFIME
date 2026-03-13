# =============================================================================
# QualityWeb360 - Sistema de Gestión de Calidad (QMS)
# Backend API - FastAPI + MongoDB
# =============================================================================

from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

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

class UserResponse(UserBase):
    id: str
    created_at: str
    updated_at: str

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

class DocumentResponse(DocumentBase):
    id: str
    version: int
    status: DocumentStatus
    archivo_url: Optional[str] = None
    archivo_nombre: Optional[str] = None
    created_by: str
    created_at: str
    updated_at: str
    aprobado_por: Optional[str] = None
    fecha_aprobacion: Optional[str] = None

class DocumentUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    departamento: Optional[str] = None
    proceso: Optional[str] = None
    status: Optional[DocumentStatus] = None

class DocumentVersionResponse(BaseModel):
    id: str
    document_id: str
    version: int
    cambios: str
    archivo_url: Optional[str] = None
    created_by: str
    created_at: str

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

class CAPAResponse(CAPABase):
    id: str
    numero: str
    status: CAPAStatus
    ciclo_phva: PHVACycle
    five_whys: Optional[FiveWhyAnalysis] = None
    acciones_inmediatas: Optional[str] = None
    acciones_correctivas: Optional[str] = None
    fecha_compromiso: Optional[str] = None
    fecha_cierre: Optional[str] = None
    verificacion_eficacia: Optional[str] = None
    evidencias: List[str] = []
    created_by: str
    created_at: str
    updated_at: str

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

class RiskResponse(RiskBase):
    id: str
    codigo: str
    nivel: RiskLevel
    valor_riesgo: int  # probabilidad * impacto
    acciones_mitigacion: Optional[str] = None
    responsable_id: Optional[str] = None
    fecha_revision: Optional[str] = None
    activo: bool
    created_by: str
    created_at: str
    updated_at: str

class RiskUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    probabilidad: Optional[int] = None
    impacto: Optional[int] = None
    controles_existentes: Optional[str] = None
    acciones_mitigacion: Optional[str] = None
    responsable_id: Optional[str] = None
    activo: Optional[bool] = None

# --- Auditorías ---
class AuditFinding(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tipo: str  # no_conformidad, observacion, oportunidad_mejora
    descripcion: str
    evidencia: Optional[str] = None
    clausula_iso: Optional[str] = None
    capa_id: Optional[str] = None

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

class AuditResponse(AuditBase):
    id: str
    numero: str
    status: AuditStatus
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    hallazgos: List[AuditFinding] = []
    conclusion: Optional[str] = None
    created_by: str
    created_at: str
    updated_at: str

class AuditUpdate(BaseModel):
    titulo: Optional[str] = None
    tipo: Optional[str] = None
    proceso_auditado: Optional[str] = None
    objetivo: Optional[str] = None
    alcance: Optional[str] = None
    status: Optional[AuditStatus] = None
    fecha_programada: Optional[str] = None
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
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

class RequisitionResponse(RequisitionBase):
    id: str
    numero: str
    status: RequisitionStatus
    solicitante_id: str
    aprobador_id: Optional[str] = None
    fecha_aprobacion: Optional[str] = None
    comentarios: Optional[str] = None
    created_at: str
    updated_at: str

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
    comentarios: Optional[str] = None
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

class EvaluationResponse(EvaluationBase):
    id: str
    numero: str
    status: EvaluationStatus
    evaluador_id: str
    puntuacion_total: Optional[float] = None
    fortalezas: Optional[str] = None
    areas_mejora: Optional[str] = None
    plan_desarrollo: Optional[str] = None
    created_at: str
    updated_at: str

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

class ComplaintResponse(ComplaintBase):
    id: str
    numero: str
    status: ComplaintStatus
    responsable_id: Optional[str] = None
    capa_id: Optional[str] = None  # Vinculación con CAPA
    accion_inmediata: Optional[str] = None
    causa_raiz: Optional[str] = None
    solucion: Optional[str] = None
    fecha_resolucion: Optional[str] = None
    satisfaccion_cliente: Optional[int] = None  # 1-5
    created_by: str
    created_at: str
    updated_at: str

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

class SupplierResponse(SupplierBase):
    id: str
    codigo: str
    calificacion_actual: Optional[float] = None
    rating: Optional[SupplierRating] = None
    ultima_evaluacion: Optional[str] = None
    activo: bool
    created_at: str
    updated_at: str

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

class SupplierEvaluationResponse(SupplierEvaluationBase):
    id: str
    puntuacion_total: float
    rating: SupplierRating
    observaciones: Optional[str] = None
    evaluador_id: str
    created_at: str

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

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Obtiene el usuario actual desde el token"""
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")
    return user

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
async def register_user(user_data: UserCreate):
    """Registra un nuevo usuario"""
    # Verificar si el email ya existe
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    # Crear usuario
    now = datetime.now(timezone.utc).isoformat()
    user_dict = {
        "id": str(uuid.uuid4()),
        "email": user_data.email,
        "nombre": user_data.nombre,
        "apellido": user_data.apellido,
        "role": user_data.role.value,
        "departamento": user_data.departamento,
        "activo": user_data.activo,
        "password": hash_password(user_data.password),
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_dict)
    
    # Remover password del response
    del user_dict["password"]
    return user_dict

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """Inicia sesión y retorna un token JWT"""
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    
    if not user.get("activo", True):
        raise HTTPException(status_code=401, detail="Usuario desactivado")
    
    token = create_token(user["id"], user["role"])
    
    # Remover password del response
    user_response = {k: v for k, v in user.items() if k != "password"}
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Obtiene el perfil del usuario actual"""
    return current_user

@api_router.put("/auth/me", response_model=UserResponse)
async def update_me(update_data: UserUpdate, current_user: dict = Depends(get_current_user)):
    """Actualiza el perfil del usuario actual"""
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_dict})
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return updated_user

# =============================================================================
# RUTAS DE USUARIOS (Admin)
# =============================================================================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH]))
):
    """Lista todos los usuarios (solo Admin/RH)"""
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH]))
):
    """Obtiene un usuario por ID"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    update_data: UserUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Actualiza un usuario (solo Admin)"""
    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.users.update_one({"id": user_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    updated_user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    return updated_user

@api_router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina un usuario (solo Admin)"""
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {"message": "Usuario eliminado correctamente"}

# =============================================================================
# RUTAS DE DOCUMENTOS
# =============================================================================

@api_router.get("/documents", response_model=List[DocumentResponse])
async def get_documents(
    tipo: Optional[DocumentType] = None,
    status: Optional[DocumentStatus] = None,
    departamento: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todos los documentos con filtros opcionales"""
    query = {}
    if tipo:
        query["tipo"] = tipo.value
    if status:
        query["status"] = status.value
    if departamento:
        query["departamento"] = departamento
    
    documents = await db.documents.find(query, {"_id": 0}).to_list(1000)
    return documents

@api_router.post("/documents", response_model=DocumentResponse)
async def create_document(
    doc_data: DocumentCreate,
    current_user: dict = Depends(get_current_user)
):
    """Crea un nuevo documento"""
    # Verificar código único
    existing = await db.documents.find_one({"codigo": doc_data.codigo})
    if existing:
        raise HTTPException(status_code=400, detail="El código de documento ya existe")
    
    now = datetime.now(timezone.utc).isoformat()
    doc_dict = {
        "id": str(uuid.uuid4()),
        "codigo": doc_data.codigo,
        "titulo": doc_data.titulo,
        "tipo": doc_data.tipo.value,
        "descripcion": doc_data.descripcion,
        "departamento": doc_data.departamento,
        "proceso": doc_data.proceso,
        "version": 1,
        "status": DocumentStatus.BORRADOR.value,
        "archivo_url": None,
        "archivo_nombre": None,
        "created_by": current_user["id"],
        "created_at": now,
        "updated_at": now,
        "aprobado_por": None,
        "fecha_aprobacion": None
    }
    
    await db.documents.insert_one(doc_dict)
    return doc_dict

@api_router.get("/documents/{doc_id}", response_model=DocumentResponse)
async def get_document(
    doc_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene un documento por ID"""
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    return doc

@api_router.put("/documents/{doc_id}", response_model=DocumentResponse)
async def update_document(
    doc_id: str,
    update_data: DocumentUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Actualiza un documento"""
    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.documents.update_one({"id": doc_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    updated_doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return updated_doc

@api_router.post("/documents/{doc_id}/approve", response_model=DocumentResponse)
async def approve_document(
    doc_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Aprueba un documento"""
    now = datetime.now(timezone.utc).isoformat()
    result = await db.documents.update_one(
        {"id": doc_id},
        {"$set": {
            "status": DocumentStatus.APROBADO.value,
            "aprobado_por": current_user["id"],
            "fecha_aprobacion": now,
            "updated_at": now
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    updated_doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return updated_doc

@api_router.post("/documents/{doc_id}/new-version", response_model=DocumentResponse)
async def create_new_version(
    doc_id: str,
    cambios: str = Query(..., description="Descripción de los cambios"),
    current_user: dict = Depends(get_current_user)
):
    """Crea una nueva versión del documento"""
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Guardar versión anterior
    version_record = {
        "id": str(uuid.uuid4()),
        "document_id": doc_id,
        "version": doc["version"],
        "cambios": cambios,
        "archivo_url": doc.get("archivo_url"),
        "created_by": current_user["id"],
        "created_at": now
    }
    await db.document_versions.insert_one(version_record)
    
    # Incrementar versión
    new_version = doc["version"] + 1
    await db.documents.update_one(
        {"id": doc_id},
        {"$set": {
            "version": new_version,
            "status": DocumentStatus.BORRADOR.value,
            "updated_at": now,
            "aprobado_por": None,
            "fecha_aprobacion": None
        }}
    )
    
    updated_doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return updated_doc

@api_router.get("/documents/{doc_id}/versions", response_model=List[DocumentVersionResponse])
async def get_document_versions(
    doc_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene el historial de versiones de un documento"""
    versions = await db.document_versions.find({"document_id": doc_id}, {"_id": 0}).to_list(100)
    return versions

@api_router.delete("/documents/{doc_id}")
async def delete_document(
    doc_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina un documento (solo Admin)"""
    # Obtener documento para eliminar archivo asociado
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if doc and doc.get("archivo_url"):
        # Eliminar archivo físico
        file_path = ROOT_DIR / "uploads" / doc["archivo_url"].split("/")[-1]
        if file_path.exists():
            file_path.unlink()
    
    result = await db.documents.delete_one({"id": doc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    # Eliminar versiones relacionadas
    await db.document_versions.delete_many({"document_id": doc_id})
    
    return {"message": "Documento eliminado correctamente"}

# --- Endpoints de Archivos para Documentos ---
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

@api_router.post("/documents/{doc_id}/upload")
async def upload_document_file(
    doc_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Sube un archivo PDF/Office a un documento"""
    # Verificar que el documento existe
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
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
    
    # Generar nombre único
    unique_filename = f"{doc_id}_{uuid.uuid4().hex[:8]}{file_ext}"
    file_path = UPLOAD_DIR / unique_filename
    
    # Eliminar archivo anterior si existe
    if doc.get("archivo_url"):
        old_file = UPLOAD_DIR / doc["archivo_url"].split("/")[-1]
        if old_file.exists():
            old_file.unlink()
    
    # Guardar archivo
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Actualizar documento en BD
    now = datetime.now(timezone.utc).isoformat()
    await db.documents.update_one(
        {"id": doc_id},
        {"$set": {
            "archivo_url": f"/api/documents/{doc_id}/download",
            "archivo_nombre": file.filename,
            "updated_at": now
        }}
    )
    
    updated_doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return {
        "message": "Archivo subido correctamente",
        "archivo_nombre": file.filename,
        "archivo_url": updated_doc["archivo_url"]
    }

@api_router.get("/documents/{doc_id}/download")
async def download_document_file(
    doc_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Descarga el archivo asociado a un documento"""
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    if not doc.get("archivo_url"):
        raise HTTPException(status_code=404, detail="El documento no tiene archivo adjunto")
    
    # Buscar archivo
    for file_path in UPLOAD_DIR.iterdir():
        if file_path.name.startswith(doc_id):
            content_type = "application/pdf"
            if file_path.suffix in [".doc", ".docx"]:
                content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            elif file_path.suffix in [".xls", ".xlsx"]:
                content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            elif file_path.suffix in [".ppt", ".pptx"]:
                content_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            
            return StreamingResponse(
                io.BytesIO(file_path.read_bytes()),
                media_type=content_type,
                headers={"Content-Disposition": f"attachment; filename={doc.get('archivo_nombre', file_path.name)}"}
            )
    
    raise HTTPException(status_code=404, detail="Archivo no encontrado en el servidor")

@api_router.delete("/documents/{doc_id}/file")
async def delete_document_file(
    doc_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Elimina el archivo asociado a un documento"""
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    
    if not doc.get("archivo_url"):
        raise HTTPException(status_code=404, detail="El documento no tiene archivo adjunto")
    
    # Buscar y eliminar archivo
    for file_path in UPLOAD_DIR.iterdir():
        if file_path.name.startswith(doc_id):
            file_path.unlink()
            break
    
    # Actualizar documento en BD
    now = datetime.now(timezone.utc).isoformat()
    await db.documents.update_one(
        {"id": doc_id},
        {"$set": {
            "archivo_url": None,
            "archivo_nombre": None,
            "updated_at": now
        }}
    )
    
    return {"message": "Archivo eliminado correctamente"}

# =============================================================================
# RUTAS DE ACCIONES CORRECTIVAS (CAPA)
# =============================================================================

@api_router.get("/capas", response_model=List[CAPAResponse])
async def get_capas(
    status: Optional[CAPAStatus] = None,
    tipo: Optional[CAPAType] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todas las acciones correctivas"""
    query = {}
    if status:
        query["status"] = status.value
    if tipo:
        query["tipo"] = tipo.value
    
    capas = await db.capas.find(query, {"_id": 0}).to_list(1000)
    return capas

@api_router.post("/capas", response_model=CAPAResponse)
async def create_capa(
    capa_data: CAPACreate,
    current_user: dict = Depends(get_current_user)
):
    """Crea una nueva acción correctiva"""
    # Generar número secuencial
    count = await db.capas.count_documents({})
    numero = generate_code("CAPA", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    capa_dict = {
        "id": str(uuid.uuid4()),
        "numero": numero,
        "titulo": capa_data.titulo,
        "descripcion": capa_data.descripcion,
        "tipo": capa_data.tipo.value,
        "origen": capa_data.origen,
        "area_afectada": capa_data.area_afectada,
        "responsable_id": capa_data.responsable_id,
        "status": CAPAStatus.ABIERTO.value,
        "ciclo_phva": PHVACycle.PLANEAR.value,
        "five_whys": None,
        "acciones_inmediatas": None,
        "acciones_correctivas": None,
        "fecha_compromiso": None,
        "fecha_cierre": None,
        "verificacion_eficacia": None,
        "evidencias": [],
        "created_by": current_user["id"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.capas.insert_one(capa_dict)
    return capa_dict

@api_router.get("/capas/{capa_id}", response_model=CAPAResponse)
async def get_capa(
    capa_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene una acción correctiva por ID"""
    capa = await db.capas.find_one({"id": capa_id}, {"_id": 0})
    if not capa:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")
    return capa

@api_router.put("/capas/{capa_id}", response_model=CAPAResponse)
async def update_capa(
    capa_id: str,
    update_data: CAPAUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Actualiza una acción correctiva"""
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
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.capas.update_one({"id": capa_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="CAPA no encontrada")
    
    updated_capa = await db.capas.find_one({"id": capa_id}, {"_id": 0})
    return updated_capa

@api_router.post("/capas/{capa_id}/close", response_model=CAPAResponse)
async def close_capa(
    capa_id: str,
    verificacion: str = Query(..., description="Verificación de eficacia"),
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Cierra una acción correctiva"""
    now = datetime.now(timezone.utc).isoformat()
    result = await db.capas.update_one(
        {"id": capa_id},
        {"$set": {
            "status": CAPAStatus.CERRADO.value,
            "ciclo_phva": PHVACycle.ACTUAR.value,
            "fecha_cierre": now,
            "verificacion_eficacia": verificacion,
            "updated_at": now
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")
    
    updated_capa = await db.capas.find_one({"id": capa_id}, {"_id": 0})
    return updated_capa

@api_router.delete("/capas/{capa_id}")
async def delete_capa(
    capa_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina una acción correctiva (solo Admin)"""
    result = await db.capas.delete_one({"id": capa_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="CAPA no encontrada")
    return {"message": "CAPA eliminada correctamente"}

# =============================================================================
# RUTAS DE GESTIÓN DE RIESGOS
# =============================================================================

@api_router.get("/risks", response_model=List[RiskResponse])
async def get_risks(
    tipo: Optional[RiskType] = None,
    nivel: Optional[RiskLevel] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todos los riesgos y oportunidades"""
    query = {}
    if tipo:
        query["tipo"] = tipo.value
    if nivel:
        query["nivel"] = nivel.value
    
    risks = await db.risks.find(query, {"_id": 0}).to_list(1000)
    return risks

@api_router.post("/risks", response_model=RiskResponse)
async def create_risk(
    risk_data: RiskCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Crea un nuevo riesgo u oportunidad (solo Admin/Auditor)"""
    # Generar código
    count = await db.risks.count_documents({})
    prefix = "RIE" if risk_data.tipo == RiskType.RIESGO else "OPO"
    codigo = generate_code(prefix, count + 1)
    
    # Calcular valor y nivel de riesgo
    valor_riesgo = risk_data.probabilidad * risk_data.impacto
    nivel = calculate_risk_level(valor_riesgo)
    
    now = datetime.now(timezone.utc).isoformat()
    risk_dict = {
        "id": str(uuid.uuid4()),
        "codigo": codigo,
        "titulo": risk_data.titulo,
        "descripcion": risk_data.descripcion,
        "tipo": risk_data.tipo.value,
        "proceso": risk_data.proceso,
        "probabilidad": risk_data.probabilidad,
        "impacto": risk_data.impacto,
        "valor_riesgo": valor_riesgo,
        "nivel": nivel.value,
        "controles_existentes": risk_data.controles_existentes,
        "acciones_mitigacion": None,
        "responsable_id": None,
        "fecha_revision": None,
        "activo": True,
        "created_by": current_user["id"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.risks.insert_one(risk_dict)
    return risk_dict

@api_router.get("/risks/{risk_id}", response_model=RiskResponse)
async def get_risk(
    risk_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene un riesgo por ID"""
    risk = await db.risks.find_one({"id": risk_id}, {"_id": 0})
    if not risk:
        raise HTTPException(status_code=404, detail="Riesgo no encontrado")
    return risk

@api_router.put("/risks/{risk_id}", response_model=RiskResponse)
async def update_risk(
    risk_id: str,
    update_data: RiskUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Actualiza un riesgo (solo Admin/Auditor)"""
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    # Recalcular nivel si cambian probabilidad o impacto
    if "probabilidad" in update_dict or "impacto" in update_dict:
        risk = await db.risks.find_one({"id": risk_id}, {"_id": 0})
        if risk:
            prob = update_dict.get("probabilidad", risk["probabilidad"])
            imp = update_dict.get("impacto", risk["impacto"])
            valor = prob * imp
            update_dict["valor_riesgo"] = valor
            update_dict["nivel"] = calculate_risk_level(valor).value
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.risks.update_one({"id": risk_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Riesgo no encontrado")
    
    updated_risk = await db.risks.find_one({"id": risk_id}, {"_id": 0})
    return updated_risk

@api_router.delete("/risks/{risk_id}")
async def delete_risk(
    risk_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina un riesgo (solo Admin)"""
    result = await db.risks.delete_one({"id": risk_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Riesgo no encontrado")
    return {"message": "Riesgo eliminado correctamente"}

# =============================================================================
# RUTAS DE AUDITORÍAS
# =============================================================================

@api_router.get("/audits", response_model=List[AuditResponse])
async def get_audits(
    status: Optional[AuditStatus] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todas las auditorías"""
    query = {}
    if status:
        query["status"] = status.value
    
    audits = await db.audits.find(query, {"_id": 0}).to_list(1000)
    return audits

@api_router.post("/audits", response_model=AuditResponse)
async def create_audit(
    audit_data: AuditCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Crea una nueva auditoría (solo Admin/Auditor)"""
    # Generar número
    count = await db.audits.count_documents({})
    numero = generate_code("AUD", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    audit_dict = {
        "id": str(uuid.uuid4()),
        "numero": numero,
        "titulo": audit_data.titulo,
        "tipo": audit_data.tipo,
        "proceso_auditado": audit_data.proceso_auditado,
        "fecha_programada": audit_data.fecha_programada,
        "auditor_lider_id": audit_data.auditor_lider_id,
        "equipo_auditor": audit_data.equipo_auditor,
        "objetivo": audit_data.objetivo,
        "alcance": audit_data.alcance,
        "status": AuditStatus.PROGRAMADA.value,
        "fecha_inicio": None,
        "fecha_fin": None,
        "hallazgos": [],
        "conclusion": None,
        "created_by": current_user["id"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.audits.insert_one(audit_dict)
    return audit_dict

@api_router.get("/audits/{audit_id}", response_model=AuditResponse)
async def get_audit(
    audit_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene una auditoría por ID"""
    audit = await db.audits.find_one({"id": audit_id}, {"_id": 0})
    if not audit:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    return audit

@api_router.put("/audits/{audit_id}", response_model=AuditResponse)
async def update_audit(
    audit_id: str,
    update_data: AuditUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Actualiza una auditoría (solo Admin/Auditor)"""
    update_dict = {}
    for k, v in update_data.model_dump().items():
        if v is not None:
            if isinstance(v, Enum):
                update_dict[k] = v.value
            elif isinstance(v, list) and len(v) > 0 and isinstance(v[0], BaseModel):
                update_dict[k] = [item.model_dump() for item in v]
            else:
                update_dict[k] = v
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.audits.update_one({"id": audit_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    
    updated_audit = await db.audits.find_one({"id": audit_id}, {"_id": 0})
    return updated_audit

@api_router.post("/audits/{audit_id}/findings")
async def add_finding(
    audit_id: str,
    finding: AuditFinding,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR]))
):
    """Agrega un hallazgo a una auditoría"""
    finding_dict = finding.model_dump()
    result = await db.audits.update_one(
        {"id": audit_id},
        {
            "$push": {"hallazgos": finding_dict},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    
    return {"message": "Hallazgo agregado correctamente", "finding": finding_dict}

@api_router.delete("/audits/{audit_id}")
async def delete_audit(
    audit_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina una auditoría (solo Admin)"""
    result = await db.audits.delete_one({"id": audit_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Auditoría no encontrada")
    return {"message": "Auditoría eliminada correctamente"}

# =============================================================================
# DASHBOARD Y KPIs
# =============================================================================

@api_router.get("/dashboard/kpis", response_model=DashboardKPIs)
async def get_dashboard_kpis(current_user: dict = Depends(get_current_user)):
    """Obtiene los KPIs para el dashboard"""
    
    # Conteos de documentos
    total_documentos = await db.documents.count_documents({})
    docs_por_estado = {}
    for status in DocumentStatus:
        count = await db.documents.count_documents({"status": status.value})
        docs_por_estado[status.value] = count
    
    # Conteos de CAPAs
    total_capas = await db.capas.count_documents({})
    capas_por_estado = {}
    for status in CAPAStatus:
        count = await db.capas.count_documents({"status": status.value})
        capas_por_estado[status.value] = count
    
    capas_por_tipo = {}
    for tipo in CAPAType:
        count = await db.capas.count_documents({"tipo": tipo.value})
        capas_por_tipo[tipo.value] = count
    
    # Conteos de riesgos
    total_riesgos = await db.risks.count_documents({"activo": True})
    riesgos_por_nivel = {}
    for nivel in RiskLevel:
        count = await db.risks.count_documents({"nivel": nivel.value, "activo": True})
        riesgos_por_nivel[nivel.value] = count
    
    # Conteos de auditorías
    total_auditorias = await db.audits.count_documents({})
    auditorias_por_estado = {}
    for status in AuditStatus:
        count = await db.audits.count_documents({"status": status.value})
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
    current_user: dict = Depends(get_current_user)
):
    """Lista todas las requisiciones de personal"""
    query = {}
    if status:
        query["status"] = status.value
    
    requisitions = await db.requisitions.find(query, {"_id": 0}).to_list(1000)
    return requisitions

@api_router.post("/requisitions", response_model=RequisitionResponse)
async def create_requisition(
    req_data: RequisitionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Crea una nueva requisición de personal"""
    count = await db.requisitions.count_documents({})
    numero = generate_code("REQ", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    req_dict = {
        "id": str(uuid.uuid4()),
        "numero": numero,
        "puesto": req_data.puesto,
        "departamento": req_data.departamento,
        "cantidad": req_data.cantidad,
        "tipo_contrato": req_data.tipo_contrato,
        "justificacion": req_data.justificacion,
        "perfil_requerido": req_data.perfil_requerido,
        "salario_estimado": req_data.salario_estimado,
        "fecha_requerida": req_data.fecha_requerida,
        "status": RequisitionStatus.PENDIENTE.value,
        "solicitante_id": current_user["id"],
        "aprobador_id": None,
        "fecha_aprobacion": None,
        "comentarios": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.requisitions.insert_one(req_dict)
    return req_dict

@api_router.get("/requisitions/{req_id}", response_model=RequisitionResponse)
async def get_requisition(
    req_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene una requisición por ID"""
    req = await db.requisitions.find_one({"id": req_id}, {"_id": 0})
    if not req:
        raise HTTPException(status_code=404, detail="Requisición no encontrada")
    return req

@api_router.put("/requisitions/{req_id}", response_model=RequisitionResponse)
async def update_requisition(
    req_id: str,
    update_data: RequisitionUpdate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH]))
):
    """Actualiza una requisición (Admin/RH)"""
    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict.get("status") == "aprobada":
        update_dict["aprobador_id"] = current_user["id"]
        update_dict["fecha_aprobacion"] = datetime.now(timezone.utc).isoformat()
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.requisitions.update_one({"id": req_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Requisición no encontrada")
    
    updated = await db.requisitions.find_one({"id": req_id}, {"_id": 0})
    return updated

@api_router.delete("/requisitions/{req_id}")
async def delete_requisition(
    req_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina una requisición (solo Admin)"""
    result = await db.requisitions.delete_one({"id": req_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Requisición no encontrada")
    return {"message": "Requisición eliminada correctamente"}

# =============================================================================
# RH: EVALUACIONES DE DESEMPEÑO 360°
# =============================================================================

@api_router.get("/evaluations", response_model=List[EvaluationResponse])
async def get_evaluations(
    empleado_id: Optional[str] = None,
    status: Optional[EvaluationStatus] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todas las evaluaciones de desempeño"""
    query = {}
    if empleado_id:
        query["empleado_id"] = empleado_id
    if status:
        query["status"] = status.value
    
    evaluations = await db.evaluations.find(query, {"_id": 0}).to_list(1000)
    return evaluations

@api_router.post("/evaluations", response_model=EvaluationResponse)
async def create_evaluation(
    eval_data: EvaluationCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH]))
):
    """Crea una nueva evaluación de desempeño"""
    count = await db.evaluations.count_documents({})
    numero = generate_code("EVA", count + 1)
    
    # Criterios por defecto si no se proporcionan
    criterios = eval_data.criterios if eval_data.criterios else [
        {"criterio": "Calidad del trabajo", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Productividad", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Trabajo en equipo", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Comunicación", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Iniciativa", "peso": 1.0, "calificacion": None, "comentario": None},
        {"criterio": "Puntualidad", "peso": 1.0, "calificacion": None, "comentario": None},
    ]
    
    now = datetime.now(timezone.utc).isoformat()
    eval_dict = {
        "id": str(uuid.uuid4()),
        "numero": numero,
        "empleado_id": eval_data.empleado_id,
        "periodo": eval_data.periodo,
        "tipo": eval_data.tipo.value,
        "criterios": [c.model_dump() if isinstance(c, BaseModel) else c for c in criterios],
        "status": EvaluationStatus.PENDIENTE.value,
        "evaluador_id": current_user["id"],
        "puntuacion_total": None,
        "fortalezas": None,
        "areas_mejora": None,
        "plan_desarrollo": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.evaluations.insert_one(eval_dict)
    return eval_dict

@api_router.get("/evaluations/{eval_id}", response_model=EvaluationResponse)
async def get_evaluation(
    eval_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene una evaluación por ID"""
    evaluation = await db.evaluations.find_one({"id": eval_id}, {"_id": 0})
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")
    return evaluation

@api_router.put("/evaluations/{eval_id}", response_model=EvaluationResponse)
async def update_evaluation(
    eval_id: str,
    update_data: EvaluationUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Actualiza una evaluación"""
    update_dict = {}
    for k, v in update_data.model_dump().items():
        if v is not None:
            if isinstance(v, Enum):
                update_dict[k] = v.value
            elif isinstance(v, list):
                update_dict[k] = [item.model_dump() if isinstance(item, BaseModel) else item for item in v]
            else:
                update_dict[k] = v
    
    # Calcular puntuación total si hay criterios
    if "criterios" in update_dict:
        criterios = update_dict["criterios"]
        calificaciones = [c["calificacion"] for c in criterios if c.get("calificacion")]
        if calificaciones:
            total_peso = sum(c.get("peso", 1) for c in criterios if c.get("calificacion"))
            puntuacion = sum(c["calificacion"] * c.get("peso", 1) for c in criterios if c.get("calificacion"))
            update_dict["puntuacion_total"] = round(puntuacion / total_peso, 2) if total_peso > 0 else None
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.evaluations.update_one({"id": eval_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")
    
    updated = await db.evaluations.find_one({"id": eval_id}, {"_id": 0})
    return updated

@api_router.delete("/evaluations/{eval_id}")
async def delete_evaluation(
    eval_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.RH]))
):
    """Elimina una evaluación"""
    result = await db.evaluations.delete_one({"id": eval_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")
    return {"message": "Evaluación eliminada correctamente"}

# =============================================================================
# OPERACIONES: QUEJAS DE CLIENTES
# =============================================================================

@api_router.get("/complaints", response_model=List[ComplaintResponse])
async def get_complaints(
    status: Optional[ComplaintStatus] = None,
    prioridad: Optional[ComplaintPriority] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todas las quejas de clientes"""
    query = {}
    if status:
        query["status"] = status.value
    if prioridad:
        query["prioridad"] = prioridad.value
    
    complaints = await db.complaints.find(query, {"_id": 0}).to_list(1000)
    return complaints

@api_router.post("/complaints", response_model=ComplaintResponse)
async def create_complaint(
    complaint_data: ComplaintCreate,
    current_user: dict = Depends(get_current_user)
):
    """Registra una nueva queja de cliente"""
    count = await db.complaints.count_documents({})
    numero = generate_code("QUE", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    complaint_dict = {
        "id": str(uuid.uuid4()),
        "numero": numero,
        "cliente": complaint_data.cliente,
        "contacto": complaint_data.contacto,
        "producto_servicio": complaint_data.producto_servicio,
        "descripcion": complaint_data.descripcion,
        "prioridad": complaint_data.prioridad.value,
        "fecha_incidente": complaint_data.fecha_incidente,
        "status": ComplaintStatus.RECIBIDA.value,
        "responsable_id": None,
        "capa_id": None,
        "accion_inmediata": None,
        "causa_raiz": None,
        "solucion": None,
        "fecha_resolucion": None,
        "satisfaccion_cliente": None,
        "created_by": current_user["id"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.complaints.insert_one(complaint_dict)
    return complaint_dict

@api_router.get("/complaints/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene una queja por ID"""
    complaint = await db.complaints.find_one({"id": complaint_id}, {"_id": 0})
    if not complaint:
        raise HTTPException(status_code=404, detail="Queja no encontrada")
    return complaint

@api_router.put("/complaints/{complaint_id}", response_model=ComplaintResponse)
async def update_complaint(
    complaint_id: str,
    update_data: ComplaintUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Actualiza una queja"""
    update_dict = {k: v.value if isinstance(v, Enum) else v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict.get("status") == "resuelta":
        update_dict["fecha_resolucion"] = datetime.now(timezone.utc).isoformat()
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.complaints.update_one({"id": complaint_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Queja no encontrada")
    
    updated = await db.complaints.find_one({"id": complaint_id}, {"_id": 0})
    return updated

@api_router.delete("/complaints/{complaint_id}")
async def delete_complaint(
    complaint_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina una queja"""
    result = await db.complaints.delete_one({"id": complaint_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Queja no encontrada")
    return {"message": "Queja eliminada correctamente"}

# =============================================================================
# OPERACIONES: PROVEEDORES Y EVALUACIONES
# =============================================================================

@api_router.get("/suppliers", response_model=List[SupplierResponse])
async def get_suppliers(
    categoria: Optional[str] = None,
    rating: Optional[SupplierRating] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista todos los proveedores"""
    query = {"activo": True}
    if categoria:
        query["categoria"] = categoria
    if rating:
        query["rating"] = rating.value
    
    suppliers = await db.suppliers.find(query, {"_id": 0}).to_list(1000)
    return suppliers

@api_router.post("/suppliers", response_model=SupplierResponse)
async def create_supplier(
    supplier_data: SupplierCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.USUARIO]))
):
    """Registra un nuevo proveedor"""
    count = await db.suppliers.count_documents({})
    codigo = generate_code("PRV", count + 1)
    
    now = datetime.now(timezone.utc).isoformat()
    supplier_dict = {
        "id": str(uuid.uuid4()),
        "codigo": codigo,
        "nombre": supplier_data.nombre,
        "rfc": supplier_data.rfc,
        "contacto": supplier_data.contacto,
        "email": supplier_data.email,
        "telefono": supplier_data.telefono,
        "categoria": supplier_data.categoria,
        "productos_servicios": supplier_data.productos_servicios,
        "calificacion_actual": None,
        "rating": None,
        "ultima_evaluacion": None,
        "activo": True,
        "created_at": now,
        "updated_at": now
    }
    
    await db.suppliers.insert_one(supplier_dict)
    return supplier_dict

@api_router.get("/suppliers/{supplier_id}", response_model=SupplierResponse)
async def get_supplier(
    supplier_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene un proveedor por ID"""
    supplier = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return supplier

@api_router.put("/suppliers/{supplier_id}", response_model=SupplierResponse)
async def update_supplier(
    supplier_id: str,
    update_data: SupplierUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Actualiza un proveedor"""
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = await db.suppliers.update_one({"id": supplier_id}, {"$set": update_dict})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    
    updated = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    return updated

@api_router.delete("/suppliers/{supplier_id}")
async def delete_supplier(
    supplier_id: str,
    current_user: dict = Depends(require_roles([UserRole.ADMIN]))
):
    """Elimina un proveedor"""
    result = await db.suppliers.delete_one({"id": supplier_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return {"message": "Proveedor eliminado correctamente"}

@api_router.post("/suppliers/{supplier_id}/evaluate", response_model=SupplierEvaluationResponse)
async def evaluate_supplier(
    supplier_id: str,
    eval_data: SupplierEvaluationCreate,
    current_user: dict = Depends(require_roles([UserRole.ADMIN, UserRole.AUDITOR, UserRole.USUARIO]))
):
    """Evalúa un proveedor"""
    supplier = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    
    # Criterios por defecto si no se proporcionan
    criterios = eval_data.criterios if eval_data.criterios else [
        {"criterio": "Calidad del producto/servicio", "peso": 2.0, "calificacion": None, "evidencia": None},
        {"criterio": "Tiempo de entrega", "peso": 1.5, "calificacion": None, "evidencia": None},
        {"criterio": "Precio competitivo", "peso": 1.0, "calificacion": None, "evidencia": None},
        {"criterio": "Servicio post-venta", "peso": 1.0, "calificacion": None, "evidencia": None},
        {"criterio": "Documentación", "peso": 0.5, "calificacion": None, "evidencia": None},
    ]
    
    # Calcular puntuación
    criterios_list = [c.model_dump() if isinstance(c, BaseModel) else c for c in criterios]
    calificaciones = [c["calificacion"] for c in criterios_list if c.get("calificacion")]
    
    if not calificaciones:
        raise HTTPException(status_code=400, detail="Debe proporcionar al menos una calificación")
    
    total_peso = sum(c.get("peso", 1) for c in criterios_list if c.get("calificacion"))
    puntuacion = sum(c["calificacion"] * c.get("peso", 1) for c in criterios_list if c.get("calificacion"))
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
    eval_dict = {
        "id": str(uuid.uuid4()),
        "proveedor_id": supplier_id,
        "periodo": eval_data.periodo,
        "criterios": criterios_list,
        "puntuacion_total": puntuacion_total,
        "rating": rating.value,
        "observaciones": None,
        "evaluador_id": current_user["id"],
        "created_at": now
    }
    
    await db.supplier_evaluations.insert_one(eval_dict)
    
    # Actualizar proveedor con última evaluación
    await db.suppliers.update_one(
        {"id": supplier_id},
        {"$set": {
            "calificacion_actual": puntuacion_total,
            "rating": rating.value,
            "ultima_evaluacion": now,
            "updated_at": now
        }}
    )
    
    return eval_dict

@api_router.get("/suppliers/{supplier_id}/evaluations")
async def get_supplier_evaluations(
    supplier_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtiene el historial de evaluaciones de un proveedor"""
    evaluations = await db.supplier_evaluations.find(
        {"proveedor_id": supplier_id}, 
        {"_id": 0}
    ).to_list(100)
    return evaluations

# =============================================================================
# EXPORTACIÓN A EXCEL
# =============================================================================

@api_router.get("/export/documents")
async def export_documents_excel(current_user: dict = Depends(get_current_user)):
    """Exporta documentos a Excel"""
    from openpyxl import Workbook
    
    documents = await db.documents.find({}, {"_id": 0}).to_list(1000)
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Documentos"
    
    # Headers
    headers = ["Código", "Título", "Tipo", "Versión", "Estado", "Departamento", "Proceso", "Fecha Creación"]
    ws.append(headers)
    
    # Data
    for doc in documents:
        ws.append([
            doc.get("codigo", ""),
            doc.get("titulo", ""),
            doc.get("tipo", ""),
            doc.get("version", ""),
            doc.get("status", ""),
            doc.get("departamento", ""),
            doc.get("proceso", ""),
            doc.get("created_at", "")[:10] if doc.get("created_at") else ""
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
async def export_capas_excel(current_user: dict = Depends(get_current_user)):
    """Exporta CAPAs a Excel"""
    from openpyxl import Workbook
    
    capas = await db.capas.find({}, {"_id": 0}).to_list(1000)
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Acciones Correctivas"
    
    headers = ["Número", "Título", "Tipo", "Estado", "Ciclo PHVA", "Origen", "Área Afectada", "Fecha Creación"]
    ws.append(headers)
    
    for capa in capas:
        ws.append([
            capa.get("numero", ""),
            capa.get("titulo", ""),
            capa.get("tipo", ""),
            capa.get("status", ""),
            capa.get("ciclo_phva", ""),
            capa.get("origen", ""),
            capa.get("area_afectada", ""),
            capa.get("created_at", "")[:10] if capa.get("created_at") else ""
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
async def export_risks_excel(current_user: dict = Depends(get_current_user)):
    """Exporta riesgos a Excel"""
    from openpyxl import Workbook
    
    risks = await db.risks.find({}, {"_id": 0}).to_list(1000)
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Riesgos"
    
    headers = ["Código", "Título", "Tipo", "Proceso", "Probabilidad", "Impacto", "Valor", "Nivel", "Controles"]
    ws.append(headers)
    
    for risk in risks:
        ws.append([
            risk.get("codigo", ""),
            risk.get("titulo", ""),
            risk.get("tipo", ""),
            risk.get("proceso", ""),
            risk.get("probabilidad", ""),
            risk.get("impacto", ""),
            risk.get("valor_riesgo", ""),
            risk.get("nivel", ""),
            risk.get("controles_existentes", "")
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
async def export_complaints_excel(current_user: dict = Depends(get_current_user)):
    """Exporta quejas a Excel"""
    from openpyxl import Workbook
    
    complaints = await db.complaints.find({}, {"_id": 0}).to_list(1000)
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Quejas de Clientes"
    
    headers = ["Número", "Cliente", "Producto/Servicio", "Descripción", "Prioridad", "Estado", "Fecha Incidente"]
    ws.append(headers)
    
    for complaint in complaints:
        ws.append([
            complaint.get("numero", ""),
            complaint.get("cliente", ""),
            complaint.get("producto_servicio", ""),
            complaint.get("descripcion", ""),
            complaint.get("prioridad", ""),
            complaint.get("status", ""),
            complaint.get("fecha_incidente", "")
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
    """Crea índices en MongoDB al iniciar"""
    await db.users.create_index("email", unique=True)
    await db.documents.create_index("codigo", unique=True)
    await db.capas.create_index("numero", unique=True)
    await db.risks.create_index("codigo", unique=True)
    await db.audits.create_index("numero", unique=True)
    logger.info("QualityWeb360 API iniciada correctamente")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
