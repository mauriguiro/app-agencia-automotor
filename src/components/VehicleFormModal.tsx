import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Car,
  DollarSign,
  FileCheck2,
  ImagePlus,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Currency,
  ExpenseCategory,
  PurchaseType,
  Vehicle,
  VehicleDocumentation,
  VehicleExpense,
  VehicleStatus,
} from '../types/vehicle';
import {
  COMMON_BRANDS,
  EXPENSE_CATEGORY_LABELS,
  FUEL_TYPES,
  TRACTION_TYPES,
  TRANSMISSION_TYPES,
  VEHICLE_TYPES,
  convertMoney,
  formatMoney,
  formatPatentePreview,
  formatThousandsInput,
  stripNonDigits,
} from '../utils/format';
import { isImageFile } from '../utils/imageCompress';
import { PlateBadge } from './PlateBadge';

interface VehicleFormModalProps {
  initialVehicle: Vehicle | null;
  tipoCambioUSD: number;
  onClose: () => void;
  onSave: (
    payload: Partial<Vehicle>,
    pendingPhotos: File[],
    onPhotoProgress?: (done: number, total: number) => void
  ) => Promise<void>;
  onDeleteExistingPhoto?: (vehicleId: string, photoId: string) => Promise<void>;
  onSetCoverExistingPhoto?: (vehicleId: string, photoId: string) => Promise<void>;
}

const DEFAULT_DOCS: VehicleDocumentation = {
  titulo: false,
  cedulaVerde: false,
  formulario08: false,
  verificacionPolicial: false,
  vtvVigente: false,
  vtvVencimiento: '',
  libreDeudaPatentes: false,
  libreDeudaInfracciones: false,
  informeDominio: false,
  duplicadoLlave: false,
  manuales: false,
};

type FormTab = 'datos' | 'compra' | 'documentacion' | 'fotos';

