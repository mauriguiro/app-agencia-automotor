import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  RefreshCw,
  Save,
  Wifi,
  WifiOff,
  Sliders,
} from 'lucide-react';
import type {
  AppConfig,
  Currency,
  DollarMode,
  DollarPriceSide,
  DollarQuote,
  DollarSource,
  Vehicle,
} from '../types/vehicle';
import { convertMoney, formatMoney } from '../utils/format';
import { PlateBadge } from './PlateBadge';

interface CurrencyConverterViewProps {
  config: AppConfig;
  quotes: DollarQuote[];
  dollarOnline: boolean;
  syncingDollar: boolean;
  vehicles: Vehicle[];
  isAdmin: boolean;
  onSaveConfig: (payload: Partial<AppConfig>) => Promise<void>;
  onRefreshLive: () => Promise<void>;
}

const SOURCE_LABELS: Record<DollarSource, string> = {
  blue: 'Dólar Blue',
  oficial: 'Dólar Oficial',
  bolsa: 'Dólar MEP',
  contadoconliqui: 'Dólar CCL',
};

const SIDE_LABELS: Record<DollarPriceSide, string> = {
  venta: 'Venta',
  compra: 'Compra',
  promedio: 'Promedio',
};

export function CurrencyConverterView({
  config,
  quotes,
  dollarOnline,
  syncingDollar,
  vehicles,
  isAdmin,
  onSaveConfig,
  onRefreshLive,
}: CurrencyConverterViewProps) {
  const [manualRateInput, setManualRateInput] = useState(String(config.tipoCambioUSD));
  const [savingRate, setSavingRate] = useState(false);

  const [fromCurrency, setFromCurrency] = useState<Currency>('USD');
  const [amountInput, setAmountInput] = useState('10000');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setManualRateInput(String(config.tipoCambioUSD));
  }, [config.tipoCambioUSD]);

  const activeRate = config.tipoCambioUSD;
  const toCurrency: Currency = fromCurrency === 'USD' ? 'ARS' : 'USD';
  const numericAmount = Number(amountInput);
  const converted =
    amountInput.trim() !== '' && Number.isFinite(numericAmount)
      ? convertMoney(numericAmount, fromCurrency, toCurrency, activeRate)
      : null;

  const handleModeSwitch = async (mode: DollarMode) => {
    setSavingRate(true);
    try {
      await onSaveConfig({ modoDolar: mode });
      if (mode === 'auto') {
        await onRefreshLive();
      }
    } finally {
      setSavingRate(false);
    }
  };

  const handleSelectQuote = async (source: DollarSource, side?: DollarPriceSide) => {
    setSavingRate(true);
    try {
      await onSaveConfig({
        modoDolar: 'auto',
        fuenteDolar: source,
        tipoPrecioDolar: side ?? config.tipoPrecioDolar,
      });
    } finally {
      setSavingRate(false);
    }
  };

  const handleSaveManualRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualRateInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setSavingRate(true);
    try {
      await onSaveConfig({ modoDolar: 'manual', tipoCambioUSD: parsed });
    } finally {
      setSavingRate(false);
    }
  };

  const handleSwap = () => {
    if (converted !== null) {
      setAmountInput(String(Math.round(converted)));
    }
    setFromCurrency(toCurrency);
  };

  const handleCopy = async () => {
    if (converted === null) return;
    try {
      await navigator.clipboard.writeText(formatMoney(converted, toCurrency));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const presets =
    fromCurrency === 'USD'
      ? [1000, 5000, 10000, 15000, 20000, 30000]
      : [1000000, 5000000, 10000000, 15000000, 20000000, 30000000];

  const activeVehicles = vehicles.filter((v) => v.estado !== 'vendido');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Conversor Pesos ↔ Dólares</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Cotización automática del día en tiempo real (DolarApi) con actualización al abrir la app y cada tarjeta.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={syncingDollar}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition disabled:opacity-60 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncingDollar ? 'animate-spin' : ''}`} />
          {syncingDollar ? 'Consultando cotización...' : 'Actualizar dólar ahora'}
        </button>
      </div>

      {/* Live Quotes Ticker Row */}
      {quotes.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quotes.map((q) => {
            const isSelected = config.modoDolar === 'auto' && config.fuenteDolar === q.casa;
            return (
              <button
                key={q.casa}
                type="button"
                disabled={!isAdmin}
                onClick={() => isAdmin && handleSelectQuote(q.casa)}
                className={`text-left rounded-2xl border p-3.5 transition ${isAdmin ? 'cursor-pointer' : 'cursor-default'} ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-slate-800">{q.nombre}</span>
                  {isSelected && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                      En uso
                    </span>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Compra</p>
                    <p className="font-bold text-slate-700 tabular-nums">
                      {formatMoney(q.compra, 'ARS')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Venta</p>
                    <p className="font-extrabold text-slate-900 tabular-nums">
                      {formatMoney(q.venta, 'ARS')}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Top Grid: Exchange rate mode card + Interactive Converter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cotización Config Card */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {config.modoDolar === 'auto' && dollarOnline ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    <Wifi className="h-3 w-3" />
                    Automático en vivo
                  </span>
                ) : config.modoDolar === 'auto' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                    <WifiOff className="h-3 w-3" />
                    Sin conexión (último valor)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                    <Sliders className="h-3 w-3" />
                    Valor manual fijo
                  </span>
                )}
              </div>
            </div>

            {/* Mode Switch (Admin only) */}
            {isAdmin && (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  disabled={savingRate}
                  onClick={() => handleModeSwitch('auto')}
                  className={`rounded-lg py-2 transition cursor-pointer ${
                    config.modoDolar === 'auto'
                      ? 'bg-white text-emerald-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Automático (Día)
                </button>
                <button
                  type="button"
                  disabled={savingRate}
                  onClick={() => handleModeSwitch('manual')}
                  className={`rounded-lg py-2 transition cursor-pointer ${
                    config.modoDolar === 'manual'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Manual
                </button>
              </div>
            )}

            {config.modoDolar === 'auto' ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-center">
                  <p className="text-[11px] font-bold uppercase text-emerald-700">
                    {SOURCE_LABELS[config.fuenteDolar]} ({SIDE_LABELS[config.tipoPrecioDolar]})
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-950 tabular-nums">
                    1 USD = {formatMoney(config.tipoCambioUSD, 'ARS')}
                  </p>
                </div>

                {isAdmin && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                        Tipo de dólar
                      </label>
                      <select
                        value={config.fuenteDolar}
                        onChange={(e) => handleSelectQuote(e.target.value as DollarSource)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="blue">Dólar Blue (Recomendado agencias)</option>
                        <option value="oficial">Dólar Oficial</option>
                        <option value="bolsa">Dólar MEP (Bolsa)</option>
                        <option value="contadoconliqui">Dólar CCL</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                        Referencia de precio
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['venta', 'compra', 'promedio'] as DollarPriceSide[]).map((side) => (
                          <button
                            key={side}
                            type="button"
                            onClick={() => handleSelectQuote(config.fuenteDolar, side)}
                            className={`rounded-xl border py-1.5 text-xs font-bold cursor-pointer ${
                              config.tipoPrecioDolar === side
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {SIDE_LABELS[side]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveManualRate} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Valor manual de 1 Dólar (U$S 1) en Pesos
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                      $
                    </span>
                    <input
                      type="number"
                      min={1}
                      step="any"
                      value={manualRateInput}
                      onChange={(e) => setManualRateInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-8 pr-4 py-2.5 text-lg font-extrabold text-slate-900 tabular-nums focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingRate || Number(manualRateInput) <= 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  Guardar valor manual
                </button>
              </form>
            )}
          </div>

          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            {config.dolarActualizadoAt
              ? `Última cotización: ${new Date(config.dolarActualizadoAt).toLocaleString('es-AR')}`
              : 'Se actualiza automáticamente al abrir la app.'}
          </p>
        </div>

        {/* Interactive Calculator */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Calculadora Rápida</h3>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setFromCurrency('USD')}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  fromCurrency === 'USD'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Dólares → Pesos
              </button>
              <button
                type="button"
                onClick={() => setFromCurrency('ARS')}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  fromCurrency === 'ARS'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Pesos → Dólares
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Monto en {fromCurrency === 'USD' ? 'Dólares (U$S)' : 'Pesos ($ ARS)'}
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-slate-400">
                  {fromCurrency === 'USD' ? 'U$S' : '$'}
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0"
                  className={`w-full rounded-xl border border-slate-300 bg-white py-3.5 pr-4 text-xl font-extrabold text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                    fromCurrency === 'USD' ? 'pl-13' : 'pl-9'
                  }`}
                />
              </div>
            </div>

            <div className="sm:col-span-1 flex justify-center sm:pt-5">
              <button
                type="button"
                onClick={handleSwap}
                title="Invertir monedas"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition shadow-2xs cursor-pointer"
              >
                <ArrowLeftRight className="h-5 w-5" />
              </button>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Equivalente en {toCurrency === 'USD' ? 'Dólares (U$S)' : 'Pesos ($ ARS)'}
              </label>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3.5">
                <span className="text-xl font-extrabold text-blue-900 tabular-nums truncate">
                  {converted !== null ? formatMoney(converted, toCurrency) : '—'}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={converted === null}
                  title="Copiar resultado"
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100 transition disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Montos rápidos:</span>
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmountInput(String(val))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
              >
                {formatMoney(val, fromCurrency)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Stock Conversion Reference Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 bg-slate-50/80">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Equivalencias de tu Stock Activo ({activeVehicles.length} unidades)
            </h3>
            <p className="text-xs text-slate-500">
              Calculado con 1 USD = {formatMoney(activeRate, 'ARS')} (
              {config.modoDolar === 'auto'
                ? `${SOURCE_LABELS[config.fuenteDolar]} ${SIDE_LABELS[config.tipoPrecioDolar]}`
                : 'Manual'}
              )
            </p>
          </div>
        </div>

        {activeVehicles.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No hay vehículos activos en stock para comparar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Patente</th>
                  <th className="px-4 py-3">Vehículo</th>
                  <th className="px-4 py-3 text-right">Precio Original</th>
                  <th className="px-4 py-3 text-right">Valor en Pesos (ARS)</th>
                  <th className="px-4 py-3 text-right">Valor en Dólares (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeVehicles.map((v) => {
                  const ars = convertMoney(v.precioVenta, v.moneda, 'ARS', activeRate);
                  const usd = convertMoney(v.precioVenta, v.moneda, 'USD', activeRate);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <PlateBadge patente={v.patente} size="sm" />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {v.marca} {v.modelo}, {v.anio}
                        </p>
                        {v.version && <p className="text-xs text-slate-500">{v.version}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-600 tabular-nums">
                        {formatMoney(v.precioVenta, v.moneda)}
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                          {v.moneda}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900 tabular-nums">
                        {formatMoney(ars, 'ARS')}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-blue-700 tabular-nums">
                        {formatMoney(usd, 'USD')}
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
