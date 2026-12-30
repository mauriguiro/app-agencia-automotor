import { useState } from 'react';
import { Building2, CarFront, Lock, Mail, Moon, ShieldCheck, Sun, User, Eye, EyeOff } from 'lucide-react';
import type { AuthUser } from '../types/vehicle';
import { api } from '../utils/api';
import type { ThemeMode } from '../utils/theme';

interface AuthScreenProps {
  needsSetup: boolean;
  storageMode: 'neon' | 'local';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({ needsSetup, storageMode, theme, onToggleTheme, onAuthenticated }: AuthScreenProps) {
  const [nombre, setNombre] = useState('');
  const [agenciaNombre, setAgenciaNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (needsSetup) {
        const res = await api.setupAdmin({
          nombre,
          email,
          password,
          agenciaNombre: agenciaNombre.trim() || undefined,
        });
        onAuthenticated(res.user);
      } else {
        const res = await api.login(email, password);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4">
      <button
        type="button"
        onClick={onToggleTheme}
        title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
        className="fixed top-4 right-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 backdrop-blur-md px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition cursor-pointer"
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-4 w-4 text-amber-300" />
            <span>Modo Claro</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-blue-300" />
            <span>Modo Oscuro</span>
          </>
        )}
      </button>
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/30">
            <CarFront className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            AutoControl <span className="text-blue-400">Agencia</span>
          </h1>
          <p className="text-xs text-slate-400">
            Sistema privado de gestión automotor · Acceso exclusivo para personal autorizado
          </p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-white p-6 sm:p-7 shadow-2xl space-y-4"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-bold text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {needsSetup ? 'Configuración inicial (Primera vez)' : 'Ingreso seguro'}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 pt-1">
              {needsSetup ? 'Creá tu cuenta de Administrador' : 'Iniciar Sesión'}
            </h2>
            <p className="text-xs text-slate-500">
              {needsSetup
                ? 'Esta será la cuenta principal de dueño (Admin). Luego podrás crear cuentas de Vendedores con permisos limitados desde Configuración.'
                : 'Ingresá con el usuario y contraseña asignados por la agencia.'}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {needsSetup && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre de tu Agencia
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={agenciaNombre}
                    onChange={(e) => setAgenciaNombre(e.target.value)}
                    placeholder="Ej. Automotores San Martín"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tu Nombre (Administrador) *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Martín"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email / Usuario *</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@tuagencia.com"
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña *</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                className="w-full rounded-xl border border-slate-300 pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Verificando...'
              : needsSetup
                ? 'Crear Administrador e Ingresar'
                : 'Ingresar al Sistema'}
          </button>

          <p className="text-center text-[11px] text-slate-400 pt-1">
            Base activa:{' '}
            <strong className="text-slate-600">
              {storageMode === 'neon' ? 'Neon PostgreSQL (Nube)' : 'Local PC (Modo Desarrollo)'}
            </strong>
          </p>
        </form>
      </div>
    </div>
  );
}
