// =============================================================================
// QualityWeb360 - Componente Sidebar
// =============================================================================

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FileText,
  AlertTriangle,
  Shield,
  ClipboardCheck,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Award,
  Menu,
  Briefcase,
  Building
} from 'lucide-react';

const Sidebar = ({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      section: 'Principal',
      items: [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'auditor', 'usuario', 'rh', 'proveedor'] },
      ]
    },
    {
      section: 'Gestión de Calidad',
      items: [
        { path: '/documentos', icon: FileText, label: 'Control de Documentos', roles: ['admin', 'auditor', 'usuario', 'rh'] },
        { path: '/capas', icon: AlertTriangle, label: 'Acciones Correctivas', roles: ['admin', 'auditor', 'usuario'] },
        { path: '/riesgos', icon: Shield, label: 'Gestión de Riesgos', roles: ['admin', 'auditor'] },
        { path: '/auditorias', icon: ClipboardCheck, label: 'Auditorías', roles: ['admin', 'auditor'] },
      ]
    },
    {
      section: 'Recursos Humanos',
      items: [
        { path: '/rh', icon: Briefcase, label: 'RH - Requisiciones', roles: ['admin', 'rh', 'usuario'] },
      ]
    },
    {
      section: 'Operaciones',
      items: [
        { path: '/operaciones', icon: Building, label: 'Quejas y Proveedores', roles: ['admin', 'auditor', 'usuario'] },
      ]
    },
    {
      section: 'Administración',
      items: [
        { path: '/usuarios', icon: Users, label: 'Usuarios', roles: ['admin', 'rh'] },
        { path: '/configuracion', icon: Settings, label: 'Configuración', roles: ['admin'] },
      ]
    },
  ];

  const renderNavItem = (item) => {
    if (!hasRole(item.roles)) return null;
    
    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `sidebar-link ${isActive ? 'active' : ''}`
        }
        data-testid={`nav-${item.path.replace('/', '') || 'dashboard'}`}
      >
        <item.icon size={20} strokeWidth={1.5} />
        {!collapsed && <span>{item.label}</span>}
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="sidebar-overlay active lg:hidden" 
          onClick={() => setMobileOpen(false)}
          data-testid="sidebar-overlay"
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}
        data-testid="sidebar"
      >
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Award size={24} className="text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-white font-semibold text-sm">QualityWeb</span>
              <span className="text-slate-400 text-xs">360</span>
            </div>
          )}
          
          {/* Toggle Button - Desktop */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-slate-400 hover:text-white transition-colors hidden lg:block"
            data-testid="sidebar-toggle"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav flex-1 overflow-y-auto">
          {navItems.map((section, idx) => (
            <div key={idx}>
              {!collapsed && (
                <div className="sidebar-section">{section.section}</div>
              )}
              {section.items.map(renderNavItem)}
            </div>
          ))}
        </nav>

        {/* User & Logout */}
        <div className="border-t border-slate-700 p-4">
          {!collapsed && user && (
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {user.nombre?.charAt(0)}{user.apellido?.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">
                  {user.nombre} {user.apellido}
                </p>
                <p className="text-slate-400 text-xs capitalize">{user.role}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-900/20"
            data-testid="logout-btn"
          >
            <LogOut size={20} strokeWidth={1.5} />
            {!collapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
