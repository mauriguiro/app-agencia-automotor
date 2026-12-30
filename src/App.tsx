import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  FolderOpen,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {
  AppConfig,
  AppModuleId,
  Appointment,
  AuthUser,
  CashflowEntry,
  Client,
  DisplayCurrencyMode,
  DollarQuote,
  EmittedDocument,
  FilterState,
  Reservation,
  UserRole,
  Vehicle,
  VehicleStatus,
} from './types/vehicle';
import { api } from './utils/api';
import { convertMoney, formatMoney } from './utils/format';
import { applyTheme, getInitialTheme, type ThemeMode } from './utils/theme';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { FilterBar } from './components/FilterBar';
import { VehicleCard } from './components/VehicleCard';
import { KpiSectionList, type KpiSectionId } from './components/KpiSectionList';
import { VehicleFormModal } from './components/VehicleFormModal';
import { CurrencyConverterView } from './components/CurrencyConverterView';
import { SettingsView } from './components/SettingsView';
import { ClientsView } from './components/ClientsView';
import { ReservationsView } from './components/ReservationsView';
import { CashflowView } from './components/CashflowView';
import { AgendaView } from './components/AgendaView';
import { DocumentsView } from './components/DocumentsView';

const INITIAL_FILTERS: FilterState = {
  search: '',
  marca: '',
  modelo: '',
  anioDesde: '',
  anioHasta: '',
  valorDesde: '',
  valorHasta: '',
  moneda: 'ALL',
  estado: 'ALL',
  orden: 'recientes',
};

const DEFAULT_CONFIG: AppConfig = {
  tipoCambioUSD: 1700,
  modoDolar: 'auto',
  fuenteDolar: 'blue',
  tipoPrecioDolar: 'venta',
  dolarActualizadoAt: '',
  agenciaNombre: 'AutoControl Automotores',
  agenciaDireccion: 'Av. Libertador 1450, Buenos Aires',
  agenciaTelefono: '11 4555-8900',
  agenciaCuit: '30-71234567-9',
  updatedAt: '',
};

const SOURCE_SHORT: Record<AppConfig['fuenteDolar'], string> = {
  blue: 'Blue',
  oficial: 'Oficial',
  bolsa: 'MEP',
  contadoconliqui: 'CCL',
};

