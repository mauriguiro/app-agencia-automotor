import { Search, SlidersHorizontal, X, ArrowUpDown, RotateCcw } from 'lucide-react';
import type { FilterState, Vehicle, VehicleStatus } from '../types/vehicle';
import { STATUS_CONFIG } from '../utils/format';

interface FilterBarProps {
  filters: FilterState;
  vehicles: Vehicle[];
  filteredCount: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  vehicles,
  filteredCount,
  onChange,
  onReset,
}: FilterBarProps) {
  // Unique brands sorted alphabetically
  const brands = Array.from(
    new Set(vehicles.map((v) => v.marca.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'es'));

  // Unique models filtered by selected brand (or all if no brand selected)
  const models = Array.from(
    new Set(
      vehicles
        .filter((v) => !filters.marca || v.marca.toLowerCase() === filters.marca.toLowerCase())
        .map((v) => v.modelo.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, 'es'));

  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.marca) ||
    Boolean(filters.modelo) ||
    Boolean(filters.anioDesde) ||
    Boolean(filters.anioHasta) ||
    Boolean(filters.valorDesde) ||
    Boolean(filters.valorHasta) ||
    filters.moneda !== 'ALL' ||
    filters.estado !== 'ALL';

  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    const next = { ...filters, [key]: value };
    if (key === 'marca') {
      // Clear model if it doesn't belong to the new brand
      const validModels = vehicles
        .filter((v) => !value || v.marca.toLowerCase() === String(value).toLowerCase())
        .map((v) => v.modelo.toLowerCase());
      if (next.modelo && !validModels.includes(next.modelo.toLowerCase())) {
        next.modelo = '';
      }
    }
    onChange(next);
  };

  const statusTabs: Array<{ value: 'ALL' | VehicleStatus; label: string; count: number }> = [
    { value: 'ALL', label: 'Todos', count: vehicles.length },
    {
      value: 'disponible',
      label: STATUS_CONFIG.disponible.label,
      count: vehicles.filter((v) => v.estado === 'disponible').length,
    },
    {
      value: 'preparacion',
      label: STATUS_CONFIG.preparacion.label,
      count: vehicles.filter((v) => v.estado === 'preparacion').length,
    },
    {
      value: 'reservado',
      label: STATUS_CONFIG.reservado.label,
      count: vehicles.filter((v) => v.estado === 'reservado').length,
    },
    {
      value: 'vendido',
      label: STATUS_CONFIG.vendido.label,
      count: vehicles.filter((v) => v.estado === 'vendido').length,
    },
  ];

  return (
    <section className="no-print rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
      {/* Row 1: Search + Status pills */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Buscar por patente (ej. KLM 456), marca, modelo, versión (XLS, TDI), color..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => update('search', '')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              aria-label="Borrar búsqueda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {statusTabs.map((tab) => {
            const active = filters.estado === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => update('estado', tab.value)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Structured filters (Marca, Modelo, Año entre XX y XX, Valor entre XX y XX) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-3 border-t border-slate-100">
        {/* Marca */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Marca
          </label>
          <select
            value={filters.marca}
            onChange={(e) => update('marca', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">Todas las marcas</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </div>

        {/* Modelo (nombre) */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Modelo
          </label>
          <select
            value={filters.modelo}
            onChange={(e) => update('modelo', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">Todos los modelos</option>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Año / Modelo-Año entre XX y XX */}
        <div className="lg:col-span-3">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Año (entre XX y XX)
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              min={1950}
              max={2035}
              value={filters.anioDesde}
              onChange={(e) => update('anioDesde', e.target.value)}
              placeholder="Desde (ej. 2010)"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <input
              type="number"
              min={1950}
              max={2035}
              value={filters.anioHasta}
              onChange={(e) => update('anioHasta', e.target.value)}
              placeholder="Hasta (ej. 2024)"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Valor / Precio entre XX y XX */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Valor (XX a XX)
            </label>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
              {(['ALL', 'ARS', 'USD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => update('moneda', cur)}
                  className={`px-1.5 py-0.5 rounded-md transition cursor-pointer ${
                    filters.moneda === cur
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {cur === 'ALL' ? 'Todas' : cur}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              min={0}
              value={filters.valorDesde}
              onChange={(e) => update('valorDesde', e.target.value)}
              placeholder="Mínimo"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <input
              type="number"
              min={0}
              value={filters.valorHasta}
              onChange={(e) => update('valorHasta', e.target.value)}
              placeholder="Máximo"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Orden */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Orden
          </label>
          <div className="relative">
            <select
              value={filters.orden}
              onChange={(e) => update('orden', e.target.value as FilterState['orden'])}
              title="Ordenar listado"
              className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="recientes">Recientes</option>
              <option value="patente_asc">Patente A-Z</option>
              <option value="precio_asc">Precio ↑</option>
              <option value="precio_desc">Precio ↓</option>
              <option value="anio_desc">Año ↓</option>
              <option value="anio_asc">Año ↑</option>
            </select>
          </div>
        </div>
      </div>

      {/* Footer status & reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
          <span>
            Mostrando <strong className="text-slate-800">{filteredCount}</strong> de{' '}
            <strong className="text-slate-800">{vehicles.length}</strong> vehículos registrados
          </span>
        </div>

        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          )}
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
            <ArrowUpDown className="h-3 w-3" />
            Clic en cada patente para desplegar la ficha completa
          </span>
        </div>
      </div>
    </section>
  );
}
