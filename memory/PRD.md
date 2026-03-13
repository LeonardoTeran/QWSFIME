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
- **Control de Documentos**: CRUD con versionado, aprobación y **EDICIÓN**
- **Acciones Correctivas (CAPA)**: Ciclo PHVA + Análisis 5 Por Qués + **EDICIÓN**
- **Gestión de Riesgos**: Matriz 5x5 ISO 9001:2015 + **EDICIÓN**
- **Auditorías Internas**: Programación, hallazgos y **EDICIÓN**

### ✅ Recursos Humanos
- **Requisiciones de Personal**: Solicitud, aprobación, seguimiento y **EDICIÓN**
- **Evaluaciones 360°**: Criterios configurables, puntuación automática

### ✅ Operaciones
- **Quejas de Clientes**: Registro, prioridad, seguimiento, vinculación CAPA y **EDICIÓN**
- **Evaluación de Proveedores**: Criterios, calificación, rating A-B-C-D y **EDICIÓN**

### ✅ Administración
- **Gestión de Usuarios**: CRUD completo con roles
- **Configuración**: Parámetros del sistema

### ✅ Funcionalidades Técnicas
- **Exportación a Excel**: Documentos, CAPAs, Riesgos, Quejas
- **Sistema de Permisos**: Basado en roles JWT
- **Códigos Automáticos**: DOC, CAPA, RIE, AUD, REQ, EVA, QUE, PRV
- **Funcionalidad de Edición**: Implementada en TODOS los módulos principales

## Credenciales de Demostración
- **Email**: admin@qms.com
- **Password**: adminpassword
- **Rol**: Administrador

## Historial de Cambios
- **13/03/2026**: Funcionalidad de EDICIÓN completada en todos los módulos (Documentos, CAPAs, Riesgos, Auditorías, Requisiciones, Quejas, Proveedores). Testing 100% exitoso.

## Backlog Pendiente

### P1 (Alta Prioridad)
- [ ] Carga y visualización de archivos PDF en documentos
- [ ] Implementar Evaluación de Desempeño 360° completa (actualmente solo califica criterios)
- [ ] Implementar Proyectos de Mejora en Operaciones

### P2 (Media Prioridad)
- [ ] Notificaciones por email (CAPAs vencidas, recordatorios)
- [ ] Control de versiones para documentos
- [ ] Análisis de "5 por qués" detallado en CAPA
- [ ] Checklists dinámicos para Auditorías
- [ ] Fix: Navegación por pestañas en OperationsPage (posible bug de primer clic)

### P3 (Baja Prioridad)
- [ ] Dashboard personalizable
- [ ] Reportes PDF automatizados
- [ ] Integración con calendario
- [ ] API móvil
- [ ] Internacionalización
- [ ] Auditoría de cambios (logs)

## Próximas Acciones Sugeridas
1. Implementar carga/descarga de archivos PDF para documentos
2. Completar módulo de Evaluación de Desempeño 360°
3. Agregar Proyectos de Mejora en Operaciones
