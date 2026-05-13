// =============================================================================
// QualityWeb360 - App Principal
// =============================================================================

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import CAPAsPage from './pages/CAPAsPage';
import RisksPage from './pages/RisksPage';
import AuditsPage from './pages/AuditsPage';
import UsersPage from './pages/UsersPage';
import SettingsPage from './pages/SettingsPage';
import HRPage from './pages/HRPage';
import OperationsPage from './pages/OperationsPage';
import './App.css';

// Componente para rutas protegidas con título dinámico
const ProtectedRoute = ({ children, title }) => {
  return (
    <Layout title={title}>
      {children}
    </Layout>
  );
};

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          {/* Ruta pública */}
          <Route path="/login" element={<LoginPage />} />
          
          {/* Rutas protegidas */}
          <Route
            path="/"
            element={
              <ProtectedRoute title="Dashboard">
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/documentos"
            element={
              <ProtectedRoute title="Control de Documentos">
                <DocumentsPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/capas"
            element={
              <ProtectedRoute title="Acciones Correctivas">
                <CAPAsPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/riesgos"
            element={
              <ProtectedRoute title="Gestión de Riesgos">
                <RisksPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/auditorias"
            element={
              <ProtectedRoute title="Auditorías">
                <AuditsPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/rh"
            element={
              <ProtectedRoute title="Recursos Humanos">
                <HRPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/operaciones"
            element={
              <ProtectedRoute title="Operaciones">
                <OperationsPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute title="Gestión de Usuarios">
                <UsersPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/configuracion"
            element={
              <ProtectedRoute title="Configuración">
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          
          {/* Redirigir rutas no encontradas */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      
      {/* Toast notifications */}
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: 'white',
            border: '1px solid #E2E8F0',
            borderRadius: '8px',
          },
        }}
      />
    </AuthProvider>
  );
}

export default App;
