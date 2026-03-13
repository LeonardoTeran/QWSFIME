# QualityWeb360 - Sistema de Gestión de Calidad (QMS)

## Problema Original
Diseñar y desarrollar el núcleo de una aplicación web Fullstack tipo QMS (Quality Management System) inspirada en Quality Web 360, con módulos de Control de Documentos, Auditorías Internas, Acciones Correctivas (CAPA), Recursos Humanos, Gestión de Riesgos, Operaciones y Dashboard KPI.

## Stack Tecnológico Implementado
- **Backend**: FastAPI (Python) con Motor para MongoDB
- **Base de Datos**: MongoDB
- **Frontend**: React 19 con Tailwind CSS, Shadcn/UI
- **Autenticación**: JWT con sistema de roles
- **Gráficos**: Recharts

## User Personas
1. **Administrador (Admin)**: Acceso total al sistema, gestión de usuarios y configuración
2. **Auditor**: Gestión de auditorías, riesgos y aprobación de documentos
3. **Usuario**: Consulta de documentos y CAPAs asignadas
4. **RH**: Gestión de usuarios y consultas
5. **Proveedor**: Acceso limitado a módulos específicos

## Requisitos Core (Implementados)
- ✅ Autenticación JWT con roles
- ✅ Dashboard KPI con gráficos (Recharts)
- ✅ Control de Documentos con versionado
- ✅ Acciones Correctivas CAPA con ciclo PHVA
- ✅ Análisis de causa raíz (5 Por Qués)
- ✅ Gestión de Riesgos con matriz 5x5
- ✅ Auditorías Internas con hallazgos
- ✅ Gestión de Usuarios por rol
- ✅ Sistema de permisos basado en roles

## Lo que se ha Implementado (Marzo 2026)

### Backend (/app/backend/server.py)
- Modelos completos: User, Document, CAPA, Risk, Audit
- CRUD completo para todos los módulos
- Sistema de autenticación JWT
- Permisos por rol
- Generación automática de códigos (DOC, CAPA, RIE, AUD)
- Cálculo automático de nivel de riesgo

### Frontend
- Login/Registro con credenciales de demo
- Dashboard con KPIs y gráficos
- Módulo de Documentos con filtros y aprobación
- Módulo CAPA con ciclo PHVA visual y 5 Por Qués
- Módulo de Riesgos con matriz 5x5 interactiva
- Módulo de Auditorías con hallazgos
- Módulo de Usuarios con gestión completa
- Página de Configuración

## Backlog Priorizado

### P0 (Crítico)
- ✅ Todos los módulos core implementados

### P1 (Alta Prioridad)
- [ ] Carga y descarga de archivos PDF/Excel
- [ ] Exportación de tablas a Excel
- [ ] Notificaciones por email
- [ ] Flujo de aprobación de documentos multinivel

### P2 (Media Prioridad)
- [ ] Módulo de Recursos Humanos (Requisiciones, Evaluación 360°)
- [ ] Módulo de Operaciones (Quejas clientes, Evaluación proveedores)
- [ ] Proyectos de Mejora
- [ ] Reportes PDF automatizados

### P3 (Baja Prioridad)
- [ ] Dashboard personalizable
- [ ] Integración con calendario
- [ ] API móvil

## Credenciales de Demostración
- **Email**: admin@qms.com
- **Password**: admin123
- **Rol**: Administrador

## Próximas Acciones
1. Implementar carga de archivos PDF para documentos
2. Agregar exportación a Excel en todas las tablas
3. Sistema de notificaciones por email
4. Módulo de Recursos Humanos
