
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UtensilsCrossed, LogOut, Menu as MenuIcon, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Role } from '../types';
import { uiTranslations } from '../translations';

type Language = 'ar' | 'en' | 'it';

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const lang: Language = (localStorage.getItem('lang') as Language) || 'ar';
  const t = uiTranslations[lang as keyof typeof uiTranslations] || uiTranslations.ar;
  const [mobileOpen, setMobileOpen] = useState(false);

  // FIX: add /admin/staff to admin nav (was missing)
  const navLinks = user?.role === Role.ADMIN ? [
    { path: '/admin', label: t.dashboard },
    { path: '/admin/menu', label: t.menu },
    { path: '/admin/staff', label: t.staff },
    { path: '/orders', label: t.orders },
    { path: '/admin/reports', label: t.reports },
  ] : [
    { path: '/waiter', label: t.tables },
    { path: '/orders', label: t.orderTracking },
  ];

  const isRtl = lang === 'ar';

  // Close mobile drawer on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="bg-primary text-white shadow-lg sticky top-0 z-40">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Right (RTL) / Left (LTR): Logo + App Name */}
          <div className="flex items-center gap-3">
            <UtensilsCrossed className={`h-8 w-8 ${isRtl ? 'ml-3' : 'mr-3'} text-accent`} />
            <span className="font-bold text-xl tracking-tight">{t.appName}</span>
          </div>

          {/* Center: Desktop nav */}
          <nav className="hidden md:flex items-center space-x-reverse space-x-4">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === link.path
                    ? 'bg-primary-dark text-accent'
                    : 'hover:bg-primary-dark'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Left (RTL) / Right (LTR): User info + logout + mobile hamburger */}
          <div className={`flex items-center gap-4 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
            <div className={`text-left hidden sm:block ${isRtl ? 'text-left' : 'text-right'}`}>
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-neutral opacity-80">
                {user?.role === Role.ADMIN ? t.admin : t.waiter}
              </p>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-full hover:bg-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-accent"
              aria-label={t.logout}
            >
              <LogOut className={`h-6 w-6 transform ${isRtl ? 'rotate-180' : ''}`} />
            </button>

            {/* Mobile hamburger button */}
            <button
              onClick={() => setMobileOpen(prev => !prev)}
              className="md:hidden p-2 rounded-lg hover:bg-primary-dark transition-colors"
              aria-label="menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <nav className="md:hidden pb-4 pt-2 space-y-1 border-t border-primary-dark/30 animate-fade-in">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className={`block px-4 py-3 rounded-md text-base font-medium transition-colors ${
                  location.pathname === link.path
                    ? 'bg-primary-dark text-accent'
                    : 'hover:bg-primary-dark'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
