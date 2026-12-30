import { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Client,
  Currency,
  PaymentMethod,
  Reservation,
  ReservationStatus,
  Vehicle,
} from '../types/vehicle';
import { convertMoney, formatDate, formatMoney } from '../utils/format';
import { PlateBadge } from './PlateBadge';

interface ReservationsViewProps {
  reservations: Reservation[];
  vehicles: Vehicle[];
  clients: Client[];
  tipoCambioUSD: number;
  isAdmin: boolean;
  prefillClient?: Client | null;
  onClearPrefill?: () => void;
  onCreate: (
    payload: Partial<Reservation> & {
      marcarVehiculoReservado?: boolean;
      registrarEnCaja?: boolean;
    }
  ) => Promise<void>;
  onUpdate: (
    id: string,
    payload: Partial<Reservation> & { sincronizarVehiculo?: boolean }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onEmitReceipt: (reservation: Reservation) => void;
}

const STATUS_STYLE: Record<ReservationStatus, { label: string; badge: string }> = {
  activa: { label: 'Activa', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  concretada: { label: 'Venta Concretada', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelada: { label: 'Cancelada', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  vencida: { label: 'Vencida', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  cheque: 'Cheque',
  permuta: 'Permuta',
  financiacion: 'Financiación',
  tarjeta: 'Tarjeta',
};

export function ReservationsView({
  reservations,
  vehicles,
  clients,
  tipoCambioUSD,
  isAdmin,
  prefillClient,
  onClearPrefill,
  onCreate,
  onUpdate,
  onDelete,
  onEmitReceipt,
}: ReservationsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReservationStatus>('ALL');
  const [saving, setSaving] = useState(false);

  const [vehiculoId, setVehiculoId] = useState('');
  const [patente, setPatente] = useState('');
  const [vehiculoResumen, setVehiculoResumen] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteDni, setClienteDni] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [moneda, setMoneda] = useState<Currency>('ARS');
  const [montoSena, setMontoSena] = useState('');
  const [precioAcordado, setPrecioAcordado] = useState('');
  const [formaPago, setFormaPago] = useState<PaymentMethod>('efectivo');
  const [fechaReserva, setFechaReserva] = useState(new Date().toISOString().slice(0, 10));
  const [fechaVencimiento, setFechaVencimiento] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [notas, setNotas] = useState('');
  const [marcarVehiculoReservado, setMarcarVehiculoReservado] = useState(true);
  const [registrarEnCaja, setRegistrarEnCaja] = useState(true);

  const selectVehicleById = (id: string) => {
    setVehiculoId(id);
    const v = vehicles.find((item) => item.id === id);
    if (v) {
      setPatente(v.patente);
      setVehiculoResumen(`${v.marca} ${v.modelo} ${v.version} (${v.anio})`.trim());
      setMoneda(v.moneda);
      setPrecioAcordado(v.precioVenta != null ? String(v.precioVenta) : '');
    }
  };

  useEffect(() => {
    if (prefillClient) {
      setClienteNombre(prefillClient.nombre);
      setClienteDni(prefillClient.dniCuit);
      setClienteTelefono(prefillClient.telefono);
      if (prefillClient.vehiculoInteresPatente) {
        const v = vehicles.find((item) => item.patente === prefillClient.vehiculoInteresPatente);
        if (v) selectVehicleById(v.id);
      }
      setShowForm(true);
      onClearPrefill?.();
    }
  }, [prefillClient]);

  const selectClientById = (id: string) => {
    const c = clients.find((item) => item.id === id);
    if (!c) return;
    setClienteNombre(c.nombre);
    setClienteDni(c.dniCuit);
    setClienteTelefono(c.telefono);
  };

  const resetForm = () => {
    setVehiculoId('');
    setPatente('');
    setVehiculoResumen('');
    setClienteNombre('');
    setClienteDni('');
    setClienteTelefono('');
    setMontoSena('');
    setPrecioAcordado('');
    setNotas('');
    setMarcarVehiculoReservado(true);
    setRegistrarEnCaja(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patente.trim() || !clienteNombre.trim()) return;
    setSaving(true);
    try {
      await onCreate({
        vehiculoId,
        patente,
        vehiculoResumen,
        clienteNombre,
        clienteDni,
        clienteTelefono,
        moneda,
        montoSena: Number(montoSena) || 0,
        precioAcordado: precioAcordado === '' ? null : Number(precioAcordado),
        formaPago,
        fechaReserva,
        fechaVencimiento,
        estado: 'activa',
        notas,
        marcarVehiculoReservado,
        registrarEnCaja,
      });
      resetForm();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = reservations.filter((r) => statusFilter === 'ALL' || r.estado === statusFilter);
  const activeReservations = reservations.filter((r) => r.estado === 'activa');
  const totalSenasARS = activeReservations
    .filter((r) => r.moneda === 'ARS')
    .reduce((acc, r) => acc + r.montoSena, 0);
  const totalSenasUSD = activeReservations
    .filter((r) => r.moneda === 'USD')
    .reduce((acc, r) => acc + r.montoSena, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Señas y Reservas</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Controlá reservas de vehículos, vencimientos, saldos pendientes e impacto automático en Stock y Caja.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Registrar Seña / Reserva
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Reservas Activas
          </p>
          <p className="mt-1 text-2xl font-extrabold text-blue-700">{activeReservations.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Señas Activas (ARS)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatMoney(totalSenasARS, 'ARS')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Señas Activas (USD)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {formatMoney(totalSenasUSD, 'USD')}
          </p>
        </div>
      </div>

      {/* Create Reservation Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Nueva Seña / Reserva de Vehículo</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vehículo en Stock *
              </label>
              <select
                value={vehiculoId}
                onChange={(e) => selectVehicleById(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">— Seleccionar vehículo —</option>
                {vehicles
                  .filter((v) => v.estado !== 'vendido')
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.patente} · {v.marca} {v.modelo} ({v.anio}) — {formatMoney(v.precioVenta, v.moneda)}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Patente *</label>
              <input
                type="text"
                required
                value={patente}
                onChange={(e) => setPatente(e.target.value.toUpperCase())}
                placeholder="Ej. KLM 456"
                className="font-plate w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cargar datos de cliente existente
              </label>
              <select
                defaultValue=""
                onChange={(e) => selectClientById(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">— Elegir o escribir manualmente —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} {c.telefono ? `(${c.telefono})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del Cliente *</label>
              <input
                type="text"
                required
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                placeholder="Nombre y apellido"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">DNI / CUIT</label>
              <input
                type="text"
                value={clienteDni}
                onChange={(e) => setClienteDni(e.target.value)}
                placeholder="Documento"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={clienteTelefono}
                onChange={(e) => setClienteTelefono(e.target.value)}
                placeholder="Teléfono"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Moneda & Monto Seña *</label>
              <div className="flex gap-1.5">
                <select
                  value={moneda}
                  onChange={(e) => setMoneda(e.target.value as Currency)}
                  className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold bg-white"
                >
                  <option value="ARS">ARS $</option>
                  <option value="USD">USD U$S</option>
                </select>
                <input
                  type="number"
                  required
                  min={0}
                  value={montoSena}
                  onChange={(e) => setMontoSena(e.target.value)}
                  placeholder="Monto seña"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Precio Acordado ({moneda})
              </label>
              <input
                type="number"
                min={0}
                value={precioAcordado}
                onChange={(e) => setPrecioAcordado(e.target.value)}
                placeholder="Precio total de venta"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Forma de pago</label>
              <select
                value={formaPago}
                onChange={(e) => setFormaPago(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(PAYMENT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Seña</label>
              <input
                type="date"
                value={fechaReserva}
                onChange={(e) => setFechaReserva(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vencimiento de Reserva
              </label>
              <input
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Observaciones</label>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Condiciones, plazo de saldo..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={marcarVehiculoReservado}
                onChange={(e) => setMarcarVehiculoReservado(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Cambiar estado del vehículo a "Reservado" automáticamente
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={registrarEnCaja}
                onChange={(e) => setRegistrarEnCaja(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Registrar el ingreso de la seña en Caja automáticamente
            </label>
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
              {saving ? 'Registrando...' : 'Confirmar Seña / Reserva'}
            </button>
          </div>
        </form>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {(['ALL', 'activa', 'concretada', 'cancelada', 'vencida'] as const).map((st) => (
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
            {st === 'ALL' ? `Todas (${reservations.length})` : STATUS_STYLE[st].label}
          </button>
        ))}
      </div>

      {/* Reservations List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <BookmarkCheck className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No hay señas o reservas registradas</p>
          <p className="text-xs text-slate-500 mt-1">
            Al registrar una seña podés reservar el auto en stock, asentarlo en Caja y emitir el recibo en un clic.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((res) => {
            const st = STATUS_STYLE[res.estado] || STATUS_STYLE.activa;
            const saldo =
              res.precioAcordado != null ? Math.max(0, res.precioAcordado - res.montoSena) : null;
            const otherCurrency: Currency = res.moneda === 'USD' ? 'ARS' : 'USD';
            const senaEq = convertMoney(res.montoSena, res.moneda, otherCurrency, tipoCambioUSD);

            return (
              <div
                key={res.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <PlateBadge patente={res.patente} size="sm" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-plate text-xs font-bold text-blue-700">
                          {res.numero}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
                          {st.label}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        {res.vehiculoResumen || res.patente}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Cliente: <strong className="text-slate-800">{res.clienteNombre}</strong>
                        {res.clienteTelefono ? ` · ${res.clienteTelefono}` : ''}
                        {res.clienteDni ? ` · DNI: ${res.clienteDni}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Seña recibida</p>
                      <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                        {formatMoney(res.montoSena, res.moneda)}
                      </p>
                      {senaEq !== null && (
                        <p className="text-[10px] text-slate-400 tabular-nums">
                          ≈ {formatMoney(senaEq, otherCurrency)}
                        </p>
                      )}
                    </div>
                    {saldo !== null && (
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Saldo restante</p>
                        <p className="text-base font-extrabold text-slate-900 tabular-nums">
                          {formatMoney(saldo, res.moneda)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Total: {formatMoney(res.precioAcordado, res.moneda)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500">
                    <span>Fecha: <strong className="text-slate-700">{formatDate(res.fechaReserva)}</strong></span>
                    {res.fechaVencimiento && (
                      <span>Vence: <strong className="text-slate-700">{formatDate(res.fechaVencimiento)}</strong></span>
                    )}
                    <span>Pago: <strong className="text-slate-700">{PAYMENT_LABELS[res.formaPago]}</strong></span>
                    {res.notas && <span className="text-slate-600">· {res.notas}</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEmitReceipt(res)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Emitir Recibo
                    </button>

                    {res.estado === 'activa' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate(res.id, { estado: 'concretada', sincronizarVehiculo: true })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Concretar Venta
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate(res.id, { estado: 'cancelada', sincronizarVehiculo: true })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDelete(res.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Eliminar registro"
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
