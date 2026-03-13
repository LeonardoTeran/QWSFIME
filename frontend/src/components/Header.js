// =============================================================================
// QualityWeb360 - Componente Header
// =============================================================================

import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Menu, Bell, Search, User } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Button } from './ui/button';

const Header = ({ title, onMenuClick }) => {
  const { user, logout } = useAuth();

  return (
    <header className="header" data-testid="header">
      <div className="flex items-center gap-4">
        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 hover:bg-slate-100 rounded-md transition-colors"
          data-testid="mobile-menu-btn"
        >
          <Menu size={20} className="text-slate-600" />
        </button>
        
        <h1 className="header-title" data-testid="page-title">{title}</h1>
      </div>

      <div className="header-actions">
        {/* Search - Desktop */}
        <div className="hidden md:flex items-center gap-2 bg-slate-100 rounded-md px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input
            type="text"
            placeholder="Buscar..."
            className="bg-transparent border-none outline-none text-sm w-48"
            data-testid="search-input"
          />
        </div>

        {/* Notifications */}
        <button 
          className="relative p-2 hover:bg-slate-100 rounded-md transition-colors"
          data-testid="notifications-btn"
        >
          <Bell size={20} className="text-slate-600" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              className="flex items-center gap-2"
              data-testid="user-menu-btn"
            >
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
              </div>
              <span className="hidden sm:block text-sm font-medium">
                {user?.nombre} {user?.apellido}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-profile">
              <User className="mr-2 h-4 w-4" />
              <span>Perfil</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={logout}
              className="text-red-600"
              data-testid="menu-logout"
            >
              Cerrar Sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default Header;
