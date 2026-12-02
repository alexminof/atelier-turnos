import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  isUsingDefaultDemoPassword,
  verifyAdminPassword,
} from '../../domain/auth';

interface AdminLoginProps {
  onSuccess: () => void;
  onBackToBooking: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onSuccess,
  onBackToBooking,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showDemoHint, setShowDemoHint] = useState(false);

  const defaultDemoMode = isUsingDefaultDemoPassword();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Ingresa la contraseña de administrador.');
      return;
    }

    if (!verifyAdminPassword(password)) {
      setError('Contraseña incorrecta. Verifica e intenta nuevamente.');
      return;
    }

    setError('');
    onSuccess();
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-900 text-amber-400">
          <Lock className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-xl font-extrabold text-stone-900">
          Acceso Administrador
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Esta sección está protegida para recepción y estilistas del salón.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-stone-700"
            >
              Contraseña de acceso
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ingresa tu contraseña..."
                autoFocus
                className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pl-10 pr-10 text-sm focus:border-amber-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-stone-700"
                aria-label={
                  showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                }
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800"
          >
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            Ingresar al Dashboard
          </button>
        </form>

        {defaultDemoMode && (
          <div className="mt-5 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={() => setShowDemoHint((prev) => !prev)}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              {showDemoHint
                ? 'Ocultar acceso de demostración'
                : '¿Probando la demo del portafolio? Ver clave'}
            </button>

            {showDemoHint && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                <div>
                  <span className="text-amber-700">Clave demo: </span>
                  <code className="font-mono font-bold">atelier2026</code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPassword('atelier2026');
                    setError('');
                  }}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                >
                  Completar
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onBackToBooking}
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al portal de reservas
        </button>
      </div>
    </div>
  );
};
