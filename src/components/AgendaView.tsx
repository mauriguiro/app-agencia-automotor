import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Phone,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  AppointmentType,
  Client,
  Vehicle,
} from '../types/vehicle';
import { formatDate } from '../utils/format';
import { PlateBadge } from './PlateBadge';

interface AgendaViewProps {
  appointments: Appointment[];
  vehicles: Vehicle[];
  clients: Client[];
  isAdmin: boolean;
  prefillClient?: Client | null;
  onClearPrefill?: () => void;
  onCreate: (payload: Partial<Appointment>) => Promise<void>;
  onUpdate: (id: string, payload: Partial<Appointment>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const TYPE_CONFIG: Record<AppointmentType, { label: string; color: string }> = {
  visita_cliente: { label: 'Visita cliente', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  test_drive: { label: 'Test Drive', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  entrega: { label: 'Entrega de unidad', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  taller: { label: 'Taller / Estética', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  vtv_verificacion: { label: 'VTV / Verif. Policial', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  gestoria: { label: 'Gestoría / Registro', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  llamada: { label: 'Llamada / Seguimiento', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  otro: { label: 'Otro', color: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function AgendaView({
  appointments,
  vehicles,
  clients,
  isAdmin,
  prefillClient,
  onClearPrefill,
  onCreate,
  onUpdate,
  onDelete,
}: AgendaViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppointmentStatus>('pendiente');
  const [typeFilter, setTypeFilter] = useState<'ALL' | AppointmentType>('ALL');
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<AppointmentType>('visita_cliente');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [hora, setHora] = useState('11:00');
  const [patente, setPatente] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    if (prefillClient) {
      setClienteNombre(prefillClient.nombre);
      setClienteTelefono(prefillClient.telefono);
      setPatente(prefillClient.vehiculoInteresPatente || '');
      setTitulo(`Visita de ${prefillClient.nombre}`);
      setShowForm(true);
      onClearPrefill?.();
    }
  }, [prefillClient]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !fecha) return;
    setSaving(true);
    try {
      await onCreate({
        titulo,
        tipo,
        fecha,
        hora,
        patente,
        clienteNombre,
        clienteTelefono,
        estado: 'pendiente',
        notas,
      });
      setTitulo('');
      setPatente('');
      setClienteNombre('');
      setClienteTelefono('');
      setNotas('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return appointments
      .filter((a) => {
        if (statusFilter !== 'ALL' && a.estado !== statusFilter) return false;
        if (typeFilter !== 'ALL' && a.tipo !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  }, [appointments, statusFilter, typeFilter]);

  const pendingToday = appointments.filter(
    (a) => a.estado === 'pendiente' && a.fecha === today
  ).length;
  const pendingUpcoming = appointments.filter(
    (a) => a.estado === 'pendiente' && a.fecha > today
  ).length;
  const pendingOverdue = appointments.filter(
    (a) => a.estado === 'pendiente' && a.fecha < today
  ).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Agenda y Turnos</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Organizá visitas, test drives, entregas, turnos de taller, VTV y trámites de gestoría.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Agendar Turno
        </button>
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-400">Para Hoy</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-700">{pendingToday}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-400">Próximos</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{pendingUpcoming}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-400">Atrasados</p>
          <p className={`mt-1 text-2xl font-extrabold ${pendingOverdue > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
            {pendingOverdue}
          </p>
        </div>
      </div>

      {/* New Appointment Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Nuevo turno / recordatorio</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Título / Motivo *</label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Visita cliente para ver Clio, Turno verificación policial..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as AppointmentType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(TYPE_CONFIG).map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fecha *</label>
                <input
                  type="date"
                  required
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hora</label>
                <input
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vehículo (Patente)
              </label>
              <select
                value={patente}
                onChange={(e) => setPatente(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">— Sin vehículo específico —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.patente}>
                    {v.patente} · {v.marca} {v.modelo} ({v.anio})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Persona / Cliente / Taller
              </label>
              <input
                type="text"
                list="agenda-clients-list"
                value={clienteNombre}
                onChange={(e) => {
                  setClienteNombre(e.target.value);
                  const found = clients.find((c) => c.nombre === e.target.value);
                  if (found && found.telefono) setClienteTelefono(found.telefono);
                }}
                placeholder="Nombre"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <datalist id="agenda-clients-list">
                {clients.map((c) => (
                  <option key={c.id} value={c.nombre} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={clienteTelefono}
                onChange={(e) => setClienteTelefono(e.target.value)}
                placeholder="Teléfono de contacto"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Notas</label>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Detalles..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Agendando...' : 'Guardar Turno'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['pendiente', 'Pendientes'],
              ['completado', 'Completados'],
              ['ALL', 'Todos'],
            ] as const
          ).map(([st, label]) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | AppointmentType)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="ALL">Todos los tipos</option>
          {Object.entries(TYPE_CONFIG).map(([k, cfg]) => (
            <option key={k} value={k}>
              {cfg.label}
            </option>
          ))}
        </select>
      </div>

      {/* Appointments List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <CalendarClock className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">Sin turnos en esta vista</p>
          <p className="text-xs text-slate-500 mt-1">
            Hacé clic en "Agendar Turno" para programar visitas, talleres o entregas.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const cfg = TYPE_CONFIG[item.tipo] || TYPE_CONFIG.otro;
            const isOverdue = item.estado === 'pendiente' && item.fecha < today;
            const isToday = item.fecha === today;
            const done = item.estado === 'completado';

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  done
                    ? 'border-slate-200 opacity-70'
                    : isOverdue
                      ? 'border-rose-200 bg-rose-50/20'
                      : isToday
                        ? 'border-blue-200 bg-blue-50/15'
                        : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(item.id, { estado: done ? 'pendiente' : 'completado' })
                    }
                    className="mt-0.5 text-slate-400 hover:text-emerald-600 transition cursor-pointer shrink-0"
                    title={done ? 'Marcar como pendiente' : 'Marcar como completado'}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${cfg.color}`}>
                        {cfg.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          isOverdue
                            ? 'text-rose-600'
                            : isToday
                              ? 'text-blue-700'
                              : 'text-slate-600'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {isToday ? 'HOY' : formatDate(item.fecha)} · {item.hora} hs
                      </span>
                    </div>

                    <h3
                      className={`text-sm font-bold ${
                        done ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {item.titulo}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      {item.clienteNombre && (
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {item.clienteNombre}
                        </span>
                      )}
                      {item.clienteTelefono && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {item.clienteTelefono}
                        </span>
                      )}
                      {item.notas && <span>· {item.notas}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-8 sm:pl-0">
                  {item.patente && <PlateBadge patente={item.patente} size="sm" />}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Eliminar turno"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
