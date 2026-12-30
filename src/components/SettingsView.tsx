import { useState } from 'react';
import {
  Building2,
  Database,
  Download,
  FolderHeart,
  KeyRound,
  Moon,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Sun,
  Trash2,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { AppConfig, AuthUser, UserRole } from '../types/vehicle';
import { formatMoney } from '../utils/format';
import { APP_VERSION, type ThemeMode } from '../utils/theme';

interface SettingsViewProps {
  config: AppConfig;
  currentUser: AuthUser;
  users: AuthUser[];
  storageMode: 'neon' | 'local';
  mediaMode: 'cloudinary' | 'local';
  vehicleCount: number;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onSaveConfig: (payload: Partial<AppConfig>) => Promise<void>;
  onCreateUser: (payload: {
    nombre: string;
    email: string;
    password: string;
    rol: UserRole;
  }) => Promise<void>;
  onUpdateUser: (
    id: string,
    payload: { nombre?: string; rol?: UserRole; activo?: boolean; password?: string }
  ) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
}

export function SettingsView({
  config,
  currentUser,
  users,
  storageMode,
  mediaMode,
  vehicleCount,
  theme,
  onChangeTheme,
  onSaveConfig,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
}: SettingsViewProps) {
  const [rate, setRate] = useState(String(config.tipoCambioUSD));
  const [agenciaNombre, setAgenciaNombre] = useState(config.agenciaNombre);
  const [agenciaDireccion, setAgenciaDireccion] = useState(config.agenciaDireccion);
  const [agenciaTelefono, setAgenciaTelefono] = useState(config.agenciaTelefono);
  const [agenciaCuit, setAgenciaCuit] = useState(config.agenciaCuit);
  const [saving, setSaving] = useState(false);

  // User creation form
  const [newNombre, setNewNombre] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRol, setNewRol] = useState<UserRole>('vendedor');
  const [userError, setUserError] = useState<string | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);

  // Inline password reset state
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<AppConfig> = {
      agenciaNombre,
      agenciaDireccion,
      agenciaTelefono,
      agenciaCuit,
    };
    if (config.modoDolar === 'manual') {
      const n = Number(rate);
      if (!Number.isFinite(n) || n <= 0) return;
      payload.tipoCambioUSD = n;
    }
    setSaving(true);
    try {
      await onSaveConfig(payload);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    if (!newNombre.trim() || !newEmail.trim() || newPassword.length < 6) {
      setUserError('Completá nombre, email y contraseña (mínimo 6 caracteres).');
      return;
    }
    setCreatingUser(true);
    try {
      await onCreateUser({
        nombre: newNombre.trim(),
        email: newEmail.trim(),
        password: newPassword,
        rol: newRol,
      });
      setNewNombre('');
      setNewEmail('');
      setNewPassword('');
      setNewRol('vendedor');
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'No se pudo crear el usuario.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleResetPassword = async (id: string) => {
    if (resetPassword.length < 6) return;
    await onUpdateUser(id, { password: resetPassword });
    setResetUserId(null);
    setResetPassword('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Configuración, Usuarios y Respaldos</h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Panel exclusivo de Administrador: gestioná cuentas de vendedores, datos de la agencia y copias de seguridad.
        </p>
      </div>

      {/* APARIENCIA (MODO CLARO / OSCURO) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Apariencia de la Aplicación</h3>
            <p className="text-xs text-slate-500">
              Elegí entre Modo Claro o Modo Oscuro (se guarda automáticamente en este dispositivo).
            </p>
          </div>
        </div>
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
              theme === 'light'
                ? 'bg-white text-blue-700 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            Claro
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
              theme === 'dark'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            Oscuro
          </button>
        </div>
      </section>

      {/* PANEL DE USUARIOS (ADMIN + VENDEDORES) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Gestión de Usuarios y Permisos ({users.length})
            </h3>
            <p className="text-xs text-slate-500">
              Los <strong>Vendedores</strong> pueden ver el stock, subir fotos, gestionar clientes, señas, turnos y recibos, pero <strong>tienen bloqueados costos de compra, márgenes, Caja y eliminaciones</strong>.
            </p>
          </div>
        </div>

        {/* Create new user form */}
        <form
          onSubmit={handleCreateUser}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Dar de alta nuevo usuario
          </p>
          {userError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
              {userError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              required
              value={newNombre}
              onChange={(e) => setNewNombre(e.target.value)}
              placeholder="Nombre (ej. Lucas)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="email@agencia.com"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Clave (mín. 6)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <select
              value={newRol}
              onChange={(e) => setNewRol(e.target.value as UserRole)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
            >
              <option value="vendedor">Vendedor (Limitado)</option>
              <option value="admin">Administrador (Total)</option>
            </select>
            <button
              type="submit"
              disabled={creatingUser}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingUser ? 'Creando...' : 'Crear usuario'}
            </button>
          </div>
        </form>

        {/* Users List */}
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
          {users.map((u) => {
            const isMe = u.id === currentUser.id;
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-xs ${
                      u.rol === 'admin'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {u.rol === 'admin' ? <Shield className="h-4 w-4" /> : u.nombre.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-slate-900 truncate">{u.nombre}</p>
                      {isMe && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                          Vos
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          u.rol === 'admin'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {u.rol === 'admin' ? 'Administrador' : 'Vendedor'}
                      </span>
                      {!u.activo && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Desactivado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {resetUserId === u.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        minLength={6}
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        placeholder="Nueva clave (6+)"
                        className="w-36 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleResetPassword(u.id)}
                        className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetUserId(null);
                          setResetPassword('');
                        }}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setResetUserId(u.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      title="Cambiar contraseña"
                    >
                      <KeyRound className="h-3 w-3" />
                      Clave
                    </button>
                  )}

                  {!isMe && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateUser(u.id, { activo: !u.activo })}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          u.activo
                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {u.activo ? <UserX className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Eliminar usuario"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Agency Data + Exchange Rate */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Datos de la Agencia (Boletos y Recibos)</h3>
            <p className="text-xs text-slate-500">
              Se imprimen automáticamente en el encabezado de todos los documentos emitidos.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la Agencia</label>
            <input
              type="text"
              value={agenciaNombre}
              onChange={(e) => setAgenciaNombre(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">CUIT</label>
            <input
              type="text"
              value={agenciaCuit}
              onChange={(e) => setAgenciaCuit(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Dirección</label>
            <input
              type="text"
              value={agenciaDireccion}
              onChange={(e) => setAgenciaDireccion(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono</label>
            <input
              type="text"
              value={agenciaTelefono}
              onChange={(e) => setAgenciaTelefono(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Tipo de cambio USD / ARS (Actual: {formatMoney(config.tipoCambioUSD, 'ARS')} ·{' '}
              {config.modoDolar === 'auto' ? 'Automático en vivo' : 'Manual'})
            </h4>
          </div>
          {config.modoDolar === 'auto' ? (
            <p className="text-xs text-slate-500">
              La cotización se actualiza automáticamente desde internet (fuente:{' '}
              <strong className="text-slate-700">{config.fuenteDolar.toUpperCase()}</strong> ·{' '}
              {config.tipoPrecioDolar}). Podés cambiar el tipo de dólar o pasar a modo manual desde el módulo{' '}
              <strong>Conversor ARS / USD</strong>.
            </p>
          ) : (
            <div className="max-w-xs">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pesos por cada 1 Dólar (Manual)
              </label>
              <input
                type="number"
                min={1}
                step="any"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-900"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || Number(rate) <= 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar configuración
          </button>
        </div>
      </form>

      {/* Backup & Storage Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Respaldo Completo JSON</h3>
              <p className="text-xs text-slate-500">{vehicleCount} vehículo(s) y todos los módulos</p>
            </div>
          </div>
          <a
            href="/api/backup/export"
            download
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition"
          >
            <Download className="h-4 w-4" />
            Descargar respaldo JSON
          </a>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex items-start gap-3">
          <FolderHeart className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 space-y-1.5">
            <p className="font-bold text-slate-800">Estado de Infraestructura · v{APP_VERSION}</p>
            <p>
              Base de datos:{' '}
              <strong className={storageMode === 'neon' ? 'text-emerald-700' : 'text-slate-800'}>
                {storageMode === 'neon' ? 'Neon PostgreSQL (Nube)' : 'Local JSON (PC)'}
              </strong>
            </p>
            <p>
              Fotos:{' '}
              <strong className={mediaMode === 'cloudinary' ? 'text-emerald-700' : 'text-slate-800'}>
                {mediaMode === 'cloudinary' ? 'Cloudinary CDN (Nube)' : 'Carpeta local (data/uploads)'}
              </strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
