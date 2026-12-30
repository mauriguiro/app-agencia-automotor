import { useRef, useState } from 'react';
import {
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  Circle,
  DollarSign,
  Edit3,
  FileCheck2,
  Fuel,
  Gauge,
  ImagePlus,
  MapPin,
  Palette,
  Printer,
  Settings2,
  Star,
  Trash2,
  User,
  Wrench,
  Calendar,
  Hash,
} from 'lucide-react';
import type { Currency, DisplayCurrencyMode, Vehicle, VehicleStatus } from '../types/vehicle';
import {
  EXPENSE_CATEGORY_LABELS,
  PURCHASE_TYPE_LABELS,
  STATUS_CONFIG,
  convertMoney,
  formatDate,
  formatKm,
  formatMoney,
  getCostoTotal,
  getCoverPhoto,
  getMargenEstimado,
  getTotalGastos,
} from '../utils/format';
import { PlateBadge } from './PlateBadge';
import { Lightbox } from './Lightbox';

interface VehicleCardProps {
  vehicle: Vehicle;
  isExpanded: boolean;
  isAdmin: boolean;
  clientMode: boolean;
  displayCurrency: DisplayCurrencyMode;
  tipoCambioUSD: number;
  onToggleExpand: () => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
  onStatusChange: (vehicle: Vehicle, nextStatus: VehicleStatus) => void;
  onUploadPhotos: (
    vehicle: Vehicle,
    files: File[],
    onProgress?: (done: number, total: number) => void
  ) => Promise<void>;
  onSetCoverPhoto: (vehicle: Vehicle, photoId: string) => Promise<void>;
  onDeletePhoto: (vehicle: Vehicle, photoId: string) => Promise<void>;
}

const DOC_ITEMS: Array<{ key: keyof Vehicle['documentacion']; label: string }> = [
  { key: 'titulo', label: 'Título automotor' },
  { key: 'cedulaVerde', label: 'Cédula verde / azul' },
  { key: 'formulario08', label: 'Formulario 08 firmado' },
  { key: 'verificacionPolicial', label: 'Verificación policial (F12)' },
  { key: 'vtvVigente', label: 'VTV / RTO vigente' },
  { key: 'libreDeudaPatentes', label: 'Libre deuda patentes' },
  { key: 'libreDeudaInfracciones', label: 'Libre deuda infracciones' },
  { key: 'informeDominio', label: 'Informe de dominio' },
  { key: 'duplicadoLlave', label: 'Duplicado de llave' },
  { key: 'manuales', label: 'Manuales de fábrica' },
];

