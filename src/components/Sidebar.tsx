import {
  ArrowLeftRight,
  BookmarkCheck,
  CalendarClock,
  CarFront,
  ChevronLeft,
  ChevronRight,
  FileText,
  LogOut,
  Moon,
  Plus,
  Settings,
  Shield,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AppModuleId, AuthUser } from '../types/vehicle';
import { formatMoney } from '../utils/format';
import { APP_VERSION, type ThemeMode } from '../utils/theme';

export interface SidebarModuleItem {
  id: AppModuleId;
  label: string;
  section: 'gestion' | 'finanzas' | 'herramientas';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeHighlight?: boolean;
  adminOnly?: boolean;
}

interface SidebarProps {
  currentUser: AuthUser;
  activeModule: AppModuleId;
  collapsed: boolean;
  mobileOpen: boolean;
  counts: {
    vehicles: number;
    clients: number;
    activeReservations: number;
    pendingAppointments: number;
  };
  tipoCambioUSD: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectModule: (id: AppModuleId) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNewVehicle: () => void;
  onLogout: () => void;
}

export function Sidebar({
  currentUser,
  activeModule,
  collapsed,
  mobileOpen,
  counts,
  tipoCambioUSD,
  theme,
  onToggleTheme,
  onSelectModule,
  onToggleCollapse,
  onCloseMobile,
  onNewVehicle,
  onLogout,
}: SidebarProps) {
  const isAdmin = currentUser.rol === 'admin';

  const allModules: SidebarModuleItem[] = [
    {
      id: 'stock',
      label: 'Stock de Vehículos',
      section: 'gestion',
      icon: CarFront,
      badge: String(counts.vehicles),
    },
    {
      id: 'clientes',
      label: 'Clientes / Interesados',
      section: 'gestion',
      icon: Users,
      badge: counts.clients > 0 ? String(counts.clients) : undefined,
    },
    {
      id: 'reservas',
      label: 'Señas y Reservas',
      section: 'gestion',
      icon: BookmarkCheck,
      badge: counts.activeReservations > 0 ? String(counts.activeReservations) : undefined,
      badgeHighlight: counts.activeReservations > 0,
    },
    {
      id: 'agenda',
      label: 'Agenda / Turnos',
      section: 'gestion',
      icon: CalendarClock,
      badge: counts.pendingAppointments > 0 ? String(counts.pendingAppointments) : undefined,
      badgeHighlight: counts.pendingAppointments > 0,
    },
    {
      id: 'caja',
      label: 'Caja y Gastos',
      section: 'finanzas',
      icon: Wallet,
      adminOnly: true,
    },
    {
      id: 'documentos',
      label: 'Boletos y Recibos',
      section: 'finanzas',
      icon: FileText,
    },
    {
      id: 'conversor',
      label: 'Conversor ARS / USD',
      section: 'herramientas',
      icon: ArrowLeftRight,
      badge: formatMoney(tipoCambioUSD, 'ARS'),
    },
    {
      id: 'configuracion',
      label: 'Configuración y Usuarios',
      section: 'herramientas',
      icon: Settings,
      adminOnly: true,
    },
  ];

  const modules = allModules.filter((m) => !m.adminOnly || isAdmin);

  const sections: Array<{ key: SidebarModuleItem['section']; title: string }> = [
    { key: 'gestion', title: 'Gestión' },
    { key: 'finanzas', title: 'Finanzas y Documentos' },
    { key: 'herramientas', title: 'Herramientas' },
  ];

  const handleSelect = (id: AppModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-slate-900 dark:bg-slate-950 text-slate-100 select-none">
      {/* Brand header */}
      <div
        className={`flex items-center border-b border-slate-800 px-3.5 py-4 ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
            <CarFront className="h-5 w-5" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white truncate">
                AutoControl
              </p>
              <p className="text-[10px] font-medium text-slate-400 truncate">
                Agencia Automotor · v{APP_VERSION}
              </p>
            </div>
          )}
        </div>

        {!mobileOpen && !isCompact && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Contraer menú lateral"
            className="hidden lg:inline-flex rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            title="Cerrar menú"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {isCompact && (
        <div className="hidden lg:flex justify-center pt-2.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Desplegar menú lateral"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary Action (Admin only) */}
      {isAdmin && (
        <div className="px-3 pt-4 pb-2">
          <button
            type="button"
            onClick={() => {
              onNewVehicle();
              onCloseMobile();
            }}
            title="Cargar nuevo vehículo"
            className={`flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition cursor-pointer ${
              isCompact ? 'px-2' : 'px-3.5'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Cargar Nuevo Auto</span>}
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {sections.map((section) => {
          const items = modules.filter((m) => m.section === section.key);
          if (items.length === 0) return null;
          return (
            <div key={section.key} className="space-y-1">
              {!isCompact && (
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {section.title}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    title={isCompact ? item.label : undefined}
                    className={`relative flex w-full items-center rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                      isCompact ? 'justify-center px-2' : 'justify-between px-3'
                    } ${
                      active
                        ? 'bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/30'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCompact && item.badge && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-blue-500/30 text-blue-200'
                            : item.badgeHighlight
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isCompact && item.badgeHighlight && (
                      <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom User & Rate Footer */}
      <div className="border-t border-slate-800 p-3 space-y-2">
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          className={`flex w-full items-center rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 py-2 text-xs font-semibold text-slate-200 transition cursor-pointer ${
            isCompact ? 'justify-center px-1.5' : 'justify-between px-3'
          }`}
        >
          {isCompact ? (
            theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-300" />
            ) : (
              <Moon className="h-4 w-4 text-blue-300" />
            )
          ) : (
            <>
              <span className="flex items-center gap-2">
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-blue-300" />
                )}
                <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>
              </span>
              <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                {theme === 'dark' ? 'ON' : 'OFF'}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelect('conversor')}
          title={`Cotización dólar: 1 USD = ${formatMoney(tipoCambioUSD, 'ARS')}`}
          className={`flex w-full items-center rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 py-2 transition cursor-pointer ${
            isCompact ? 'justify-center px-1.5' : 'justify-between px-3'
          }`}
        >
          {isCompact ? (
            <span className="text-[10px] font-extrabold text-emerald-400">USD</span>
          ) : (
            <>
              <span className="text-[11px] font-semibold text-slate-400">1 USD =</span>
              <span className="text-xs font-extrabold text-emerald-400 tabular-nums">
                {formatMoney(tipoCambioUSD, 'ARS')}
              </span>
            </>
          )}
        </button>

        <div
          className={`flex items-center rounded-xl bg-slate-800/50 border border-slate-800 p-2 ${
            isCompact ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          {!isCompact && (
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                {isAdmin && <Shield className="h-3 w-3 text-blue-400 shrink-0" />}
                <span className="truncate">{currentUser.nombre}</span>
              </p>
              <p className="text-[10px] font-semibold text-slate-400">
                {isAdmin ? 'Administrador' : 'Vendedor'}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Cerrar sesión"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden lg:block shrink-0 sticky top-0 h-screen border-r border-slate-800 transition-all duration-200 z-30 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
