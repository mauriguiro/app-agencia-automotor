import { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CashflowCategory,
  CashflowEntry,
  CashflowType,
  Currency,
  PaymentMethod,
  Vehicle,
} from '../types/vehicle';
import { convertMoney, formatDate, formatMoney } from '../utils/format';
import { PlateBadge } from './PlateBadge';

interface CashflowViewProps {
  entries: CashflowEntry[];
  vehicles: Vehicle[];
  tipoCambioUSD: number;
  onCreate: (payload: Partial<CashflowEntry>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORY_LABELS: Record<CashflowCategory, string> = {
  venta_auto: 'Venta de vehículo',
  sena: 'Seña / Reserva',
  compra_auto: 'Compra de vehículo',
  mecanica: 'Mecánica / Taller',
  chapa_pintura: 'Chapa y pintura',
  gestoria: 'Gestoría / Papeles',
  estetica: 'Estética / Lavado',
  alquiler_servicios: 'Alquiler / Servicios',
  comision: 'Comisión',
  otro: 'Otro',
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  cheque: 'Cheque',
  tarjeta: 'Tarjeta',
  permuta: 'Permuta',
  financiacion: 'Financiación',
};

export function CashflowView({
  entries,
  vehicles,
  tipoCambioUSD,
  onCreate,
  onDelete,
}: CashflowViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'ALL' | CashflowType>('ALL');
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | Currency>('ALL');
  const [patenteFilter, setPatenteFilter] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [saving, setSaving] = useState(false);

  // Form state
  const [tipo, setTipo] = useState<CashflowType>('egreso');
  const [categoria, setCategoria] = useState<CashflowCategory>('mecanica');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [moneda, setMoneda] = useState<Currency>('ARS');
  const [formaPago, setFormaPago] = useState<PaymentMethod>('efectivo');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [patente, setPatente] = useState('');
  const [comprobante, setComprobante] = useState('');
  const [notas, setNotas] = useState('');

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (typeFilter !== 'ALL' && e.tipo !== typeFilter) return false;
      if (currencyFilter !== 'ALL' && e.moneda !== currencyFilter) return false;
      if (patenteFilter && e.patente !== patenteFilter) return false;
      if (fechaDesde && e.fecha < fechaDesde) return false;
      if (fechaHasta && e.fecha > fechaHasta) return false;
      return true;
    });
  }, [entries, typeFilter, currencyFilter, patenteFilter, fechaDesde, fechaHasta]);

  const summary = useMemo(() => {
    let ingARS = 0;
    let egrARS = 0;
    let ingUSD = 0;
    let egrUSD = 0;

    for (const item of filtered) {
      if (item.moneda === 'ARS') {
        if (item.tipo === 'ingreso') ingARS += item.monto;
        else egrARS += item.monto;
      } else {
        if (item.tipo === 'ingreso') ingUSD += item.monto;
        else egrUSD += item.monto;
      }
    }

    const saldoARS = ingARS - egrARS;
    const saldoUSD = ingUSD - egrUSD;
    const saldoUnificadoUSD =
      saldoUSD + (convertMoney(saldoARS, 'ARS', 'USD', tipoCambioUSD) || 0);
    const saldoUnificadoARS =
      saldoARS + (convertMoney(saldoUSD, 'USD', 'ARS', tipoCambioUSD) || 0);

    return {
      ingARS,
      egrARS,
      ingUSD,
      egrUSD,
      saldoARS,
      saldoUSD,
      saldoUnificadoARS,
      saldoUnificadoUSD,
    };
  }, [filtered, tipoCambioUSD]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concepto.trim() || !monto || Number(monto) <= 0) return;
    setSaving(true);
    try {
      await onCreate({
        tipo,
        categoria,
        concepto,
        monto: Number(monto),
        moneda,
        formaPago,
        fecha,
        patente,
        comprobante,
        notas,
      });
      setConcepto('');
      setMonto('');
      setComprobante('');
      setNotas('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Caja y Gastos</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Ingresos, egresos y gastos operativos de la agencia o asociados a una patente en ARS y USD.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Registrar Movimiento
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-emerald-600 flex items-center gap-1">
            <ArrowUpCircle className="h-3.5 w-3.5" />
            Ingresos
          </p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
            {formatMoney(summary.ingARS, 'ARS')}
          </p>
          <p className="text-xs font-bold text-emerald-700 tabular-nums">
            + {formatMoney(summary.ingUSD, 'USD')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-rose-600 flex items-center gap-1">
            <ArrowDownCircle className="h-3.5 w-3.5" />
            Egresos / Gastos
          </p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
            {formatMoney(summary.egrARS, 'ARS')}
          </p>
          <p className="text-xs font-bold text-rose-600 tabular-nums">
            + {formatMoney(summary.egrUSD, 'USD')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-400">Saldo por Moneda</p>
          <p
            className={`mt-1 text-lg font-extrabold tabular-nums ${
              summary.saldoARS >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatMoney(summary.saldoARS, 'ARS')}
          </p>
          <p
            className={`text-xs font-bold tabular-nums ${
              summary.saldoUSD >= 0 ? 'text-blue-700' : 'text-rose-600'
            }`}
          >
            {formatMoney(summary.saldoUSD, 'USD')}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-blue-700 flex items-center gap-1">
            <Wallet className="h-3.5 w-3.5" />
            Saldo Unificado (Cot. {formatMoney(tipoCambioUSD, 'ARS')})
          </p>
          <p
            className={`mt-1 text-lg font-extrabold tabular-nums ${
              summary.saldoUnificadoARS >= 0 ? 'text-blue-950' : 'text-rose-700'
            }`}
          >
            {formatMoney(summary.saldoUnificadoARS, 'ARS')}
          </p>
          <p className="text-xs font-bold text-blue-700 tabular-nums">
            ≈ {formatMoney(summary.saldoUnificadoUSD, 'USD')}
          </p>
        </div>
      </div>

      {/* Add Movement Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Nuevo movimiento de caja</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTipo('ingreso');
                    setCategoria('venta_auto');
                  }}
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    tipo === 'ingreso'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  + Ingreso
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTipo('egreso');
                    setCategoria('mecanica');
                  }}
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    tipo === 'egreso'
                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  − Egreso
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as CashflowCategory)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Concepto *</label>
              <input
                type="text"
                required
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                placeholder="Ej. Pago alquiler salón, Saldo venta Clio, Cubiertas Ranger..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Moneda & Monto *</label>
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
                  min={1}
                  step="any"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Fecha</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vehículo asociado (opcional)
              </label>
              <select
                value={patente}
                onChange={(e) => setPatente(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">— Gasto / Ingreso general —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.patente}>
                    {v.patente} · {v.marca} {v.modelo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nº Comprobante</label>
              <input
                type="text"
                value={comprobante}
                onChange={(e) => setComprobante(e.target.value)}
                placeholder="Factura / Recibo"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Notas</label>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Observaciones opcionales..."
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
              {saving ? 'Guardando...' : 'Guardar Movimiento'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
          {(['ALL', 'ingreso', 'egreso'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 cursor-pointer ${
                typeFilter === t ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {t === 'ALL' ? 'Todos' : t === 'ingreso' ? 'Ingresos' : 'Egresos'}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
          {(['ALL', 'ARS', 'USD'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrencyFilter(c)}
              className={`rounded-lg px-2.5 py-1.5 cursor-pointer ${
                currencyFilter === c ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {c === 'ALL' ? 'Todas' : c}
            </button>
          ))}
        </div>

        <select
          value={patenteFilter}
          onChange={(e) => setPatenteFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="">Todas las patentes</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.patente}>
              {v.patente} · {v.marca} {v.modelo}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 text-xs">
          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
            title="Desde"
          />
          <span className="text-slate-400">a</span>
          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
            title="Hasta"
          />
        </div>
      </div>

      {/* Movements Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center">
            <Wallet className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No hay movimientos de caja</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Concepto y Categoría</th>
                  <th className="px-4 py-3">Patente</th>
                  <th className="px-4 py-3">Pago / Comp.</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const isIncome = item.tipo === 'ingreso';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                        {formatDate(item.fecha)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 text-xs sm:text-sm">{item.concepto}</p>
                        <p className="text-[11px] text-slate-500">
                          {CATEGORY_LABELS[item.categoria] || item.categoria}
                          {item.notas ? ` · ${item.notas}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {item.patente ? (
                          <PlateBadge patente={item.patente} size="sm" />
                        ) : (
                          <span className="text-xs text-slate-400">General</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p className="font-medium">{PAYMENT_LABELS[item.formaPago]}</p>
                        {item.comprobante && (
                          <p className="text-[11px] text-slate-400">{item.comprobante}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span
                          className={`text-sm font-extrabold tabular-nums ${
                            isIncome ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {isIncome ? '+' : '−'} {formatMoney(item.monto, item.moneda)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Eliminar movimiento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
