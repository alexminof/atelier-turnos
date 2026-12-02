import React, { useEffect, useState } from 'react';
import { CalendarPlus, LayoutDashboard, Lock, Scissors } from 'lucide-react';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLogin } from './components/admin/AdminLogin';
import { BookingPortal } from './components/booking/BookingPortal';
import { ToastContainer } from './components/ui/ToastContainer';
import { SalonProvider } from './context/SalonContext';
import { isAdminSessionActive, persistAdminSession } from './domain/auth';

type AppMode = 'booking' | 'admin';

function readModeFromHash(): AppMode {
  return window.location.hash.startsWith('#/admin') ? 'admin' : 'booking';
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(readModeFromHash);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() =>
    isAdminSessionActive(),
  );

  useEffect(() => {
    const onHashChange = () => setMode(readModeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const switchMode = (next: AppMode) => {
    setMode(next);
    window.location.hash = next === 'admin' ? '#/admin' : '#/reservar';
  };

  const handleLoginSuccess = () => {
    persistAdminSession(true);
    setIsAdminAuthenticated(true);
  };

  const handleLogout = () => {
    persistAdminSession(false);
    setIsAdminAuthenticated(false);
    switchMode('booking');
  };

  return (
    <SalonProvider>
      <div className="min-h-screen bg-stone-50 text-stone-900">
        {/* Top SaaS Header */}
        <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
                <Scissors className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-stone-900">
                  Atelier<span className="text-amber-600">.turnos</span>
                </span>
                <span className="ml-2 hidden rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-500 sm:inline">
                  SaaS Demo
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('booking')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'booking'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Portal Cliente
              </button>
              <button
                type="button"
                onClick={() => switchMode('admin')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'admin'
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {isAdminAuthenticated ? (
                  <LayoutDashboard className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                Dashboard Admin
              </button>
            </div>
          </div>
        </header>

        {mode === 'booking' ? (
          <BookingPortal />
        ) : isAdminAuthenticated ? (
          <AdminLayout onLogout={handleLogout} />
        ) : (
          <AdminLogin
            onSuccess={handleLoginSuccess}
            onBackToBooking={() => switchMode('booking')}
          />
        )}

        <ToastContainer />
      </div>
    </SalonProvider>
  );
};

export default App;
