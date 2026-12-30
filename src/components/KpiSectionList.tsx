import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import type { DisplayCurrencyMode, Vehicle, VehicleStatus } from '../types/vehicle';
import { convertMoney, formatMoney } from '../utils/format';
import { VehicleCard } from './VehicleCard';

export type KpiSectionId = 'disponibles' | 'preparacion' | 'vendidos' | 'activos';

interface KpiSectionListProps {
  sectionId: KpiSectionId;
  title: string;
  subtitle?: string;
  accentIcon: React.ReactNode;
  accentBg: string;
  vehicles: Vehicle[];
  isAdmin: boolean;
  clientMode: boolean;
  displayCurrency: DisplayCurrencyMode;
  tipoCambioUSD: number;
  onClose: () => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => Promise<void>;
  onStatusChange: (vehicle: Vehicle, status: VehicleStatus) => Promise<void>;
  onUploadPhotos: (
    vehicle: Vehicle,
    files: File[],
    onProgress?: (done: number, total: number) => void
  ) => Promise<void>;
  onSetCoverPhoto: (vehicle: Vehicle, photoId: string) => Promise<void>;
  onDeletePhoto: (vehicle: Vehicle, photoId: string) => Promise<void>;
}

export function KpiSectionList({
  title,
  subtitle,
  accentIcon,
  accentBg,
  vehicles,
  isAdmin,
  clientMode,
  displayCurrency,
  tipoCambioUSD,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onUploadPhotos,
  onSetCoverPhoto,
  onDeletePhoto,
}: KpiSectionListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getDisplayPrice = (v: Vehicle) => {
    const rawPrice =
      v.estado === 'vendido' && v.venta?.precioFinal != null
        ? v.venta.precioFinal
        : v.precioVenta;
    const shownCurrency = displayCurrency === 'ORIGINAL' ? v.moneda : displayCurrency;
    const shownPrice =
      displayCurrency === 'ORIGINAL'
        ? rawPrice
        : convertMoney(rawPrice, v.moneda, displayCurrency, tipoCambioUSD);
    return formatMoney(shownPrice, shownCurrency);
  };

  return (
    <section className="rounded-2xl border border-blue-200 dark:border-blue-500/35 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="no-print flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accentBg}`}>
            {accentIcon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {title}
              </h2>
              <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-700 tabular-nums shrink-0">
                {vehicles.length}
              </span>
            </div>
            {subtitle && <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer shrink-0"
          aria-label="Cerrar lista rápida"
        >
          <X className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Cerrar</span>
        </button>
      </div>

      {/* Compact 1-line list */}
      {vehicles.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs sm:text-sm text-slate-500">
          No hay vehículos en esta sección.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {vehicles.map((vehicle) => {
            const isOpen = expandedId === vehicle.id;

            if (isOpen) {
              return (
                <div key={vehicle.id} className="p-2.5 sm:p-3 bg-slate-50/70">
                  <VehicleCard
                    vehicle={vehicle}
                    isExpanded={true}
                    isAdmin={isAdmin}
                    clientMode={clientMode}
                    displayCurrency={displayCurrency}
                    tipoCambioUSD={tipoCambioUSD}
                    onToggleExpand={() => setExpandedId(null)}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStatusChange={onStatusChange}
                    onUploadPhotos={onUploadPhotos}
                    onSetCoverPhoto={onSetCoverPhoto}
                    onDeletePhoto={onDeletePhoto}
                  />
                </div>
              );
            }

            return (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => setExpandedId(vehicle.id)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 sm:px-5 text-left hover:bg-slate-50 transition cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {vehicle.marca} {vehicle.modelo}
                  </span>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-1.5 py-0.5 tabular-nums shrink-0">
                    {vehicle.anio}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {getDisplayPrice(vehicle)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