export function VehicleFormModal({
  initialVehicle,
  tipoCambioUSD,
  onClose,
  onSave,
  onDeleteExistingPhoto,
  onSetCoverExistingPhoto,
}: VehicleFormModalProps) {
  const isEditing = Boolean(initialVehicle);
  const [tab, setTab] = useState<FormTab>('datos');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Core vehicle specs
  const [patente, setPatente] = useState(initialVehicle?.patente || '');
  const [marca, setMarca] = useState(initialVehicle?.marca || '');
  const [modelo, setModelo] = useState(initialVehicle?.modelo || '');
  const [version, setVersion] = useState((initialVehicle?.version || '').toUpperCase());
  const [anio, setAnio] = useState(String(initialVehicle?.anio || new Date().getFullYear()));
  const [tipo, setTipo] = useState(initialVehicle?.tipo || 'Hatchback');
  const [color, setColor] = useState(initialVehicle?.color || '');
  const [kilometraje, setKilometraje] = useState(
    initialVehicle?.kilometraje != null ? String(initialVehicle.kilometraje) : ''
  );
  const [combustible, setCombustible] = useState(initialVehicle?.combustible || 'Nafta');
  const [transmision, setTransmision] = useState(initialVehicle?.transmision || 'Manual');
  const [traccion, setTraccion] = useState(initialVehicle?.traccion || 'Delantera');
  const [puertas, setPuertas] = useState(initialVehicle?.puertas || '5');
  const [motor, setMotor] = useState(initialVehicle?.motor || '');
  const [nroChasis, setNroChasis] = useState(initialVehicle?.nroChasis || '');
  const [nroMotor, setNroMotor] = useState(initialVehicle?.nroMotor || '');
  const [ubicacion, setUbicacion] = useState(initialVehicle?.ubicacion || 'Salón Principal');
  const [detalles, setDetalles] = useState(initialVehicle?.detalles || '');
  const [equipamiento, setEquipamiento] = useState(initialVehicle?.equipamiento || '');

  // Pricing & purchase
  const [moneda, setMoneda] = useState<Currency>(initialVehicle?.moneda || 'ARS');
  const [precioCompra, setPrecioCompra] = useState(
    initialVehicle?.precioCompra != null ? stripNonDigits(Math.round(initialVehicle.precioCompra)) : ''
  );
  const [precioVenta, setPrecioVenta] = useState(
    initialVehicle?.precioVenta != null ? stripNonDigits(Math.round(initialVehicle.precioVenta)) : ''
  );
  const [fechaIngreso, setFechaIngreso] = useState(
    initialVehicle?.fechaIngreso || new Date().toISOString().slice(0, 10)
  );
  const [tipoIngreso, setTipoIngreso] = useState<PurchaseType>(
    initialVehicle?.tipoIngreso || 'compra_directa'
  );
  const [estado, setEstado] = useState<VehicleStatus>(initialVehicle?.estado || 'disponible');

  // Seller info
  const [titularNombre, setTitularNombre] = useState(initialVehicle?.titularAnterior?.nombre || '');
  const [titularDni, setTitularDni] = useState(initialVehicle?.titularAnterior?.dniCuit || '');
  const [titularTel, setTitularTel] = useState(initialVehicle?.titularAnterior?.telefono || '');
  const [titularLoc, setTitularLoc] = useState(initialVehicle?.titularAnterior?.localidad || '');
  const [titularObs, setTitularObs] = useState(initialVehicle?.titularAnterior?.observaciones || '');

  // Sale info
  const [ventaFecha, setVentaFecha] = useState(initialVehicle?.venta?.fechaVenta || '');
  const [ventaPrecioFinal, setVentaPrecioFinal] = useState(
    initialVehicle?.venta?.precioFinal != null
      ? stripNonDigits(Math.round(initialVehicle.venta.precioFinal))
      : ''
  );
  const [ventaComprador, setVentaComprador] = useState(initialVehicle?.venta?.compradorNombre || '');
  const [ventaTel, setVentaTel] = useState(initialVehicle?.venta?.compradorTelefono || '');
  const [ventaDni, setVentaDni] = useState(initialVehicle?.venta?.compradorDni || '');
  const [ventaNotas, setVentaNotas] = useState(initialVehicle?.venta?.notasVenta || '');

  // Documentation
  const [documentacion, setDocumentacion] = useState<VehicleDocumentation>({
    ...DEFAULT_DOCS,
    ...(initialVehicle?.documentacion || {}),
  });

  // Expenses
  const [gastos, setGastos] = useState<VehicleExpense[]>(initialVehicle?.gastos || []);
  const [newExpConcepto, setNewExpConcepto] = useState('');
  const [newExpCat, setNewExpCat] = useState<ExpenseCategory>('mecanica');
  const [newExpMonto, setNewExpMonto] = useState('');
  const [newExpFecha, setNewExpFecha] = useState(new Date().toISOString().slice(0, 10));
  const [newExpNota, setNewExpNota] = useState('');

  // Pending new photos to upload
  const [pendingFiles, setPendingFiles] = useState<Array<{ file: File; preview: string }>>([]);
  const pendingFilesRef = useRef<Array<{ file: File; preview: string }>>([]);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    pendingFilesRef.current = pendingFiles;
  }, [pendingFiles]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  // Clean up object URLs ONLY on modal unmount (not on every photo addition)
  useEffect(() => {
    return () => {
      pendingFilesRef.current.forEach((p) => URL.revokeObjectURL(p.preview));
    };
  }, []);

  const addPhotos = (files: FileList | File[]) => {
    const valid = Array.from(files).filter(isImageFile);
    if (!valid.length) return;
    const mapped = valid.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setPendingFiles((prev) => [...prev, ...mapped]);
  };

  const removePendingPhoto = (index: number) => {
    setPendingFiles((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.preview);
      return copy;
    });
  };

  const addExpense = () => {
    if (!newExpConcepto.trim() || !newExpMonto) return;
    const exp: VehicleExpense = {
      id: crypto.randomUUID(),
      concepto: newExpConcepto.trim(),
      categoria: newExpCat,
      monto: Number(newExpMonto) || 0,
      fecha: newExpFecha || new Date().toISOString().slice(0, 10),
      nota: newExpNota.trim(),
    };
    setGastos((prev) => [...prev, exp]);
    setNewExpConcepto('');
    setNewExpMonto('');
    setNewExpNota('');
  };

  const removeExpense = (id: string) => {
    setGastos((prev) => prev.filter((g) => g.id !== id));
  };

  const handleConvertCurrency = (target: Currency) => {
    if (target === moneda) return;
    const conv = (val: string) => {
      if (!val.trim()) return '';
      const n = Number(val);
      if (!Number.isFinite(n)) return val;
      const c = convertMoney(n, moneda, target, tipoCambioUSD);
      return c !== null ? String(Math.round(c)) : val;
    };
    setPrecioCompra((prev) => conv(prev));
    setPrecioVenta((prev) => conv(prev));
    setVentaPrecioFinal((prev) => conv(prev));
    setGastos((prev) =>
      prev.map((g) => ({
        ...g,
        monto: Math.round(convertMoney(g.monto, moneda, target, tipoCambioUSD) ?? g.monto),
      }))
    );
    setMoneda(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!patente.trim()) {
      setError('Ingresá la patente del vehículo.');
      setTab('datos');
      return;
    }
    if (!marca.trim() || !modelo.trim()) {
      setError('La marca y el modelo son obligatorios.');
      setTab('datos');
      return;
    }
    if (!anio || Number(anio) < 1900 || Number(anio) > 2035) {
      setError('Ingresá un año válido (ej. 2011).');
      setTab('datos');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Vehicle> = {
        patente: formatPatentePreview(patente),
        marca: marca.trim(),
        modelo: modelo.trim(),
        version: version.trim().toUpperCase(),
        anio: Number(anio),
        tipo,
        color: color.trim(),
        kilometraje: kilometraje === '' ? null : Number(kilometraje),
        combustible,
        transmision,
        traccion,
        puertas,
        motor: motor.trim(),
        nroChasis: nroChasis.trim().toUpperCase(),
        nroMotor: nroMotor.trim().toUpperCase(),
        ubicacion: ubicacion.trim(),
        detalles: detalles.trim(),
        equipamiento: equipamiento.trim(),
        moneda,
        precioCompra: precioCompra === '' ? null : Number(precioCompra),
        precioVenta: precioVenta === '' ? null : Number(precioVenta),
        fechaIngreso,
        tipoIngreso,
        estado,
        titularAnterior: {
          nombre: titularNombre.trim(),
          dniCuit: titularDni.trim(),
          telefono: titularTel.trim(),
          localidad: titularLoc.trim(),
          observaciones: titularObs.trim(),
        },
        venta: {
          fechaVenta: ventaFecha,
          precioFinal: ventaPrecioFinal === '' ? null : Number(ventaPrecioFinal),
          compradorNombre: ventaComprador.trim(),
          compradorTelefono: ventaTel.trim(),
          compradorDni: ventaDni.trim(),
          notasVenta: ventaNotas.trim(),
        },
        documentacion,
        gastos,
      };

      await onSave(
        payload,
        pendingFiles.map((p) => p.file),
        (done, total) => setUploadProgress({ done, total })
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la ficha.');
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const totalGastos = gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
  const existingPhotos = initialVehicle?.fotos || [];

  const tabs: Array<{ id: FormTab; label: string; icon: React.ReactNode }> = [
    { id: 'datos', label: '1. Ficha del Auto', icon: <Car className="h-4 w-4" /> },
    { id: 'compra', label: '2. Compra, Precio y Gastos', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'documentacion', label: '3. Documentación', icon: <FileCheck2 className="h-4 w-4" /> },
    {
      id: 'fotos',
      label: `4. Fotos (${existingPhotos.length + pendingFiles.length})`,
      icon: <ImagePlus className="h-4 w-4" />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? `Editar ficha ${initialVehicle?.patente}` : 'Nuevo ingreso de vehículo'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 bg-slate-50/80">
          <div className="flex items-center gap-3 min-w-0">
            <PlateBadge patente={formatPatentePreview(patente) || 'AB 123 CD'} size="sm" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {isEditing ? `Editar ficha · ${initialVehicle?.patente}` : 'Nuevo ingreso de vehículo'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {marca || modelo
                  ? `${marca} ${modelo}${version ? ` ${version}` : ''} (${anio})`
                  : 'Completá todos los datos de compra, ficha técnica, documentación y fotos'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 flex overflow-x-auto gap-1 border-b border-slate-200 bg-white px-5 pt-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                tab === t.id
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            {/* TAB 1: FICHA TÉCNICA */}
            {tab === 'datos' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Patente */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Patente / Dominio *
                    </label>
                    <input
                      type="text"
                      required
                      value={patente}
                      onChange={(e) => setPatente(e.target.value.toUpperCase())}
                      placeholder="Ej. AB 123 CD o KLM 456"
                      className="font-plate w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Marca */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Marca *</label>
                    <input
                      type="text"
                      required
                      list="common-brands-list"
                      value={marca}
                      onChange={(e) => setMarca(e.target.value)}
                      placeholder="Ej. Renault, Volkswagen, Ford..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <datalist id="common-brands-list">
                      {COMMON_BRANDS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>

                  {/* Modelo */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Modelo *</label>
                    <input
                      type="text"
                      required
                      value={modelo}
                      onChange={(e) => setModelo(e.target.value)}
                      placeholder="Ej. Clio, Vento, Ranger, Corolla..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Versión / Serie / Clase */}
                  <div className="sm:col-span-2 lg:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Versión / Serie / Clase / Equipamiento
                    </label>
                    <input
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value.toUpperCase())}
                      placeholder="Ej. XLS, 2.0 TDI LUXURY, 1.2 PACK PLUS, HIGHLINE, LTZ..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm uppercase text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Año */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Año (Modelo) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1950}
                      max={2035}
                      value={anio}
                      onChange={(e) => setAnio(e.target.value)}
                      placeholder="2011"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Tipo / Carrocería */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo / Carrocería
                    </label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {VEHICLE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Color */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Color</label>
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="Ej. Gris Plata, Blanco Perla, Negro..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Kilometraje */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kilometraje (km)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={kilometraje}
                      onChange={(e) => setKilometraje(e.target.value)}
                      placeholder="Ej. 124500"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Combustible */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Combustible
                    </label>
                    <select
                      value={combustible}
                      onChange={(e) => setCombustible(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {FUEL_TYPES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Transmisión */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Transmisión / Caja
                    </label>
                    <select
                      value={transmision}
                      onChange={(e) => setTransmision(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {TRANSMISSION_TYPES.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tracción */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tracción</label>
                    <select
                      value={traccion}
                      onChange={(e) => setTraccion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {TRACTION_TYPES.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Puertas */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Puertas</label>
                    <select
                      value={puertas}
                      onChange={(e) => setPuertas(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="2">2 puertas</option>
                      <option value="3">3 puertas</option>
                      <option value="4">4 puertas</option>
                      <option value="5">5 puertas</option>
                    </select>
                  </div>

                  {/* Motor */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Motor / Cilindrada
                    </label>
                    <input
                      type="text"
                      value={motor}
                      onChange={(e) => setMotor(e.target.value)}
                      placeholder="Ej. 1.6 16v, 2.0 TDI 150cv..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Ubicación */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ubicación en agencia
                    </label>
                    <input
                      type="text"
                      value={ubicacion}
                      onChange={(e) => setUbicacion(e.target.value)}
                      placeholder="Ej. Salón Principal, Depósito, Taller..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Nº Chasis */}
                  <div className="sm:col-span-1 lg:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nº de Chasis / VIN
                    </label>
                    <input
                      type="text"
                      value={nroChasis}
                      onChange={(e) => setNroChasis(e.target.value.toUpperCase())}
                      placeholder="17 caracteres alfanuméricos"
                      className="font-plate w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs uppercase text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Nº Motor */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nº de Motor
                    </label>
                    <input
                      type="text"
                      value={nroMotor}
                      onChange={(e) => setNroMotor(e.target.value.toUpperCase())}
                      placeholder="Código de motor"
                      className="font-plate w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs uppercase text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                {/* Detalles y equipamiento */}
                <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Detalles, estado general y observaciones
                    </label>
                    <textarea
                      rows={3}
                      value={detalles}
                      onChange={(e) => setDetalles(e.target.value)}
                      placeholder="Estado de chapa/pintura, mecánica, service realizados, cubiertas, detalles a reparar o destacar..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Equipamiento destacado (separado por comas)
                    </label>
                    <input
                      type="text"
                      value={equipamiento}
                      onChange={(e) => setEquipamiento(e.target.value)}
                      placeholder="Ej. Aire acondicionado, Dirección asistida, ABS, Airbags, Pantalla táctil, Cámara trasera..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: COMPRA, PRECIOS, GASTOS Y TITULAR */}
            {tab === 'compra' && (
              <div className="space-y-6">
                {/* Banner de cotización + conversión directa */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs">
                  <span className="text-blue-900">
                    Cotización de referencia:{' '}
                    <strong>1 USD = {formatMoney(tipoCambioUSD, 'ARS')}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleConvertCurrency(moneda === 'ARS' ? 'USD' : 'ARS')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-bold text-blue-700 border border-blue-200 hover:bg-blue-100 transition cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Convertir todos los montos a {moneda === 'ARS' ? 'USD (U$S)' : 'ARS ($)'}
                  </button>
                </div>

                {/* Precios y estado */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Moneda</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['ARS', 'USD'] as const).map((cur) => (
                        <button
                          key={cur}
                          type="button"
                          onClick={() => setMoneda(cur)}
                          className={`rounded-xl border py-2.5 text-sm font-bold transition cursor-pointer ${
                            moneda === cur
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cur === 'ARS' ? '$ Pesos (ARS)' : 'U$S Dólares'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Precio de Compra / Toma ({moneda})
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatThousandsInput(precioCompra)}
                      onChange={(e) => setPrecioCompra(stripNonDigits(e.target.value))}
                      placeholder="Ej. 6.800.000"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    {precioCompra !== '' && Number(precioCompra) > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        ≈{' '}
                        {formatMoney(
                          convertMoney(
                            Number(precioCompra),
                            moneda,
                            moneda === 'ARS' ? 'USD' : 'ARS',
                            tipoCambioUSD
                          ),
                          moneda === 'ARS' ? 'USD' : 'ARS'
                        )}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Precio de Venta Publicado ({moneda})
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatThousandsInput(precioVenta)}
                      onChange={(e) => setPrecioVenta(stripNonDigits(e.target.value))}
                      placeholder="Ej. 8.900.000"
                      className="w-full rounded-xl border border-blue-300 dark:border-blue-500/40 bg-blue-50/30 dark:bg-blue-950/30 px-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    {precioVenta !== '' && Number(precioVenta) > 0 && (
                      <p className="mt-1 text-[11px] font-semibold text-blue-600">
                        ≈{' '}
                        {formatMoney(
                          convertMoney(
                            Number(precioVenta),
                            moneda,
                            moneda === 'ARS' ? 'USD' : 'ARS',
                            tipoCambioUSD
                          ),
                          moneda === 'ARS' ? 'USD' : 'ARS'
                        )}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Fecha de Ingreso / Compra
                    </label>
                    <input
                      type="date"
                      value={fechaIngreso}
                      onChange={(e) => setFechaIngreso(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Modalidad de Ingreso
                    </label>
                    <select
                      value={tipoIngreso}
                      onChange={(e) => setTipoIngreso(e.target.value as PurchaseType)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="compra_directa">Compra directa</option>
                      <option value="permuta">Permuta / Parte de pago</option>
                      <option value="consignacion">Consignación</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Estado actual
                    </label>
                    <select
                      value={estado}
                      onChange={(e) => setEstado(e.target.value as VehicleStatus)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="disponible">En Stock</option>
                      <option value="preparacion">En Preparación</option>
                      <option value="reservado">Reservado</option>
                      <option value="vendido">Vendido</option>
                    </select>
                  </div>
                </div>

                {/* Gastos adicionales */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Gastos adicionales sobre el vehículo ({moneda})
                    </h3>
                    <span className="text-xs font-bold text-slate-900">
                      Total gastos: {formatMoney(totalGastos, moneda)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newExpConcepto}
                      onChange={(e) => setNewExpConcepto(e.target.value)}
                      placeholder="Concepto (ej. Service, Pintura, 08...)"
                      className="sm:col-span-4 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <select
                      value={newExpCat}
                      onChange={(e) => setNewExpCat(e.target.value as ExpenseCategory)}
                      className="sm:col-span-3 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={newExpMonto}
                      onChange={(e) => setNewExpMonto(e.target.value)}
                      placeholder="Monto"
                      className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <input
                      type="date"
                      value={newExpFecha}
                      onChange={(e) => setNewExpFecha(e.target.value)}
                      className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={addExpense}
                      className="sm:col-span-1 inline-flex items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                      title="Agregar gasto"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {gastos.length > 0 && (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                      {gastos.map((g) => (
                        <div
                          key={g.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-800">{g.concepto}</span>
                            <span className="text-slate-400">
                              {' '}
                              · {EXPENSE_CATEGORY_LABELS[g.categoria]} · {g.fecha}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatMoney(g.monto, moneda)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeExpense(g.id)}
                              className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                              aria-label="Quitar gasto"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Titular anterior */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Datos del Titular Anterior / Vendedor
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={titularNombre}
                      onChange={(e) => setTitularNombre(e.target.value)}
                      placeholder="Nombre y apellido"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                    <input
                      type="text"
                      value={titularDni}
                      onChange={(e) => setTitularDni(e.target.value)}
                      placeholder="DNI / CUIT"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                    <input
                      type="text"
                      value={titularTel}
                      onChange={(e) => setTitularTel(e.target.value)}
                      placeholder="Teléfono / WhatsApp"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                    <input
                      type="text"
                      value={titularLoc}
                      onChange={(e) => setTitularLoc(e.target.value)}
                      placeholder="Localidad"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <input
                    type="text"
                    value={titularObs}
                    onChange={(e) => setTitularObs(e.target.value)}
                    placeholder="Observaciones de la compra (ej. entrega con transferencia, seña pendiente...)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                {/* Venta / Reserva (si corresponde) */}
                {(estado === 'reservado' || estado === 'vendido') && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Datos de {estado === 'vendido' ? 'Venta' : 'Reserva'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={ventaComprador}
                        onChange={(e) => setVentaComprador(e.target.value)}
                        placeholder="Comprador (nombre)"
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={ventaDni}
                        onChange={(e) => setVentaDni(e.target.value)}
                        placeholder="DNI comprador"
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={ventaTel}
                        onChange={(e) => setVentaTel(e.target.value)}
                        placeholder="Teléfono comprador"
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="date"
                        value={ventaFecha}
                        onChange={(e) => setVentaFecha(e.target.value)}
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandsInput(ventaPrecioFinal)}
                        onChange={(e) => setVentaPrecioFinal(stripNonDigits(e.target.value))}
                        placeholder={`Precio final (${moneda})`}
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold tabular-nums"
                      />
                      <input
                        type="text"
                        value={ventaNotas}
                        onChange={(e) => setVentaNotas(e.target.value)}
                        placeholder="Notas (forma de pago, seña, entrega...)"
                        className="sm:col-span-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: DOCUMENTACIÓN */}
            {tab === 'documentacion' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">
                  Marcá los papeles y elementos entregados al momento de la compra del vehículo.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['titulo', 'Título del automotor'],
                      ['cedulaVerde', 'Cédula verde / azul'],
                      ['formulario08', 'Formulario 08 firmado y certificado'],
                      ['verificacionPolicial', 'Verificación policial (Formulario 12)'],
                      ['vtvVigente', 'VTV / RTO vigente'],
                      ['libreDeudaPatentes', 'Libre deuda de patentes'],
                      ['libreDeudaInfracciones', 'Libre deuda de infracciones / multas'],
                      ['informeDominio', 'Informe de dominio histórico'],
                      ['duplicadoLlave', 'Duplicado de llave'],
                      ['manuales', 'Manuales y carnet de service'],
                    ] as Array<[keyof VehicleDocumentation, string]>
                  ).map(([key, label]) => {
                    const checked = Boolean(documentacion[key]);
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                          checked
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setDocumentacion((prev) => ({
                              ...prev,
                              [key]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm font-medium">{label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="max-w-xs pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fecha de vencimiento VTV (opcional)
                  </label>
                  <input
                    type="date"
                    value={documentacion.vtvVencimiento || ''}
                    onChange={(e) =>
                      setDocumentacion((prev) => ({
                        ...prev,
                        vtvVencimiento: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            )}

            {/* TAB 4: FOTOS */}
            {tab === 'fotos' && (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    addPhotos(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
                  }`}
                >
                  <Upload className="h-9 w-9 text-blue-500 mb-2" />
                  <p className="text-sm font-bold text-slate-800">
                    Tocá para elegir fotos desde tu celular o PC (o arrastralas acá)
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Podés subir varias fotos juntas (JPG, PNG, WEBP). Se optimizan y suben automáticamente una por una.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) addPhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>

                {/* Existing photos (when editing) */}
                {existingPhotos.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Fotos guardadas ({existingPhotos.length})
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {existingPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className={`relative group aspect-[4/3] rounded-xl overflow-hidden border-2 ${
                            photo.isCover ? 'border-blue-500' : 'border-slate-200'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.originalName}
                            className="h-full w-full object-cover"
                          />
                          {photo.isCover && (
                            <span className="absolute top-1.5 left-1.5 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              Portada
                            </span>
                          )}
                          <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                            {!photo.isCover && initialVehicle && onSetCoverExistingPhoto && (
                              <button
                                type="button"
                                onClick={() => onSetCoverExistingPhoto(initialVehicle.id, photo.id)}
                                className="rounded-lg bg-amber-500 p-1.5 text-white hover:bg-amber-600 cursor-pointer"
                                title="Definir como portada"
                              >
                                <Star className="h-4 w-4" />
                              </button>
                            )}
                            {initialVehicle && onDeleteExistingPhoto && (
                              <button
                                type="button"
                                onClick={() => onDeleteExistingPhoto(initialVehicle.id, photo.id)}
                                className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700 cursor-pointer"
                                title="Eliminar foto"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pending photos ready to upload */}
                {pendingFiles.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Nuevas fotos listas para subir ({pendingFiles.length})
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {pendingFiles.map((item, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-[4/3] rounded-xl overflow-hidden border border-blue-200 bg-slate-100"
                        >
                          <img
                            src={item.preview}
                            alt={item.file.name}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removePendingPhoto(idx)}
                            className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600 cursor-pointer"
                            title="Quitar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <span className="absolute bottom-1 left-1 right-1 truncate rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                            {item.file.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
            <p className="text-xs text-slate-500">
              * Campos obligatorios: Patente, Marca, Modelo y Año.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? uploadProgress
                    ? `Subiendo foto ${Math.min(uploadProgress.done + 1, uploadProgress.total)} de ${uploadProgress.total}...`
                    : 'Guardando...'
                  : isEditing
                    ? 'Guardar cambios'
                    : 'Registrar vehículo'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
