// =============================================================================
// QualityWeb360 - Dashboard Principal
// =============================================================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  FileText,
  AlertTriangle,
  Shield,
  ClipboardCheck,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Colores para gráficos
const COLORS = {
  primary: '#2563EB',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  slate: '#64748B'
};

const PIE_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const DashboardPage = () => {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKPIs();
  }, []);

  const fetchKPIs = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/kpis`);
      setKpis(response.data);
    } catch (error) {
      console.error('Error al cargar KPIs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Preparar datos para gráficos
  const capaStatusData = kpis ? [
    { name: 'Abiertas', value: kpis.capas_por_estado?.abierto || 0 },
    { name: 'En Proceso', value: kpis.capas_por_estado?.en_proceso || 0 },
    { name: 'Verificación', value: kpis.capas_por_estado?.verificacion || 0 },
    { name: 'Cerradas', value: kpis.capas_por_estado?.cerrado || 0 },
  ] : [];

  const riskLevelData = kpis ? [
    { name: 'Bajo', value: kpis.riesgos_por_nivel?.bajo || 0, fill: COLORS.success },
    { name: 'Medio', value: kpis.riesgos_por_nivel?.medio || 0, fill: COLORS.warning },
    { name: 'Alto', value: kpis.riesgos_por_nivel?.alto || 0, fill: '#F97316' },
    { name: 'Crítico', value: kpis.riesgos_por_nivel?.critico || 0, fill: COLORS.error },
  ] : [];

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card animate-fade-in stagger-1" data-testid="kpi-documentos">
          <div className="kpi-icon blue">
            <FileText size={24} />
          </div>
          <div className="kpi-value">{kpis?.total_documentos || 0}</div>
          <div className="kpi-label">Documentos</div>
          <div className="flex items-center gap-2 text-sm">
            <span className="badge badge-success">
              {kpis?.documentos_por_estado?.aprobado || 0} aprobados
            </span>
          </div>
        </div>

        <div className="kpi-card animate-fade-in stagger-2" data-testid="kpi-capas">
          <div className="kpi-icon yellow">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-value">{kpis?.total_capas || 0}</div>
          <div className="kpi-label">Acciones Correctivas</div>
          <div className="flex items-center gap-2 text-sm">
            <span className="badge badge-warning">
              {kpis?.capas_por_estado?.abierto || 0} abiertas
            </span>
          </div>
        </div>

        <div className="kpi-card animate-fade-in stagger-3" data-testid="kpi-riesgos">
          <div className="kpi-icon red">
            <Shield size={24} />
          </div>
          <div className="kpi-value">{kpis?.total_riesgos || 0}</div>
          <div className="kpi-label">Riesgos Activos</div>
          <div className="flex items-center gap-2 text-sm">
            <span className="badge badge-error">
              {(kpis?.riesgos_por_nivel?.alto || 0) + (kpis?.riesgos_por_nivel?.critico || 0)} críticos
            </span>
          </div>
        </div>

        <div className="kpi-card animate-fade-in stagger-4" data-testid="kpi-auditorias">
          <div className="kpi-icon green">
            <ClipboardCheck size={24} />
          </div>
          <div className="kpi-value">{kpis?.total_auditorias || 0}</div>
          <div className="kpi-label">Auditorías</div>
          <div className="flex items-center gap-2 text-sm">
            <span className="badge badge-info">
              {kpis?.auditorias_por_estado?.programada || 0} programadas
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CAPA Trend Chart */}
        <Card data-testid="chart-capa-trend">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">Tendencia de CAPAs</CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/capas')}
              data-testid="view-capas-btn"
            >
              Ver todas <ArrowRight size={16} className="ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={kpis?.tendencia_capas || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="mes" tick={{ fontSize: 12 }} stroke="#64748B" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748B" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }} 
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="abiertas" 
                  stroke={COLORS.warning} 
                  strokeWidth={2}
                  dot={{ fill: COLORS.warning }}
                  name="Abiertas"
                />
                <Line 
                  type="monotone" 
                  dataKey="cerradas" 
                  stroke={COLORS.success} 
                  strokeWidth={2}
                  dot={{ fill: COLORS.success }}
                  name="Cerradas"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Distribution Chart */}
        <Card data-testid="chart-risk-distribution">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">Distribución de Riesgos</CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/riesgos')}
              data-testid="view-risks-btn"
            >
              Ver todos <ArrowRight size={16} className="ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={riskLevelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#64748B" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} stroke="#64748B" width={60} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }} 
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {riskLevelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CAPA Status Pie */}
        <Card data-testid="chart-capa-status">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Estado de CAPAs</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={capaStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {capaStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }} 
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="lg:col-span-2" data-testid="quick-actions">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Acciones Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button 
                variant="outline" 
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate('/documentos')}
                data-testid="quick-new-doc"
              >
                <FileText size={24} className="text-blue-600" />
                <span className="text-xs">Nuevo Documento</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate('/capas')}
                data-testid="quick-new-capa"
              >
                <AlertTriangle size={24} className="text-yellow-600" />
                <span className="text-xs">Nueva CAPA</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate('/riesgos')}
                data-testid="quick-new-risk"
              >
                <Shield size={24} className="text-red-600" />
                <span className="text-xs">Nuevo Riesgo</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate('/auditorias')}
                data-testid="quick-new-audit"
              >
                <ClipboardCheck size={24} className="text-green-600" />
                <span className="text-xs">Nueva Auditoría</span>
              </Button>
            </div>

            {/* Recent Activity */}
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Actividad Reciente</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <CheckCircle2 size={18} className="text-green-600" />
                  <div className="flex-1">
                    <p className="text-sm text-slate-700">Sistema QMS iniciado correctamente</p>
                    <p className="text-xs text-slate-500">Hace unos momentos</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <Clock size={18} className="text-blue-600" />
                  <div className="flex-1">
                    <p className="text-sm text-slate-700">Módulos de calidad listos</p>
                    <p className="text-xs text-slate-500">Sistema operativo</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;