export default function App() {
  // Authentication state
  const [authChecking, setAuthChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [storageMode, setStorageMode] = useState<'neon' | 'local'>('local');
  const [mediaMode, setMediaMode] = useState<'cloudinary' | 'local'>('local');

  // Data state
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [cashflow, setCashflow] = useState<CashflowEntry[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [documents, setDocuments] = useState<EmittedDocument[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [dollarQuotes, setDollarQuotes] = useState<DollarQuote[]>([]);
  const [dollarOnline, setDollarOnline] = useState(true);
  const [syncingDollar, setSyncingDollar] = useState(false);
  const [lastDollarSyncMs, setLastDollarSyncMs] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [selectedKpiSection, setSelectedKpiSection] = useState<KpiSectionId | null>(null);
  const [clientMode, setClientMode] = useState(false);

  // Navigation & sidebar state
  const [activeModule, setActiveModule] = useState<AppModuleId>('stock');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cross-module prefill helpers
  const [prefillReserveClient, setPrefillReserveClient] = useState<Client | null>(null);
  const [prefillAgendaClient, setPrefillAgendaClient] = useState<Client | null>(null);
  const [prefillDocReservation, setPrefillDocReservation] = useState<Reservation | null>(null);

  // Global currency display mode
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrencyMode>('ORIGINAL');

  // Theme (Light / Dark)
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);
  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = currentUser?.rol === 'admin';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // 1. Check auth status on startup
  const checkAuth = useCallback(async () => {
    setAuthChecking(true);
    try {
      const status = await api.getAuthStatus();
      setNeedsSetup(status.needsSetup);
      setCurrentUser(status.user);
      setStorageMode(status.storageMode);
      setMediaMode(status.mediaMode);
    } catch {
      setCurrentUser(null);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const syncLiveDollar = useCallback(
    async (force = false, silent = false) => {
      if (!currentUser) return;
      setSyncingDollar(true);
      try {
        const live = await api.getLiveDollar(force);
        setDollarQuotes(live.cotizaciones || []);
        setDollarOnline(live.online);
        if (live.config) setConfig(live.config);
        setLastDollarSyncMs(Date.now());
        if (!silent) {
          showToast(
            live.online
              ? `Dólar actualizado (${SOURCE_SHORT[live.config.fuenteDolar]}): ${formatMoney(live.config.tipoCambioUSD, 'ARS')}`
              : 'Sin conexión a internet: usando última cotización guardada.'
          );
        }
      } catch {
        setDollarOnline(false);
      } finally {
        setSyncingDollar(false);
      }
    },
    [currentUser, showToast]
  );

  // 2. Load data once authenticated
  const loadData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const adminUser = currentUser.rol === 'admin';
    try {
      const [
        vehiclesData,
        liveDollarData,
        clientsData,
        reservationsData,
        cashflowData,
        appointmentsData,
        documentsData,
        usersData,
      ] = await Promise.all([
        api.listVehicles(),
        api.getLiveDollar(false).catch(async () => ({
          online: false,
          cached: false,
          fetchedAt: null,
          cotizaciones: [],
          config: await api.getConfig().catch(() => DEFAULT_CONFIG),
        })),
        api.listClients().catch(() => []),
        api.listReservations().catch(() => []),
        adminUser ? api.listCashflow().catch(() => []) : Promise.resolve([]),
        api.listAppointments().catch(() => []),
        api.listDocuments().catch(() => []),
        adminUser ? api.listUsers().catch(() => []) : Promise.resolve([]),
      ]);
      setVehicles(vehiclesData);
      setConfig(liveDollarData.config || DEFAULT_CONFIG);
      setDollarQuotes(liveDollarData.cotizaciones || []);
      setDollarOnline(Boolean(liveDollarData.online));
      setLastDollarSyncMs(Date.now());
      setClients(clientsData);
      setReservations(reservationsData);
      setCashflow(cashflowData);
      setAppointments(appointmentsData);
      setDocuments(documentsData);
      setUsers(usersData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor.'
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      setActiveModule('stock');
      loadData();
    }
  }, [currentUser, loadData]);

  // Background auto-refresh every 10 minutes
  useEffect(() => {
    if (!currentUser || config.modoDolar !== 'auto') return;
    const id = window.setInterval(() => {
      syncLiveDollar(true, true);
    }, 10 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [currentUser, config.modoDolar, syncLiveDollar]);

  useEffect(() => {
    if (editingVehicle) {
      const fresh = vehicles.find((v) => v.id === editingVehicle.id);
      if (fresh) setEditingVehicle(fresh);
    }
  }, [vehicles, editingVehicle]);

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    setVehicles([]);
    setClients([]);
    setReservations([]);
    setCashflow([]);
    setAppointments([]);
    setDocuments([]);
    setUsers([]);
    setActiveModule('stock');
  };

  const handleSaveConfig = async (payload: Partial<AppConfig>) => {
    const saved = await api.updateConfig(payload);
    setConfig(saved);
    showToast(`Configuración guardada (1 USD = ${formatMoney(saved.tipoCambioUSD, 'ARS')})`);
  };

  // ===== USERS HANDLERS (ADMIN ONLY) =====
  const handleCreateUser = async (payload: {
    nombre: string;
    email: string;
    password: string;
    rol: UserRole;
  }) => {
    const created = await api.createUser(payload);
    setUsers((prev) => [...prev, created]);
    showToast(`Usuario ${created.nombre} (${created.rol}) creado.`);
  };

  const handleUpdateUser = async (
    id: string,
    payload: { nombre?: string; rol?: UserRole; activo?: boolean; password?: string }
  ) => {
    const updated = await api.updateUser(id, payload);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast(`Usuario ${updated.nombre} actualizado.`);
  };

  const handleDeleteUser = async (id: string) => {
    await api.deleteUser(id);
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast('Usuario eliminado.');
  };

  const filteredVehicles = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const anioDesde = filters.anioDesde ? Number(filters.anioDesde) : null;
    const anioHasta = filters.anioHasta ? Number(filters.anioHasta) : null;
    const valorDesde = filters.valorDesde ? Number(filters.valorDesde) : null;
    const valorHasta = filters.valorHasta ? Number(filters.valorHasta) : null;

    const getComparablePrice = (v: Vehicle): number | null => {
      const raw =
        v.estado === 'vendido' && v.venta?.precioFinal != null
          ? v.venta.precioFinal
          : v.precioVenta;
      if (raw === null || raw === undefined) return null;
      if (filters.moneda !== 'ALL') {
        return convertMoney(raw, v.moneda, filters.moneda, config.tipoCambioUSD);
      }
      if (displayCurrency !== 'ORIGINAL') {
        return convertMoney(raw, v.moneda, displayCurrency, config.tipoCambioUSD);
      }
      return raw;
    };

    const list = vehicles.filter((v) => {
      if (filters.estado !== 'ALL' && v.estado !== filters.estado) return false;
      if (filters.moneda !== 'ALL' && v.moneda !== filters.moneda) return false;
      if (filters.marca && v.marca.toLowerCase() !== filters.marca.toLowerCase()) return false;
      if (filters.modelo && v.modelo.toLowerCase() !== filters.modelo.toLowerCase()) return false;

      if (anioDesde !== null && v.anio < anioDesde) return false;
      if (anioHasta !== null && v.anio > anioHasta) return false;

      const price = getComparablePrice(v);
      if (valorDesde !== null && (price === null || price < valorDesde)) return false;
      if (valorHasta !== null && (price === null || price > valorHasta)) return false;

      if (q) {
        const haystack = [
          v.patente,
          v.patenteKey,
          v.marca,
          v.modelo,
          v.version,
          String(v.anio),
          v.color,
          v.tipo,
          v.combustible,
          v.detalles,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      switch (filters.orden) {
        case 'patente_asc':
          return a.patente.localeCompare(b.patente, 'es');
        case 'precio_asc': {
          const pa =
            convertMoney(a.precioVenta, a.moneda, 'USD', config.tipoCambioUSD) ?? Infinity;
          const pb =
            convertMoney(b.precioVenta, b.moneda, 'USD', config.tipoCambioUSD) ?? Infinity;
          return pa - pb;
        }
        case 'precio_desc': {
          const pa = convertMoney(a.precioVenta, a.moneda, 'USD', config.tipoCambioUSD) ?? -1;
          const pb = convertMoney(b.precioVenta, b.moneda, 'USD', config.tipoCambioUSD) ?? -1;
          return pb - pa;
        }
        case 'anio_desc':
          return b.anio - a.anio;
        case 'anio_asc':
          return a.anio - b.anio;
        case 'recientes':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return list;
  }, [vehicles, filters, displayCurrency, config.tipoCambioUSD]);

  const stats = useMemo(() => {
    const disponibles = vehicles.filter((v) => v.estado === 'disponible');
    const preparacion = vehicles.filter((v) => v.estado === 'preparacion');
    const reservados = vehicles.filter((v) => v.estado === 'reservado');
    const vendidos = vehicles.filter((v) => v.estado === 'vendido');

    const activeVehicles = vehicles.filter((v) => v.estado !== 'vendido');
    const stockARS = activeVehicles
      .filter((v) => v.moneda === 'ARS')
      .reduce((acc, v) => acc + (v.precioVenta || 0), 0);
    const stockUSD = activeVehicles
      .filter((v) => v.moneda === 'USD')
      .reduce((acc, v) => acc + (v.precioVenta || 0), 0);

    const unifiedARS = activeVehicles.reduce(
      (acc, v) => acc + (convertMoney(v.precioVenta, v.moneda, 'ARS', config.tipoCambioUSD) || 0),
      0
    );
    const unifiedUSD = activeVehicles.reduce(
      (acc, v) => acc + (convertMoney(v.precioVenta, v.moneda, 'USD', config.tipoCambioUSD) || 0),
      0
    );

    return {
      disponibles: disponibles.length,
      preparacion: preparacion.length,
      reservados: reservados.length,
      vendidos: vendidos.length,
      stockARS,
      stockUSD,
      unifiedARS,
      unifiedUSD,
    };
  }, [vehicles, config.tipoCambioUSD]);

  const sidebarCounts = useMemo(
    () => ({
      vehicles: vehicles.length,
      clients: clients.length,
      activeReservations: reservations.filter((r) => r.estado === 'activa').length,
      pendingAppointments: appointments.filter((a) => a.estado === 'pendiente').length,
    }),
    [vehicles.length, clients.length, reservations, appointments]
  );

  // ===== VEHICLE HANDLERS =====
  const toggleExpand = (id: string) => {
    const willOpen = !expandedIds[id];
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    if (willOpen && config.modoDolar === 'auto' && Date.now() - lastDollarSyncMs > 3 * 60 * 1000) {
      syncLiveDollar(false, true);
    }
  };

  const openCreateModal = () => {
    if (!isAdmin) return;
    setEditingVehicle(null);
    setModalOpen(true);
  };

  const openEditModal = (vehicle: Vehicle) => {
    if (!isAdmin) return;
    setEditingVehicle(vehicle);
    setModalOpen(true);
  };

  const upsertVehicle = useCallback((saved: Vehicle) => {
    setVehicles((prev) => {
      const exists = prev.some((v) => v.id === saved.id);
      return exists ? prev.map((v) => (v.id === saved.id ? saved : v)) : [saved, ...prev];
    });
  }, []);

  const handleSaveVehicle = async (
    payload: Partial<Vehicle>,
    pendingPhotos: File[],
    onPhotoProgress?: (done: number, total: number) => void
  ) => {
    const wasEditing = Boolean(editingVehicle);
    let saved: Vehicle;
    if (editingVehicle) {
      saved = await api.updateVehicle(editingVehicle.id, payload);
    } else {
      saved = await api.createVehicle(payload);
      // Keep reference in case a photo upload fails partway through so retry updates instead of duplicating
      setEditingVehicle(saved);
    }

    upsertVehicle(saved);

    if (pendingPhotos.length > 0) {
      saved = await api.uploadPhotos(saved.id, pendingPhotos, onPhotoProgress, upsertVehicle);
      upsertVehicle(saved);
    }

    setActiveModule('stock');
    setExpandedIds((prev) => ({ ...prev, [saved.id]: true }));
    showToast(
      wasEditing
        ? `Ficha de ${saved.patente} actualizada.`
        : pendingPhotos.length > 0
          ? `Vehículo ${saved.patente} ingresado con ${pendingPhotos.length} foto(s).`
          : `Vehículo ${saved.patente} ingresado al stock.`
    );
  };

  const handleDeleteVehicle = async (vehicle: Vehicle) => {
    try {
      await api.deleteVehicle(vehicle.id);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicle.id));
      showToast(`Vehículo ${vehicle.patente} eliminado.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar.');
    }
  };

  const handleStatusChange = async (vehicle: Vehicle, nextStatus: VehicleStatus) => {
    try {
      const updated = await api.updateStatus(vehicle.id, nextStatus);
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      showToast(`Estado de ${vehicle.patente} actualizado.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al actualizar estado.');
    }
  };

  const handleUploadPhotos = async (
    vehicle: Vehicle,
    files: File[],
    onProgress?: (done: number, total: number) => void
  ) => {
    try {
      const updated = await api.uploadPhotos(vehicle.id, files, onProgress, upsertVehicle);
      upsertVehicle(updated);
      showToast(`${files.length} foto(s) agregadas a ${vehicle.patente}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir fotos.');
    }
  };

  const handleSetCoverPhoto = async (vehicleId: string, photoId: string) => {
    try {
      const updated = await api.setCoverPhoto(vehicleId, photoId);
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      showToast('Foto de portada actualizada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al cambiar portada.');
    }
  };

  const handleDeletePhoto = async (vehicleId: string, photoId: string) => {
    try {
      const updated = await api.deletePhoto(vehicleId, photoId);
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      showToast('Foto eliminada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar foto.');
    }
  };

  // ===== CLIENTS HANDLERS =====
  const handleCreateClient = async (payload: Partial<Client>) => {
    const created = await api.createClient(payload);
    setClients((prev) => [created, ...prev]);
    showToast(`Cliente ${created.nombre} registrado.`);
  };

  const handleUpdateClient = async (id: string, payload: Partial<Client>) => {
    const updated = await api.updateClient(id, payload);
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    showToast('Datos del cliente actualizados.');
  };

  const handleDeleteClient = async (id: string) => {
    await api.deleteClient(id);
    setClients((prev) => prev.filter((c) => c.id !== id));
    showToast('Cliente eliminado.');
  };

  // ===== RESERVATIONS HANDLERS =====
  const handleCreateReservation = async (
    payload: Partial<Reservation> & {
      marcarVehiculoReservado?: boolean;
      registrarEnCaja?: boolean;
    }
  ) => {
    const created = await api.createReservation(payload);
    setReservations((prev) => [created, ...prev]);
    const freshVehicles = await api.listVehicles();
    setVehicles(freshVehicles);
    if (isAdmin) {
      const freshCaja = await api.listCashflow().catch(() => []);
      setCashflow(freshCaja);
    }
    showToast(`Seña ${created.numero} registrada para ${created.patente}.`);
  };

  const handleUpdateReservation = async (
    id: string,
    payload: Partial<Reservation> & { sincronizarVehiculo?: boolean }
  ) => {
    const updated = await api.updateReservation(id, payload);
    setReservations((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (payload.sincronizarVehiculo) {
      const freshVehicles = await api.listVehicles();
      setVehicles(freshVehicles);
    }
    showToast(`Reserva ${updated.numero} actualizada.`);
  };

  const handleDeleteReservation = async (id: string) => {
    await api.deleteReservation(id);
    setReservations((prev) => prev.filter((r) => r.id !== id));
    showToast('Reserva eliminada.');
  };

  // ===== CASHFLOW HANDLERS =====
  const handleCreateCashflow = async (payload: Partial<CashflowEntry>) => {
    const created = await api.createCashflow(payload);
    setCashflow((prev) => [created, ...prev]);
    showToast('Movimiento registrado en Caja.');
  };

  const handleDeleteCashflow = async (id: string) => {
    await api.deleteCashflow(id);
    setCashflow((prev) => prev.filter((m) => m.id !== id));
    showToast('Movimiento eliminado de Caja.');
  };

  // ===== AGENDA HANDLERS =====
  const handleCreateAppointment = async (payload: Partial<Appointment>) => {
    const created = await api.createAppointment(payload);
    setAppointments((prev) => [created, ...prev]);
    showToast('Turno agendado.');
  };

  const handleUpdateAppointment = async (id: string, payload: Partial<Appointment>) => {
    const updated = await api.updateAppointment(id, payload);
    setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleDeleteAppointment = async (id: string) => {
    await api.deleteAppointment(id);
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    showToast('Turno eliminado.');
  };

  // ===== DOCUMENTS HANDLERS =====
  const handleSaveDocument = async (payload: Partial<EmittedDocument>) => {
    const saved = await api.createDocument(payload);
    setDocuments((prev) => [saved, ...prev]);
    showToast(`Documento ${saved.numero} guardado en el historial.`);
    return saved;
  };

  const handleDeleteDocument = async (id: string) => {
    await api.deleteDocument(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    showToast('Documento eliminado del historial.');
  };

  // Show loading splash while checking auth session
  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-3">
        <RefreshCw className="h-7 w-7 animate-spin text-blue-500" />
        <p className="text-sm font-medium text-slate-300">Iniciando AutoControl Agencia...</p>
      </div>
    );
  }

  // Gate the entire app behind Login / First-time Admin Setup
  if (!currentUser) {
    return (
      <AuthScreen
        needsSetup={needsSetup}
        storageMode={storageMode}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuthenticated={(user) => {
          setNeedsSetup(false);
          setCurrentUser(user);
        }}
      />
    );
  }

  const moduleTitles: Record<AppModuleId, string> = {
    stock: 'Stock de Vehículos',
    clientes: 'Clientes e Interesados',
    reservas: 'Señas y Reservas',
    caja: 'Caja y Gastos',
    agenda: 'Agenda y Turnos',
    documentos: 'Boletos y Recibos',
    conversor: 'Conversor ARS ↔ USD',
    configuracion: 'Configuración y Usuarios',
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Collapsible Modular Sidebar */}
      <Sidebar
        currentUser={currentUser}
        activeModule={activeModule}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        counts={sidebarCounts}
        tipoCambioUSD={config.tipoCambioUSD}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectModule={setActiveModule}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNewVehicle={openCreateModal}
        onLogout={handleLogout}
      />

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Abrir menú lateral"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                className="hidden lg:inline-flex rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                title={sidebarCollapsed ? 'Desplegar menú lateral' : 'Contraer menú lateral'}
                aria-label="Alternar menú lateral"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                  {moduleTitles[activeModule]}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeModule === 'stock' && (
                <div
                  className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold"
                  title="Elegí en qué moneda visualizar los precios del listado"
                >
                  {(
                    [
                      ['ORIGINAL', 'Original'],
                      ['ARS', '$ ARS'],
                      ['USD', 'U$S USD'],
                    ] as Array<[DisplayCurrencyMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDisplayCurrency(mode)}
                      className={`rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                        displayCurrency === mode
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setActiveModule((prev) => (prev === 'conversor' ? 'stock' : 'conversor'))
                  }
                  title={
                    config.modoDolar === 'auto'
                      ? `Cotización automática (${SOURCE_SHORT[config.fuenteDolar]} ${config.tipoPrecioDolar}) · Clic para abrir conversor`
                      : 'Cotización manual · Clic para abrir conversor'
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    activeModule === 'conversor'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      config.modoDolar === 'auto'
                        ? dollarOnline
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-amber-400'
                        : 'bg-slate-400'
                    }`}
                  />
                  <ArrowLeftRight className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="hidden sm:inline tabular-nums">
                    {config.modoDolar === 'auto' ? SOURCE_SHORT[config.fuenteDolar] : 'Manual'}{' '}
                    {formatMoney(config.tipoCambioUSD, 'ARS')}
                  </span>
                </button>
                {config.modoDolar === 'auto' && (
                  <button
                    type="button"
                    disabled={syncingDollar}
                    onClick={() => syncLiveDollar(true, false)}
                    title="Actualizar cotización del dólar ahora"
                    className="border-l border-slate-200 px-2 py-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-700 transition disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingDollar ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>

              {activeModule === 'stock' && isAdmin && (
                <button
                  type="button"
                  onClick={() => setClientMode((prev) => !prev)}
                  title="Oculta precios de compra, gastos internos, márgenes y datos del titular anterior"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    clientMode
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {clientMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span className="hidden md:inline">
                    {clientMode ? 'Modo Cliente: ON' : 'Modo Cliente'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
                aria-label={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span className="hidden xl:inline">
                  {theme === 'dark' ? 'Claro' : 'Oscuro'}
                </span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cargar Auto</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main View Area */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 space-y-5">
          {activeModule === 'clientes' ? (
            <ClientsView
              clients={clients}
              vehicles={vehicles}
              tipoCambioUSD={config.tipoCambioUSD}
              isAdmin={isAdmin}
              onCreate={handleCreateClient}
              onUpdate={handleUpdateClient}
              onDelete={handleDeleteClient}
              onQuickReserve={(client) => {
                setPrefillReserveClient(client);
                setActiveModule('reservas');
              }}
              onQuickSchedule={(client) => {
                setPrefillAgendaClient(client);
                setActiveModule('agenda');
              }}
            />
          ) : activeModule === 'reservas' ? (
            <ReservationsView
              reservations={reservations}
              vehicles={vehicles}
              clients={clients}
              tipoCambioUSD={config.tipoCambioUSD}
              isAdmin={isAdmin}
              prefillClient={prefillReserveClient}
              onClearPrefill={() => setPrefillReserveClient(null)}
              onCreate={handleCreateReservation}
              onUpdate={handleUpdateReservation}
              onDelete={handleDeleteReservation}
              onEmitReceipt={(reservation) => {
                setPrefillDocReservation(reservation);
                setActiveModule('documentos');
              }}
            />
          ) : activeModule === 'caja' && isAdmin ? (
            <CashflowView
              entries={cashflow}
              vehicles={vehicles}
              tipoCambioUSD={config.tipoCambioUSD}
              onCreate={handleCreateCashflow}
              onDelete={handleDeleteCashflow}
            />
          ) : activeModule === 'agenda' ? (
            <AgendaView
              appointments={appointments}
              vehicles={vehicles}
              clients={clients}
              isAdmin={isAdmin}
              prefillClient={prefillAgendaClient}
              onClearPrefill={() => setPrefillAgendaClient(null)}
              onCreate={handleCreateAppointment}
              onUpdate={handleUpdateAppointment}
              onDelete={handleDeleteAppointment}
            />
          ) : activeModule === 'documentos' ? (
            <DocumentsView
              config={config}
              vehicles={vehicles}
              clients={clients}
              reservations={reservations}
              documents={documents}
              isAdmin={isAdmin}
              prefillReservation={prefillDocReservation}
              onClearPrefill={() => setPrefillDocReservation(null)}
              onSaveDocument={handleSaveDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          ) : activeModule === 'conversor' ? (
            <CurrencyConverterView
              config={config}
              quotes={dollarQuotes}
              dollarOnline={dollarOnline}
              syncingDollar={syncingDollar}
              vehicles={vehicles}
              isAdmin={isAdmin}
              onSaveConfig={handleSaveConfig}
              onRefreshLive={() => syncLiveDollar(true, false)}
            />
          ) : activeModule === 'configuracion' && isAdmin ? (
            <SettingsView
              config={config}
              currentUser={currentUser}
              users={users}
              storageMode={storageMode}
              mediaMode={mediaMode}
              vehicleCount={vehicles.length}
              theme={theme}
              onChangeTheme={setTheme}
              onSaveConfig={handleSaveConfig}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          ) : (
            <>
              {/* KPI Dashboard Row */}
              <section className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiCard
                  icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                  iconBg="bg-emerald-50"
                  label="En Stock Disponibles"
                  value={String(stats.disponibles)}
                  sub={`${stats.reservados} reservado(s)`}
                  active={selectedKpiSection === 'disponibles'}
                  onClick={() =>
                    setSelectedKpiSection((prev) => (prev === 'disponibles' ? null : 'disponibles'))
                  }
                />
                <KpiCard
                  icon={<Wrench className="h-5 w-5 text-amber-600" />}
                  iconBg="bg-amber-50"
                  label="En Preparación"
                  value={String(stats.preparacion)}
                  sub="Taller / Estética / Papeles"
                  active={selectedKpiSection === 'preparacion'}
                  onClick={() =>
                    setSelectedKpiSection((prev) => (prev === 'preparacion' ? null : 'preparacion'))
                  }
                />
                <KpiCard
                  icon={<ShieldCheck className="h-5 w-5 text-slate-600" />}
                  iconBg="bg-slate-100"
                  label="Vendidos"
                  value={String(stats.vendidos)}
                  sub={`Total histórico: ${vehicles.length}`}
                  active={selectedKpiSection === 'vendidos'}
                  onClick={() =>
                    setSelectedKpiSection((prev) => (prev === 'vendidos' ? null : 'vendidos'))
                  }
                />
                <KpiCard
                  icon={<Wallet className="h-5 w-5 text-blue-600" />}
                  iconBg="bg-blue-50"
                  label={isAdmin ? 'Capital en Stock' : 'Unidades Activas'}
                  value={
                    !isAdmin
                      ? String(stats.disponibles + stats.preparacion + stats.reservados)
                      : displayCurrency === 'ARS'
                        ? formatMoney(stats.unifiedARS, 'ARS')
                        : displayCurrency === 'USD'
                          ? formatMoney(stats.unifiedUSD, 'USD')
                          : stats.stockUSD > 0
                            ? formatMoney(stats.stockUSD, 'USD')
                            : formatMoney(stats.stockARS, 'ARS')
                  }
                  sub={
                    !isAdmin
                      ? 'Disponibles / Preparación / Reservados'
                      : displayCurrency === 'ARS'
                        ? `≈ ${formatMoney(stats.unifiedUSD, 'USD')} unificado`
                        : displayCurrency === 'USD'
                          ? `≈ ${formatMoney(stats.unifiedARS, 'ARS')} unificado`
                          : stats.stockUSD > 0 && stats.stockARS > 0
                            ? `+ ${formatMoney(stats.stockARS, 'ARS')}`
                            : 'Unidades activas en cartera'
                  }
                  active={selectedKpiSection === 'activos'}
                  onClick={() =>
                    setSelectedKpiSection((prev) => (prev === 'activos' ? null : 'activos'))
                  }
                />
              </section>

              {/* Compact Quick List for Selected KPI Card */}
              {selectedKpiSection && (
                <KpiSectionList
                  key={selectedKpiSection}
                  sectionId={selectedKpiSection}
                  title={
                    selectedKpiSection === 'disponibles'
                      ? 'En Stock Disponibles'
                      : selectedKpiSection === 'preparacion'
                        ? 'En Preparación'
                        : selectedKpiSection === 'vendidos'
                          ? 'Vendidos'
                          : isAdmin
                            ? 'Capital en Stock · Unidades Activas'
                            : 'Unidades Activas'
                  }
                  subtitle="Tocá cualquier unidad para desplegar la ficha completa"
                  accentIcon={
                    selectedKpiSection === 'disponibles' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : selectedKpiSection === 'preparacion' ? (
                      <Wrench className="h-4 w-4 text-amber-600" />
                    ) : selectedKpiSection === 'vendidos' ? (
                      <ShieldCheck className="h-4 w-4 text-slate-600" />
                    ) : (
                      <Wallet className="h-4 w-4 text-blue-600" />
                    )
                  }
                  accentBg={
                    selectedKpiSection === 'disponibles'
                      ? 'bg-emerald-50'
                      : selectedKpiSection === 'preparacion'
                        ? 'bg-amber-50'
                        : selectedKpiSection === 'vendidos'
                          ? 'bg-slate-100'
                          : 'bg-blue-50'
                  }
                  vehicles={
                    selectedKpiSection === 'disponibles'
                      ? vehicles.filter((v) => v.estado === 'disponible')
                      : selectedKpiSection === 'preparacion'
                        ? vehicles.filter((v) => v.estado === 'preparacion')
                        : selectedKpiSection === 'vendidos'
                          ? vehicles.filter((v) => v.estado === 'vendido')
                          : vehicles.filter((v) => v.estado !== 'vendido')
                  }
                  isAdmin={isAdmin}
                  clientMode={clientMode}
                  displayCurrency={displayCurrency}
                  tipoCambioUSD={config.tipoCambioUSD}
                  onClose={() => setSelectedKpiSection(null)}
                  onEdit={openEditModal}
                  onDelete={handleDeleteVehicle}
                  onStatusChange={handleStatusChange}
                  onUploadPhotos={handleUploadPhotos}
                  onSetCoverPhoto={(v, photoId) => handleSetCoverPhoto(v.id, photoId)}
                  onDeletePhoto={(v, photoId) => handleDeletePhoto(v.id, photoId)}
                />
              )}

              {/* Filter Panel */}
              <FilterBar
                filters={filters}
                vehicles={vehicles}
                filteredCount={filteredVehicles.length}
                onChange={setFilters}
                onReset={() => setFilters(INITIAL_FILTERS)}
              />

              {/* Vehicle List */}
              <section className="space-y-3">
                {loading ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
                    <RefreshCw className="h-7 w-7 animate-spin text-blue-600 mb-3" />
                    <p className="text-sm font-medium">Cargando inventario de la agencia...</p>
                  </div>
                ) : error ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
                    <p className="text-sm font-bold text-rose-800">{error}</p>
                    <button
                      type="button"
                      onClick={loadData}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reintentar conexión
                    </button>
                  </div>
                ) : filteredVehicles.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 px-4 text-center">
                    <FolderOpen className="h-10 w-10 text-slate-300 mb-3" />
                    <h3 className="text-base font-bold text-slate-800">
                      {vehicles.length === 0
                        ? 'Todavía no hay vehículos cargados'
                        : 'Ningún vehículo coincide con los filtros aplicados'}
                    </h3>
                    <p className="mt-1 max-w-md text-xs text-slate-500">
                      {vehicles.length === 0
                        ? 'Hacé clic en "Cargar Auto" para registrar la primera unidad con su patente, ficha completa y fotos.'
                        : 'Probá ampliando el rango de año o valor, o limpiando los filtros actuales.'}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      {vehicles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setFilters(INITIAL_FILTERS)}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Limpiar filtros
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          Cargar Auto
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  filteredVehicles.map((vehicle) => (
                    <VehicleCard
                      key={vehicle.id}
                      vehicle={vehicle}
                      isExpanded={Boolean(expandedIds[vehicle.id])}
                      isAdmin={isAdmin}
                      clientMode={clientMode}
                      displayCurrency={displayCurrency}
                      tipoCambioUSD={config.tipoCambioUSD}
                      onToggleExpand={() => toggleExpand(vehicle.id)}
                      onEdit={openEditModal}
                      onDelete={handleDeleteVehicle}
                      onStatusChange={handleStatusChange}
                      onUploadPhotos={handleUploadPhotos}
                      onSetCoverPhoto={(v, photoId) => handleSetCoverPhoto(v.id, photoId)}
                      onDeletePhoto={(v, photoId) => handleDeletePhoto(v.id, photoId)}
                    />
                  ))
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Create / Edit Vehicle Modal (Admin only) */}
      {modalOpen && isAdmin && (
        <VehicleFormModal
          initialVehicle={editingVehicle}
          tipoCambioUSD={config.tipoCambioUSD}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveVehicle}
          onDeleteExistingPhoto={handleDeletePhoto}
          onSetCoverExistingPhoto={handleSetCoverPhoto}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-xl border border-slate-700">
          {toast}
        </div>
      )}
    </div>
  );
}

function KpiCard({
  icon,
  iconBg,
  label,
  value,
  sub,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  sub: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={active}
      className={`group w-full text-left rounded-2xl border bg-white p-4 shadow-2xs flex items-start gap-3 transition cursor-pointer ${
        active
          ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
          : 'border-slate-200 hover:border-blue-300 dark:hover:border-blue-500/50 hover:shadow-xs'
      }`}
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
            {label}
          </p>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform ${
              active
                ? 'rotate-180 text-blue-600'
                : 'text-slate-400 group-hover:text-blue-500'
            }`}
          />
        </div>
        <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums truncate">
          {value}
        </p>
        <p className="text-[11px] text-slate-500 truncate">{sub}</p>
      </div>
    </button>
  );
}
