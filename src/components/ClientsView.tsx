import { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  CalendarPlus,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Client, ClientStatus, ClientType, Currency, Vehicle } from '../types/vehicle';
import { convertMoney, formatMoney } from '../utils/format';
import { PlateBadge } from './PlateBadge';

interface ClientsViewProps {
  clients: Client[];
  vehicles: Vehicle[];
  tipoCambioUSD: number;
  isAdmin: boolean;
  onCreate: (payload: Partial<Client>) => Promise<void>;
  onUpdate: (id: string, payload: Partial<Client>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onQuickReserve: (client: Client) => void;
  onQuickSchedule: (client: Client) => void;
}

const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  interesado: 'Interesado',
  comprador: 'Comprador',
  vendedor: 'Vendedor / Proveedor',
  ambos: 'Comprador y Vendedor',
};

const CLIENT_STATUS_CONFIG: Record<ClientStatus, { label: string; style: string }> = {
  nuevo: { label: 'Nuevo', style: 'bg-sky-50 text-sky-700 border-sky-200' },
  contactado: { label: 'Contactado', style: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  negociacion: { label: 'En negociación', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  cerrado: { label: 'Operación cerrada', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  descartado: { label: 'Descartado', style: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const EMPTY_FORM = {
  nombre: '',
  dniCuit: '',
  telefono: '',
  email: '',
  localidad: '',
  tipo: 'interesado' as ClientType,
  estado: 'nuevo' as ClientStatus,
  vehiculoInteresPatente: '',
  presupuestoMax: '',
  moneda: 'ARS' as Currency,
  buscaDescripcion: '',
  notas: '',
};

export function ClientsView({
  clients,
  vehicles,
  tipoCambioUSD,
  isAdmin,
  onCreate,
  onUpdate,
  onDelete,
  onQuickReserve,
  onQuickSchedule,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ClientStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ClientType>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (statusFilter !== 'ALL' && c.estado !== statusFilter) return false;
      if (typeFilter !== 'ALL' && c.tipo !== typeFilter) return false;
      if (q) {
        const hay = [
          c.nombre,
          c.dniCuit,
          c.telefono,
          c.email,
          c.localidad,
          c.vehiculoInteresPatente,
          c.buscaDescripcion,
          c.notas,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clients, search, statusFilter, typeFilter]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (c: Client) => {
    setEditingId(c.id);
    setForm({
      nombre: c.nombre,
      dniCuit: c.dniCuit,
      telefono: c.telefono,
      email: c.email,
      localidad: c.localidad,
      tipo: c.tipo,
      estado: c.estado,
      vehiculoInteresPatente: c.vehiculoInteresPatente,
      presupuestoMax: c.presupuestoMax != null ? String(c.presupuestoMax) : '',
      moneda: c.moneda,
      buscaDescripcion: c.buscaDescripcion,
      notas: c.notas,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    setSaving(true);
    try {
      const payload: Partial<Client> = {
        ...form,
        presupuestoMax: form.presupuestoMax === '' ? null : Number(form.presupuestoMax),
      };
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Clientes e Interesados</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Seguimiento de consultas, presupuestos y vehículos de interés por patente.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente / Consulta
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, teléfono, patente, qué busca..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ClientType)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">Todos los tipos</option>
            {Object.entries(CLIENT_TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ClientStatus)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">Todos los estados</option>
            {Object.entries(CLIENT_STATUS_CONFIG).map(([k, cfg]) => (
              <option key={k} value={k}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Create / Edit Form Panel */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? 'Editar cliente' : 'Registrar nuevo cliente / interesado'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre y Apellido *</label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Juan Pérez"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono / WhatsApp</label>
              <input
                type="text"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="Ej. 11 5555-1234"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">DNI / CUIT</label>
              <input
                type="text"
                value={form.dniCuit}
                onChange={(e) => setForm({ ...form, dniCuit: e.target.value })}
                placeholder="Ej. 33.445.678"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="cliente@email.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Localidad</label>
              <input
                type="text"
                value={form.localidad}
                onChange={(e) => setForm({ ...form, localidad: e.target.value })}
                placeholder="Ej. San Isidro"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo</label>
                <select
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value as ClientType })}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                >
                  {Object.entries(CLIENT_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Estado</label>
                <select
                  value={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.value as ClientStatus })}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                >
                  {Object.entries(CLIENT_STATUS_CONFIG).map(([k, cfg]) => (
                    <option key={k} value={k}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vehículo de interés (Stock)
              </label>
              <select
                value={form.vehiculoInteresPatente}
                onChange={(e) => setForm({ ...form, vehiculoInteresPatente: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">— Ninguno / Búsqueda abierta —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.patente}>
                    {v.patente} · {v.marca} {v.modelo} ({v.anio})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Presupuesto máx.</label>
              <div className="flex gap-1.5">
                <select
                  value={form.moneda}
                  onChange={(e) => setForm({ ...form, moneda: e.target.value as Currency })}
                  className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold bg-white"
                >
                  <option value="ARS">ARS $</option>
                  <option value="USD">USD U$S</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={form.presupuestoMax}
                  onChange={(e) => setForm({ ...form, presupuestoMax: e.target.value })}
                  placeholder="Monto"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">¿Qué vehículo busca?</label>
              <input
                type="text"
                value={form.buscaDescripcion}
                onChange={(e) => setForm({ ...form, buscaDescripcion: e.target.value })}
                placeholder="Ej. SUV 2018-2022 automática..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Notas de seguimiento</label>
            <textarea
              rows={2}
              value={form.notas}
              onChange={(e) => setForm({ ...form, notas: e.target.value })}
              placeholder="Permuta posible, horario de contacto, observaciones..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      )}

      {/* Client List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No hay clientes para mostrar</p>
          <p className="text-xs text-slate-500 mt-1">
            Registrá interesados, compradores y vendedores para llevar el seguimiento comercial.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((client) => {
            const st = CLIENT_STATUS_CONFIG[client.estado] || CLIENT_STATUS_CONFIG.nuevo;
            const linkedVehicle = client.vehiculoInteresPatente
              ? vehicles.find((v) => v.patente === client.vehiculoInteresPatente)
              : null;
            const otherCurrency: Currency = client.moneda === 'USD' ? 'ARS' : 'USD';
            const eqBudget = convertMoney(
              client.presupuestoMax,
              client.moneda,
              otherCurrency,
              tipoCambioUSD
            );

            return (
              <div
                key={client.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <User className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {client.nombre}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {CLIENT_TYPE_LABELS[client.tipo]}
                          {client.dniCuit ? ` · DNI/CUIT: ${client.dniCuit}` : ''}
                        </p>
                      </div>
                    </div>

                    <select
                      value={client.estado}
                      onChange={(e) => onUpdate(client.id, { estado: e.target.value as ClientStatus })}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${st.style}`}
                    >
                      {Object.entries(CLIENT_STATUS_CONFIG).map(([k, cfg]) => (
                        <option key={k} value={k}>
                          {cfg.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Contact chips */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    {client.telefono && (
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {client.telefono}
                      </span>
                    )}
                    {client.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {client.email}
                      </span>
                    )}
                    {client.localidad && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {client.localidad}
                      </span>
                    )}
                  </div>

                  {/* Linked Vehicle + Budget */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 p-3">
                    {client.vehiculoInteresPatente ? (
                      <div className="flex items-center gap-2.5">
                        <PlateBadge patente={client.vehiculoInteresPatente} size="sm" />
                        <div className="text-xs">
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            Vehículo de interés
                          </p>
                          <p className="font-bold text-slate-800">
                            {linkedVehicle
                              ? `${linkedVehicle.marca} ${linkedVehicle.modelo} (${linkedVehicle.anio})`
                              : client.vehiculoInteresPatente}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Búsqueda abierta</span>
                    )}

                    {client.presupuestoMax != null && (
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Presupuesto</p>
                        <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {formatMoney(client.presupuestoMax, client.moneda)}
                        </p>
                        {eqBudget !== null && (
                          <p className="text-[10px] text-slate-400 tabular-nums">
                            ≈ {formatMoney(eqBudget, otherCurrency)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {(client.buscaDescripcion || client.notas) && (
                    <div className="space-y-1 text-xs text-slate-600">
                      {client.buscaDescripcion && (
                        <p>
                          <strong className="text-slate-700">Busca:</strong> {client.buscaDescripcion}
                        </p>
                      )}
                      {client.notas && <p className="text-slate-500">{client.notas}</p>}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onQuickReserve(client)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      Registrar Seña
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickSchedule(client)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Agendar Turno
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(client)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                      title="Editar cliente"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDelete(client.id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Eliminar cliente"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