export function VehicleCard({
  vehicle,
  isExpanded,
  isAdmin,
  clientMode,
  displayCurrency,
  tipoCambioUSD,
  onToggleExpand,
  onEdit,
  onDelete,
  onStatusChange,
  onUploadPhotos,
  onSetCoverPhoto,
  onDeletePhoto,
}: VehicleCardProps) {
  const hideCosts = clientMode || !isAdmin;
  const [activeTab, setActiveTab] = useState<'ficha' | 'compra' | 'documentacion'>('ficha');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const coverPhoto = getCoverPhoto(vehicle);
  const status = STATUS_CONFIG[vehicle.estado] || STATUS_CONFIG.disponible;
  const totalGastos = getTotalGastos(vehicle);
  const costoTotal = getCostoTotal(vehicle);
  const margen = getMargenEstimado(vehicle);

  const docsChecked = DOC_ITEMS.filter((item) => Boolean(vehicle.documentacion?.[item.key])).length;
  const equipmentList = vehicle.equipamiento
    ? vehicle.equipamiento
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const handleQuickUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadProgress({ done: 0, total: files.length });
    try {
      await onUploadPhotos(vehicle, Array.from(files), (done, total) =>
        setUploadProgress({ done, total })
      );
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const basePrice =
    vehicle.estado === 'vendido' && vehicle.venta?.precioFinal != null
      ? vehicle.venta.precioFinal
      : vehicle.precioVenta;

  const shownCurrency: Currency =
    displayCurrency === 'ORIGINAL' ? vehicle.moneda : displayCurrency;
  const otherCurrency: Currency = shownCurrency === 'USD' ? 'ARS' : 'USD';
  const shownPrice = convertMoney(basePrice, vehicle.moneda, shownCurrency, tipoCambioUSD);
  const equivalentPrice = convertMoney(basePrice, vehicle.moneda, otherCurrency, tipoCambioUSD);

  return (
    <article
      className={`rounded-2xl border transition-all duration-200 overflow-hidden bg-white ${
        isExpanded
          ? 'border-blue-300 shadow-md ring-1 ring-blue-500/15'
          : 'border-slate-200 shadow-2xs hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      {/* Collapsed / Always-visible Accordion Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={onToggleExpand}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center gap-3.5 md:gap-4 cursor-pointer select-none hover:bg-slate-50/70 transition"
        aria-expanded={isExpanded}
      >
        {/* Left: Plate + Thumbnail */}
        <div className="flex items-center gap-3.5 shrink-0">
          <PlateBadge patente={vehicle.patente} size="md" />

          <div className="relative h-14 w-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            {coverPhoto ? (
              <img
                src={coverPhoto.url}
                alt={`${vehicle.marca} ${vehicle.modelo}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <Car className="h-6 w-6 text-slate-300" />
            )}
            {vehicle.fotos.length > 0 && (
              <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                <Camera className="h-2.5 w-2.5" />
                {vehicle.fotos.length}
              </span>
            )}
          </div>
        </div>

        {/* Middle: Car Identity (e.g. Renault Clio, 2011) + Version & Key Specs */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {vehicle.marca} {vehicle.modelo}, <span className="text-blue-700">{vehicle.anio}</span>
            </h3>
            {vehicle.version && (
              <span className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200/80">
                {vehicle.version}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {vehicle.tipo && <span>{vehicle.tipo}</span>}
            {vehicle.color && (
              <span className="inline-flex items-center gap-1">
                <Palette className="h-3 w-3 text-slate-400" />
                {vehicle.color}
              </span>
            )}
            {vehicle.kilometraje !== null && (
              <span className="inline-flex items-center gap-1">
                <Gauge className="h-3 w-3 text-slate-400" />
                {formatKm(vehicle.kilometraje)}
              </span>
            )}
            {vehicle.combustible && (
              <span className="inline-flex items-center gap-1">
                <Fuel className="h-3 w-3 text-slate-400" />
                {vehicle.combustible}
              </span>
            )}
            {vehicle.transmision && <span>· {vehicle.transmision}</span>}
          </div>
        </div>

        {/* Right: Status + Price + Expand chevron */}
        <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${status.bg} ${status.text} ${status.border}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>

          <div className="text-right min-w-[132px]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
              {vehicle.estado === 'vendido' ? 'Precio venta' : 'Precio'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums leading-tight">
              {formatMoney(shownPrice, shownCurrency)}
            </p>
            {equivalentPrice !== null && (
              <p className="text-[11px] font-medium text-slate-400 tabular-nums leading-tight mt-0.5">
                ≈ {formatMoney(equivalentPrice, otherCurrency)}
              </p>
            )}
          </div>

          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
              isExpanded
                ? 'border-blue-200 bg-blue-50 text-blue-700 rotate-180'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <ChevronDown className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Expanded Full Vehicle Sheet */}
      {isExpanded && (
        <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-6 space-y-5">
          {/* Top Grid: Photo Gallery + Tabbed Details */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Gallery Column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center group">
                {coverPhoto ? (
                  <>
                    <img
                      src={coverPhoto.url}
                      alt={`${vehicle.marca} ${vehicle.modelo}`}
                      onClick={() =>
                        setLightboxIdx(
                          Math.max(
                            0,
                            vehicle.fotos.findIndex((f) => f.id === coverPhoto.id)
                          )
                        )
                      }
                      className="h-full w-full object-cover cursor-zoom-in transition duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="pointer-events-none absolute top-3 left-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                      Portada · Clic para ampliar
                    </span>
                  </>
                ) : (
                  <div className="text-center p-6">
                    <Car className="mx-auto h-12 w-12 text-slate-300 mb-2" />
                    <p className="text-sm font-medium text-slate-500">Sin fotos cargadas</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Agregá fotos del exterior, interior y tablero
                    </p>
                  </div>
                )}
              </div>

              {/* Photo Thumbnails + Quick Upload */}
              <div className="flex flex-wrap items-center gap-2">
                {vehicle.fotos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className={`relative group h-16 w-22 rounded-xl overflow-hidden border-2 bg-white ${
                      photo.isCover ? 'border-blue-500' : 'border-slate-200'
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.originalName}
                      onClick={() => setLightboxIdx(idx)}
                      className="h-full w-full object-cover cursor-zoom-in"
                    />
                    <div className="no-print absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1">
                      {!photo.isCover && (
                        <button
                          type="button"
                          onClick={() => onSetCoverPhoto(vehicle, photo.id)}
                          title="Usar como portada"
                          className="rounded-md bg-amber-500 p-1 text-white hover:bg-amber-600 cursor-pointer"
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeletePhoto(vehicle, photo.id)}
                          title="Eliminar foto"
                          className="rounded-md bg-rose-600 p-1 text-white hover:bg-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleQuickUpload(e.target.files)}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="no-print inline-flex flex-col items-center justify-center h-16 px-3 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/40 transition text-xs font-semibold gap-1 cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>
                    {uploading
                      ? uploadProgress
                        ? `Subiendo ${Math.min(uploadProgress.done + 1, uploadProgress.total)}/${uploadProgress.total}...`
                        : 'Subiendo...'
                      : 'Agregar fotos'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Column: Inner Tabs for Full Sheet */}
            <div className="lg:col-span-7 flex flex-col">
              {/* Tab Bar */}
              <div className="no-print flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('ficha')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    activeTab === 'ficha'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Ficha Técnica y Detalles
                </button>

                {!hideCosts && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('compra')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      activeTab === 'compra'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <DollarSign className="h-3.5 w-3.5" />
                    Compra, Gastos y Titular
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('documentacion')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    activeTab === 'documentacion'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Documentación ({docsChecked}/{DOC_ITEMS.length})
                </button>
              </div>

              {/* TAB 1: Ficha técnica y detalles */}
              {(activeTab === 'ficha' || (hideCosts && activeTab === 'compra')) && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <SpecItem label="Marca" value={vehicle.marca} />
                    <SpecItem label="Modelo" value={vehicle.modelo} />
                    <SpecItem label="Versión / Serie / Clase" value={vehicle.version || '—'} />
                    <SpecItem label="Año" value={String(vehicle.anio)} />
                    <SpecItem label="Tipo / Carrocería" value={vehicle.tipo || '—'} />
                    <SpecItem label="Color" value={vehicle.color || '—'} />
                    <SpecItem label="Kilometraje" value={formatKm(vehicle.kilometraje)} />
                    <SpecItem label="Combustible" value={vehicle.combustible || '—'} />
                    <SpecItem label="Transmisión" value={vehicle.transmision || '—'} />
                    <SpecItem label="Tracción" value={vehicle.traccion || '—'} />
                    <SpecItem label="Puertas" value={vehicle.puertas ? `${vehicle.puertas} puertas` : '—'} />
                    <SpecItem label="Motor / Cilindrada" value={vehicle.motor || '—'} />
                    {!clientMode && (
                      <>
                        <SpecItem label="Nº de Chasis / VIN" value={vehicle.nroChasis || '—'} mono />
                        <SpecItem label="Nº de Motor" value={vehicle.nroMotor || '—'} mono />
                        <SpecItem
                          label="Ubicación física"
                          value={vehicle.ubicacion || '—'}
                          icon={<MapPin className="h-3 w-3 text-slate-400" />}
                        />
                      </>
                    )}
                  </div>

                  {/* Detalles / Observaciones */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Detalles y Observaciones
                    </h4>
                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {vehicle.detalles || 'Sin detalles adicionales registrados.'}
                    </p>
                  </div>

                  {/* Equipamiento */}
                  {equipmentList.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Equipamiento destacado
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {equipmentList.map((eq, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {eq}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Compra, gastos, rentabilidad y titular anterior */}
              {activeTab === 'compra' && !hideCosts && (
                <div className="space-y-4">
                  {/* Financial summary cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Compra</p>
                      <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                        {formatMoney(vehicle.precioCompra, vehicle.moneda)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Gastos ({vehicle.gastos.length})</p>
                      <p className="mt-1 text-sm font-bold text-amber-700 tabular-nums">
                        {formatMoney(totalGastos, vehicle.moneda)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Costo Total</p>
                      <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                        {formatMoney(costoTotal, vehicle.moneda)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Margen est.</p>
                      <p
                        className={`mt-1 text-sm font-extrabold tabular-nums ${
                          margen === null
                            ? 'text-slate-400'
                            : margen >= 0
                              ? 'text-emerald-700'
                              : 'text-rose-600'
                        }`}
                      >
                        {margen === null ? '—' : formatMoney(margen, vehicle.moneda)}
                      </p>
                    </div>
                  </div>

                  {/* Ingreso & Titular anterior */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <Calendar className="h-3.5 w-3.5 text-blue-600" />
                        Datos de Ingreso
                      </h4>
                      <dl className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Fecha de ingreso:</dt>
                          <dd className="font-semibold text-slate-800">{formatDate(vehicle.fechaIngreso)}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Modalidad:</dt>
                          <dd className="font-semibold text-slate-800">
                            {PURCHASE_TYPE_LABELS[vehicle.tipoIngreso]}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Moneda:</dt>
                          <dd className="font-semibold text-slate-800">{vehicle.moneda}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Ubicación:</dt>
                          <dd className="font-semibold text-slate-800">{vehicle.ubicacion || '—'}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <User className="h-3.5 w-3.5 text-blue-600" />
                        Titular Anterior / Proveedor
                      </h4>
                      <dl className="space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Nombre:</dt>
                          <dd className="font-semibold text-slate-800 text-right">
                            {vehicle.titularAnterior?.nombre || '—'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">DNI / CUIT:</dt>
                          <dd className="font-semibold text-slate-800">
                            {vehicle.titularAnterior?.dniCuit || '—'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Teléfono:</dt>
                          <dd className="font-semibold text-slate-800">
                            {vehicle.titularAnterior?.telefono || '—'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Localidad:</dt>
                          <dd className="font-semibold text-slate-800">
                            {vehicle.titularAnterior?.localidad || '—'}
                          </dd>
                        </div>
                      </dl>
                      {vehicle.titularAnterior?.observaciones && (
                        <p className="pt-1 border-t border-slate-100 text-xs text-slate-600">
                          {vehicle.titularAnterior.observaciones}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Gastos realizados */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <Wrench className="h-3.5 w-3.5 text-amber-600" />
                        Gastos Adicionales Registrados
                      </h4>
                      <span className="text-xs font-bold text-slate-700">
                        Total: {formatMoney(totalGastos, vehicle.moneda)}
                      </span>
                    </div>
                    {vehicle.gastos.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Sin gastos cargados. Podés agregar mecánica, chapa, gestoría o estética desde "Editar ficha".
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {vehicle.gastos.map((g) => (
                          <div key={g.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <p className="font-semibold text-slate-800">{g.concepto}</p>
                              <p className="text-slate-500">
                                {EXPENSE_CATEGORY_LABELS[g.categoria] || g.categoria} · {formatDate(g.fecha)}
                                {g.nota ? ` · ${g.nota}` : ''}
                              </p>
                            </div>
                            <span className="font-bold text-slate-900 tabular-nums shrink-0">
                              {formatMoney(g.monto, vehicle.moneda)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Datos de venta / reserva si existen */}
                  {(vehicle.estado === 'vendido' || vehicle.estado === 'reservado' || vehicle.venta?.compradorNombre) && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Información de Venta / Reserva
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-emerald-700/70">Comprador: </span>
                          <strong className="text-emerald-950">{vehicle.venta?.compradorNombre || '—'}</strong>
                        </div>
                        <div>
                          <span className="text-emerald-700/70">Teléfono: </span>
                          <strong className="text-emerald-950">{vehicle.venta?.compradorTelefono || '—'}</strong>
                        </div>
                        <div>
                          <span className="text-emerald-700/70">Fecha: </span>
                          <strong className="text-emerald-950">{formatDate(vehicle.venta?.fechaVenta)}</strong>
                        </div>
                        {vehicle.venta?.precioFinal != null && (
                          <div>
                            <span className="text-emerald-700/70">Precio final: </span>
                            <strong className="text-emerald-950">
                              {formatMoney(vehicle.venta.precioFinal, vehicle.moneda)}
                            </strong>
                          </div>
                        )}
                      </div>
                      {vehicle.venta?.notasVenta && (
                        <p className="text-xs text-emerald-900 pt-1">{vehicle.venta.notasVenta}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Documentación */}
              {activeTab === 'documentacion' && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Checklist de Documentación
                    </h4>
                    <span className="text-xs font-bold text-blue-700">
                      {docsChecked} de {DOC_ITEMS.length} completos
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${(docsChecked / DOC_ITEMS.length) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {DOC_ITEMS.map((item) => {
                      const ok = Boolean(vehicle.documentacion?.[item.key]);
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                            ok
                              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            {ok ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                            )}
                            {item.label}
                          </span>
                          {item.key === 'vtvVigente' && vehicle.documentacion?.vtvVencimiento && (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Vto: {formatDate(vehicle.documentacion.vtvVencimiento)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-semibold text-slate-500">Cambiar estado:</label>
              <select
                value={vehicle.estado}
                onChange={(e) => onStatusChange(vehicle, e.target.value as VehicleStatus)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="disponible">En Stock</option>
                <option value="preparacion">En Preparación</option>
                <option value="reservado">Reservado</option>
                <option value="vendido">Vendido</option>
              </select>

              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400 ml-2">
                <Hash className="h-3 w-3" />
                Ingresado el {formatDate(vehicle.fechaIngreso)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEdit(vehicle)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar ficha completa
                </button>
              )}

              {isAdmin &&
                (!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs text-white">
                    <span className="font-semibold">¿Confirmar borrado?</span>
                    <button
                      type="button"
                      onClick={() => onDelete(vehicle)}
                      className="rounded-lg bg-white px-2 py-0.5 font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg bg-rose-700 px-2 py-0.5 font-semibold text-white hover:bg-rose-800 cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox for full-screen photos */}
      {lightboxIdx !== null && vehicle.fotos.length > 0 && (
        <Lightbox
          photos={vehicle.fotos}
          currentIndex={lightboxIdx}
          title={`${vehicle.patente} · ${vehicle.marca} ${vehicle.modelo} (${vehicle.anio})`}
          onClose={() => setLightboxIdx(null)}
          onNavigate={setLightboxIdx}
        />
      )}
    </article>
  );
}

function SpecItem({
  label,
  value,
  mono,
  icon,
}: {
  label: string;
  value: string;
  mono?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p
        className={`mt-0.5 text-xs font-semibold text-slate-800 truncate flex items-center gap-1 ${
          mono ? 'font-plate text-[11px]' : ''
        }`}
        title={value}
      >
        {icon}
        <span className="truncate">{value}</span>
      </p>
    </div>
  );
}
