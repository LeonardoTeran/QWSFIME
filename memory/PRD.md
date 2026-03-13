# QualityWeb360 - Sistema de Gestión de Calidad (QMS)

## Problema Original
Diseñar y desarrollar el núcleo de una aplicación web Fullstack tipo QMS (Quality Management System) inspirada en Quality Web 360, con módulos de Control de Documentos, Auditorías Internas, Acciones Correctivas (CAPA), Recursos Humanos, Gestión de Riesgos, Operaciones y Dashboard KPI.

## Stack Tecnológico Implementado
- **Backend**: FastAPI (Python) con Motor para MongoDB
- **Base de Datos**: MongoDB
- **Frontend**: React 19 con Tailwind CSS, Shadcn/UI
- **Autenticación**: JWT con sistema de roles
- **Gráficos**: Recharts
- **Exportación**: OpenPyXL para Excel

## User Personas
1. **Administrador (Admin)**: Acceso total al sistema
2. **Auditor**: Gestión de auditorías, riesgos y aprobación
3. **Usuario**: Consulta y registro
4. **RH**: Gestión de requisiciones y evaluaciones
5. **Proveedor**: Acceso limitado

## Módulos Implementados (Marzo 2026)

### ✅ Gestión de Calidad
- **Dashboard KPI**: Indicadores con gráficos Recharts
- **Control de Documentos**: CRUD con versionado y aprobación
- **Acciones Correctivas (CAPA)**: Ciclo PHVA + Análisis 5 Por Qués
- **Gestión de Riesgos**: Matriz 5x5 ISO 9001:2015
- **Auditorías Internas**: Programación y hallazgos

### ✅ Recursos Humanos
- **Requisiciones de Personal**: Solicitud, aprobación, seguimiento
- **Evaluaciones 360°**: Criterios configurables, puntuación automática

### ✅ Operaciones
- **Quejas de Clientes**: Registro, prioridad, seguimiento, vinculación CAPA
- **Evaluación de Proveedores**: Criterios, calificación, rating A-B-C-D

### ✅ Administración
- **Gestión de Usuarios**: CRUD completo con roles
- **Configuración**: Parámetros del sistema

### ✅ Funcionalidades Técnicas
- **Exportación a Excel**: Documentos, CAPAs, Riesgos, Quejas
- **Sistema de Permisos**: Basado en roles JWT
- **Códigos Automáticos**: DOC, CAPA, RIE, AUD, REQ, EVA, QUE, PRV

## Credenciales de Demostración
- **Email**: admin@qms.com
- **Password**: admin123
- **Rol**: Administrador

## Backlog Pendiente

### P1 (Alta Prioridad)
- [ ] Carga y visualización de archivos PDF
- [ ] Notificaciones por email (recordatorios)
- [ ] Flujo de aprobación multinivel

### P2 (Media Prioridad)
- [ ] Dashboard personalizable
- [ ] Reportes PDF automatizados
- [ ] Integración con calendario

### P3 (Baja Prioridad)
- [ ] API móvil
- [ ] Internacionalización
- [ ] Auditoría de cambios (logs)

## Próximas Acciones
1. Implementar carga de archivos PDF para documentos
2. Agregar notificaciones por email
3. Mejorar reportes con gráficos en PDF
