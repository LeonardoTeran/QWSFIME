// =============================================================================
// QualityWeb360 - Página de Configuración
// =============================================================================

import React from 'react';
import { Settings, Shield, Bell, Database, Globe, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';

const SettingsPage = () => {
  const handleSave = () => {
    toast.success('Configuración guardada correctamente');
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
          Configuración
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Administración y configuración del sistema QMS
        </p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="security">Seguridad</TabsTrigger>
          <TabsTrigger value="notifications">Notificaciones</TabsTrigger>
          <TabsTrigger value="system">Sistema</TabsTrigger>
        </TabsList>
        
        {/* General Settings */}
        <TabsContent value="general" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe size={20} />
                Información de la Empresa
              </CardTitle>
              <CardDescription>
                Datos generales de la organización
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company-name">Nombre de la Empresa</Label>
                  <Input 
                    id="company-name" 
                    defaultValue="Mi Empresa S.A. de C.V."
                    data-testid="setting-company-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rfc">RFC</Label>
                  <Input 
                    id="rfc" 
                    defaultValue="MEM123456ABC"
                    data-testid="setting-rfc"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <Input 
                  id="address" 
                  defaultValue="Av. Principal #123, Col. Centro"
                  data-testid="setting-address"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input 
                    id="phone" 
                    defaultValue="+52 (55) 1234-5678"
                    data-testid="setting-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email de Contacto</Label>
                  <Input 
                    id="email" 
                    type="email"
                    defaultValue="calidad@miempresa.com"
                    data-testid="setting-email"
                  />
                </div>
              </div>
              
              <Button onClick={handleSave} className="mt-4" data-testid="save-general">
                Guardar Cambios
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield size={20} />
                Certificaciones
              </CardTitle>
              <CardDescription>
                Información de certificaciones ISO
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cert-number">Número de Certificado ISO 9001</Label>
                  <Input 
                    id="cert-number" 
                    placeholder="Ej: ISO9001-2024-12345"
                    data-testid="setting-cert-number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cert-body">Organismo Certificador</Label>
                  <Input 
                    id="cert-body" 
                    placeholder="Ej: Bureau Veritas"
                    data-testid="setting-cert-body"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cert-date">Fecha de Certificación</Label>
                  <Input 
                    id="cert-date" 
                    type="date"
                    data-testid="setting-cert-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cert-expiry">Fecha de Vencimiento</Label>
                  <Input 
                    id="cert-expiry" 
                    type="date"
                    data-testid="setting-cert-expiry"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Security Settings */}
        <TabsContent value="security" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock size={20} />
                Políticas de Seguridad
              </CardTitle>
              <CardDescription>
                Configuración de autenticación y sesiones
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label>Autenticación de dos factores</Label>
                  <p className="text-sm text-slate-500">Requerir 2FA para todos los usuarios</p>
                </div>
                <Switch data-testid="setting-2fa" />
              </div>
              
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label>Bloqueo automático de sesión</Label>
                  <p className="text-sm text-slate-500">Cerrar sesión después de inactividad</p>
                </div>
                <Switch defaultChecked data-testid="setting-auto-lock" />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="session-timeout">Tiempo de sesión (minutos)</Label>
                <Input 
                  id="session-timeout" 
                  type="number"
                  defaultValue="60"
                  className="w-32"
                  data-testid="setting-session-timeout"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password-policy">Política de contraseñas</Label>
                <div className="space-y-2 mt-2">
                  <div className="flex items-center gap-2">
                    <Switch defaultChecked />
                    <span className="text-sm">Mínimo 8 caracteres</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch defaultChecked />
                    <span className="text-sm">Requiere mayúsculas y minúsculas</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch defaultChecked />
                    <span className="text-sm">Requiere números</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch />
                    <span className="text-sm">Requiere caracteres especiales</span>
                  </div>
                </div>
              </div>
              
              <Button onClick={handleSave} data-testid="save-security">
                Guardar Configuración
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Notifications Settings */}
        <TabsContent value="notifications" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell size={20} />
                Preferencias de Notificaciones
              </CardTitle>
              <CardDescription>
                Configure qué notificaciones desea recibir
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <h4 className="font-medium text-slate-900">Documentos</h4>
                <div className="space-y-3 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Documento pendiente de revisión</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Documento aprobado</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Nueva versión disponible</span>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium text-slate-900">Acciones Correctivas (CAPA)</h4>
                <div className="space-y-3 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Nueva CAPA asignada</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Fecha compromiso próxima</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">CAPA vencida</span>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium text-slate-900">Auditorías</h4>
                <div className="space-y-3 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Auditoría programada</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Recordatorio de auditoría</span>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>
              
              <Button onClick={handleSave} className="mt-4" data-testid="save-notifications">
                Guardar Preferencias
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* System Settings */}
        <TabsContent value="system" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database size={20} />
                Información del Sistema
              </CardTitle>
              <CardDescription>
                Estado y configuración técnica
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label className="text-slate-500">Versión del Sistema</Label>
                    <p className="font-mono font-medium">QualityWeb360 v1.0.0</p>
                  </div>
                  <div>
                    <Label className="text-slate-500">Base de Datos</Label>
                    <p className="font-mono font-medium">MongoDB</p>
                  </div>
                  <div>
                    <Label className="text-slate-500">Última Actualización</Label>
                    <p className="font-mono font-medium">{new Date().toLocaleDateString('es-ES')}</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label className="text-slate-500">Estado del Servidor</Label>
                    <span className="badge badge-success">Operativo</span>
                  </div>
                  <div>
                    <Label className="text-slate-500">Conexión a BD</Label>
                    <span className="badge badge-success">Conectado</span>
                  </div>
                  <div>
                    <Label className="text-slate-500">Entorno</Label>
                    <p className="font-mono font-medium">Producción</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mantenimiento</CardTitle>
              <CardDescription>
                Opciones de mantenimiento del sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label>Respaldo Automático</Label>
                  <p className="text-sm text-slate-500">Crear respaldos diarios de la base de datos</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label>Modo Mantenimiento</Label>
                  <p className="text-sm text-slate-500">Activar modo de mantenimiento del sistema</p>
                </div>
                <Switch />
              </div>
              
              <div className="pt-4">
                <Button variant="outline" className="mr-2">
                  Crear Respaldo Manual
                </Button>
                <Button variant="outline">
                  Limpiar Caché
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
