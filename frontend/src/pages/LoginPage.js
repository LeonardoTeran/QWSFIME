// =============================================================================
// QualityWeb360 - Página de Login
// =============================================================================

import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Award, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [registerData, setRegisterData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);
    
    if (result.success) {
      toast.success('Bienvenido a QualityWeb360');
      navigate('/');
    } else {
      toast.error(result.error);
    }
    
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (registerData.password !== registerData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: registerData.email,
          password: registerData.password,
          nombre: registerData.nombre,
          apellido: registerData.apellido,
          role: 'usuario'
        })
      });

      if (response.ok) {
        toast.success('Usuario registrado. Ahora puede iniciar sesión.');
        setIsRegister(false);
        setEmail(registerData.email);
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Error al registrar');
      }
    } catch (error) {
      toast.error('Error de conexión');
    }

    setLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-card animate-fade-in">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <Award size={28} />
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              QualityWeb
            </span>
            <span className="text-sm text-slate-500 -mt-1">360</span>
          </div>
        </div>

        <h1 className="login-title">
          {isRegister ? 'Crear Cuenta' : 'Iniciar Sesión'}
        </h1>
        <p className="login-subtitle">
          {isRegister 
            ? 'Complete los datos para registrarse'
            : 'Sistema de Gestión de Calidad ISO 9001:2015'
          }
        </p>

        {!isRegister ? (
          // Login Form
          <form onSubmit={handleLogin} data-testid="login-form">
            <div className="form-group">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@empresa.com"
                required
                data-testid="login-email"
              />
            </div>

            <div className="form-group">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  data-testid="login-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  data-testid="toggle-password"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full mt-6"
              disabled={loading}
              data-testid="login-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Ingresando...
                </>
              ) : (
                'Ingresar'
              )}
            </Button>
          </form>
        ) : (
          // Register Form
          <form onSubmit={handleRegister} data-testid="register-form">
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <Label htmlFor="nombre">Nombre</Label>
                <Input
                  id="nombre"
                  value={registerData.nombre}
                  onChange={(e) => setRegisterData({...registerData, nombre: e.target.value})}
                  placeholder="Juan"
                  required
                  data-testid="register-nombre"
                />
              </div>
              <div className="form-group">
                <Label htmlFor="apellido">Apellido</Label>
                <Input
                  id="apellido"
                  value={registerData.apellido}
                  onChange={(e) => setRegisterData({...registerData, apellido: e.target.value})}
                  placeholder="Pérez"
                  required
                  data-testid="register-apellido"
                />
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="reg-email">Correo Electrónico</Label>
              <Input
                id="reg-email"
                type="email"
                value={registerData.email}
                onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                placeholder="correo@empresa.com"
                required
                data-testid="register-email"
              />
            </div>

            <div className="form-group">
              <Label htmlFor="reg-password">Contraseña</Label>
              <Input
                id="reg-password"
                type="password"
                value={registerData.password}
                onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                placeholder="••••••••"
                required
                data-testid="register-password"
              />
            </div>

            <div className="form-group">
              <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
              <Input
                id="confirm-password"
                type="password"
                value={registerData.confirmPassword}
                onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                placeholder="••••••••"
                required
                data-testid="register-confirm-password"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full mt-6"
              disabled={loading}
              data-testid="register-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                'Crear Cuenta'
              )}
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            data-testid="toggle-auth-mode"
          >
            {isRegister 
              ? '¿Ya tiene cuenta? Iniciar sesión'
              : '¿No tiene cuenta? Registrarse'
            }
          </button>
        </div>

        {/* Demo Credentials */}
        {!isRegister && (
          <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-xs text-slate-500 text-center mb-2">
              Credenciales de demostración:
            </p>
            <p className="text-xs text-slate-600 text-center font-mono">
              admin@qms.com / admin123
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
