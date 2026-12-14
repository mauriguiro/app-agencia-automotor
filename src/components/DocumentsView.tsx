import { useEffect, useState } from 'react';
import { FileText, History, Printer, Save, Trash2 } from 'lucide-react';
import type {
  AppConfig,
  Client,
  Currency,
  DocumentType,
  EmittedDocument,
  Reservation,
  Vehicle,
} from '../types/vehicle';
import { convertMoney, formatDate, formatMoney } from '../utils/format';

interface DocumentsViewProps {
  config: AppConfig;
  vehicles: Vehicle[];
  clients: Client[];
  reservations: Reservation[];
  documents: EmittedDocument[];
  isAdmin: boolean;
  prefillReservation?: Reservation | null;
  onClearPrefill?: () => void;
  onSaveDocument: (payload: Partial<EmittedDocument>) => Promise<EmittedDocument>;
  onDeleteDocument: (id: string) => Promise<void>;
}

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  recibo_sena: 'Recibo de Seña / Reserva',
  boleto: 'Boleto de Compra-Venta',
  recibo_pago: 'Recibo de Pago / Saldo',
};

export function DocumentsView({
  config,
  vehicles,
  clients,
  reservations,
  documents,
  isAdmin,
  prefillReservation,
  onClearPrefill,
  onSaveDocument,
  onDeleteDocument,
}: DocumentsViewProps) {
  const [tipoDocumento, setTipoDocumento] = useState<DocumentType>('recibo_sena');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [docNumero, setDocNumero] = useState('BORRADOR');

  // Vehicle fields
  const [patente, setPatente] = useState('');
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [version, setVersion] = useState('');
  const [anio, setAnio] = useState('');
  const [tipoAuto, setTipoAuto] = useState('');
  const [color, setColor] = useState('');
  const [nroChasis, setNroChasis] = useState('');
  const [nroMotor, setNroMotor] = useState('');

  // Counterparty fields
  const [contraparteNombre, setContraparteNombre] = useState('');
  const [contraparteDni, setContraparteDni] = useState('');
  const [contraparteDomicilio, setContraparteDomicilio] = useState('');
  const [contraparteTelefono, setContraparteTelefono] = useState('');

  // Payment / terms
  const [moneda, setMoneda] = useState<Currency>('ARS');
  const [monto, setMonto] = useState('');
  const [precioTotal, setPrecioTotal] = useState('');
  const [formaPago, setFormaPago] = useState('Efectivo / Transferencia');
  const [plazoDias, setPlazoDias] = useState('7');
  const [observaciones, setObservaciones] = useState(
    'El vehículo se entrega en el estado en que se encuentra y ha sido revisado por el comprador. Transferencia a cargo del comprador dentro de los 15 días hábiles.'
  );
  const [saving, setSaving] = useState(false);

  const loadVehicle = (v: Vehicle) => {
    setPatente(v.patente);
    setMarca(v.marca);
    setModelo(v.modelo);
    setVersion(v.version);
    setAnio(String(v.anio));
    setTipoAuto(v.tipo);
    setColor(v.color);
    setNroChasis(v.nroChasis);
    setNroMotor(v.nroMotor);
    setMoneda(v.moneda);
    if (v.precioVenta != null) {
      setPrecioTotal(String(v.precioVenta));
      if (!monto) setMonto(String(v.precioVenta));
    }
  };

  const loadReservation = (r: Reservation) => {
    setTipoDocumento('recibo_sena');
    setPatente(r.patente);
    const v = vehicles.find((item) => item.id === r.vehiculoId || item.patente === r.patente);
    if (v) loadVehicle(v);
    setContraparteNombre(r.clienteNombre);
    setContraparteDni(r.clienteDni);
    setContraparteTelefono(r.clienteTelefono);
    setMoneda(r.moneda);
    setMonto(String(r.montoSena));
    if (r.precioAcordado != null) setPrecioTotal(String(r.precioAcordado));
    setFecha(r.fechaReserva || new Date().toISOString().slice(0, 10));
    setDocNumero(r.numero);
  };

  useEffect(() => {
    if (prefillReservation) {
      loadReservation(prefillReservation);
      onClearPrefill?.();
    }
  }, [prefillReservation]);

  const vehiculoResumen = `${marca} ${modelo} ${version} (${anio})`.trim();
  const numMonto = Number(monto) || 0;
  const numTotal = Number(precioTotal) || 0;
  const saldoRestante = Math.max(0, numTotal - numMonto);
  const otherCurrency: Currency = moneda === 'USD' ? 'ARS' : 'USD';
  const montoEq = convertMoney(numMonto, moneda, otherCurrency, config.tipoCambioUSD);

  const handleSaveAndPrint = async (shouldPrint: boolean) => {
    setSaving(true);
    try {
      const saved = await onSaveDocument({
        tipoDocumento,
        fecha,
        patente,
        vehiculoResumen,
        contraparteNombre,
        contraparteDni,
        monto: numMonto,
        moneda,
        payload: {
          marca,
          modelo,
          version,
          anio,
          tipoAuto,
          color,
          nroChasis,
          nroMotor,
          contraparteDomicilio,
          contraparteTelefono,
          precioTotal: numTotal,
          formaPago,
          plazoDias,
          observaciones,
        },
      });
      setDocNumero(saved.numero);
      if (shouldPrint) {
        window.setTimeout(() => window.print(), 120);
      }
    } finally {
      setSaving(false);
    }
  };

  const loadFromHistory = (doc: EmittedDocument) => {
    setTipoDocumento(doc.tipoDocumento);
    setDocNumero(doc.numero);
    setFecha(doc.fecha);
    setPatente(doc.patente);
    setContraparteNombre(doc.contraparteNombre);
    setContraparteDni(doc.contraparteDni);
    setMonto(String(doc.monto));
    setMoneda(doc.moneda);
    const p = doc.payload || {};
    setMarca(String(p.marca || ''));
    setModelo(String(p.modelo || ''));
    setVersion(String(p.version || ''));
    setAnio(String(p.anio || ''));
    setTipoAuto(String(p.tipoAuto || ''));
    setColor(String(p.color || ''));
    setNroChasis(String(p.nroChasis || ''));
    setNroMotor(String(p.nroMotor || ''));
    setContraparteDomicilio(String(p.contraparteDomicilio || ''));
    setContraparteTelefono(String(p.contraparteTelefono || ''));
    setPrecioTotal(p.precioTotal ? String(p.precioTotal) : '');
    setFormaPago(String(p.formaPago || 'Efectivo / Transferencia'));
    setPlazoDias(String(p.plazoDias || '7'));
    setObservaciones(String(p.observaciones || ''));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Boletos y Recibos</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Generá recibos de seña, boletos de compra-venta y recibos de pago listos para imprimir o guardar en PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveAndPrint(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Guardar en historial
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveAndPrint(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Guardar e Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Main Split: Builder (no-print) + Official Printable Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Form Controls */}
        <div className="no-print xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          {/* Document type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Tipo de Documento</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.entries(DOC_TYPE_LABELS) as Array<[DocumentType, string]>).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTipoDocumento(k);
                    setDocNumero('BORRADOR');
                  }}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-bold text-center transition cursor-pointer ${
                    tipoDocumento === k
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Autofill selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Autocompletar Vehículo
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const v = vehicles.find((item) => item.id === e.target.value);
                  if (v) loadVehicle(v);
                }}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="">— Elegir por patente —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.patente} · {v.marca} {v.modelo} ({v.anio})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Autocompletar Cliente / Seña
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith('res:')) {
                    const r = reservations.find((item) => item.id === val.slice(4));
                    if (r) loadReservation(r);
                  } else if (val.startsWith('cli:')) {
                    const c = clients.find((item) => item.id === val.slice(4));
                    if (c) {
                      setContraparteNombre(c.nombre);
                      setContraparteDni(c.dniCuit);
                      setContraparteTelefono(c.telefono);
                      setContraparteDomicilio(c.localidad);
                    }
                  }
                }}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="">— Elegir cliente o reserva —</option>
                {reservations.length > 0 && (
                  <optgroup label="Reservas activas">
                    {reservations.map((r) => (
                      <option key={r.id} value={`res:${r.id}`}>
                        {r.numero} · {r.clienteNombre} ({r.patente})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Clientes">
                  {clients.map((c) => (
                    <option key={c.id} value={`cli:${c.id}`}>
                      {c.nombre} {c.dniCuit ? `(${c.dniCuit})` : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Buyer & Dates */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fecha</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Patente</label>
              <input
                type="text"
                value={patente}
                onChange={(e) => setPatente(e.target.value.toUpperCase())}
                placeholder="AB 123 CD"
                className="font-plate w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Comprador / Cliente</label>
              <input
                type="text"
                value={contraparteNombre}
                onChange={(e) => setContraparteNombre(e.target.value)}
                placeholder="Nombre y Apellido"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">DNI / CUIT</label>
              <input
                type="text"
                value={contraparteDni}
                onChange={(e) => setContraparteDni(e.target.value)}
                placeholder="Documento"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Domicilio / Localidad</label>
              <input
                type="text"
                value={contraparteDomicilio}
                onChange={(e) => setContraparteDomicilio(e.target.value)}
                placeholder="Dirección"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={contraparteTelefono}
                onChange={(e) => setContraparteTelefono(e.target.value)}
                placeholder="Teléfono"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Money */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tipoDocumento === 'recibo_sena'
                  ? 'Monto de Seña'
                  : tipoDocumento === 'boleto'
                    ? 'Entrega / Pago Inicial'
                    : 'Monto Recibido'}
              </label>
              <div className="flex gap-1">
                <select
                  value={moneda}
                  onChange={(e) => setMoneda(e.target.value as Currency)}
                  className="rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-bold bg-white"
                >
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Precio Total Acordado ({moneda})
              </label>
              <input
                type="number"
                min={0}
                value={precioTotal}
                onChange={(e) => setPrecioTotal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Forma de pago</label>
              <input
                type="text"
                value={formaPago}
                onChange={(e) => setFormaPago(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Plazo cancelación (días)
              </label>
              <input
                type="number"
                min={1}
                value={plazoDias}
                onChange={(e) => setPlazoDias(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Cláusulas / Observaciones
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Right: Printable Official Document Preview */}
        <div className="xl:col-span-7">
          <div className="print-document rounded-2xl border border-slate-300 bg-white p-6 sm:p-8 shadow-sm text-slate-900 space-y-5">
            {/* Document Header */}
            <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight">
                  {config.agenciaNombre}
                </h3>
                {config.agenciaDireccion && (
                  <p className="text-xs text-slate-600">{config.agenciaDireccion}</p>
                )}
                <p className="text-xs text-slate-600">
                  {config.agenciaTelefono ? `Tel: ${config.agenciaTelefono}` : ''}
                  {config.agenciaCuit ? ` · CUIT: ${config.agenciaCuit}` : ''}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                  {DOC_TYPE_LABELS[tipoDocumento]}
                </p>
                <p className="font-plate text-sm font-extrabold text-slate-900 mt-0.5">
                  Nº {docNumero}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">Fecha: {formatDate(fecha)}</p>
              </div>
            </div>

            {/* Body text */}
            <div className="text-xs sm:text-sm leading-relaxed space-y-3">
              {tipoDocumento === 'boleto' ? (
                <p>
                  En la fecha <strong>{formatDate(fecha)}</strong>, entre{' '}
                  <strong>{config.agenciaNombre}</strong> (en adelante EL VENDEDOR) y{' '}
                  <strong>{contraparteNombre || '________________________________'}</strong>, DNI/CUIT{' '}
                  <strong>{contraparteDni || '________________'}</strong>, con domicilio en{' '}
                  <strong>{contraparteDomicilio || '________________________'}</strong>, Tel.:{' '}
                  <strong>{contraparteTelefono || '______________'}</strong> (en adelante EL
                  COMPRADOR), se conviene celebrar el presente{' '}
                  <strong>BOLETO DE COMPRA-VENTA AUTOMOTOR</strong> sujeto a las condiciones
                  detalladas a continuación:
                </p>
              ) : (
                <p>
                  Recibimos de{' '}
                  <strong>{contraparteNombre || '________________________________'}</strong>, DNI/CUIT{' '}
                  <strong>{contraparteDni || '________________'}</strong>, domicilio en{' '}
                  <strong>{contraparteDomicilio || '________________________'}</strong>, la suma de{' '}
                  <strong>{formatMoney(numMonto, moneda)}</strong>
                  {montoEq !== null && (
                    <span className="text-slate-500">
                      {' '}
                      (equivalente ref. {formatMoney(montoEq, otherCurrency)} a cotiz.{' '}
                      {formatMoney(config.tipoCambioUSD, 'ARS')})
                    </span>
                  )}{' '}
                  en concepto de{' '}
                  <strong>
                    {tipoDocumento === 'recibo_sena'
                      ? 'SEÑA Y RESERVA DE COMPRA'
                      : 'PAGO / CANCELACIÓN DE SALDO'}
                  </strong>{' '}
                  por el vehículo detallado a continuación:
                </p>
              )}

              {/* Vehicle Specification Box */}
              <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Identificación del Automotor
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Patente / Dominio: </span>
                    <strong className="font-plate">{patente || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Marca: </span>
                    <strong>{marca || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Modelo: </span>
                    <strong>{modelo || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Versión / Clase: </span>
                    <strong>{version || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Año: </span>
                    <strong>{anio || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tipo / Color: </span>
                    <strong>
                      {tipoAuto || '—'} / {color || '—'}
                    </strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">Nº Chasis / VIN: </span>
                    <strong className="font-plate text-[11px]">{nroChasis || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Nº Motor: </span>
                    <strong className="font-plate text-[11px]">{nroMotor || '—'}</strong>
                  </div>
                </div>
              </div>

              {/* Financial Conditions Box */}
              <div className="rounded-xl border border-slate-300 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    Precio Total Pactado
                  </p>
                  <p className="text-base font-extrabold text-slate-900 tabular-nums">
                    {numTotal > 0 ? formatMoney(numTotal, moneda) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    Importe Recibido Ahora
                  </p>
                  <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                    {formatMoney(numMonto, moneda)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Saldo Pendiente</p>
                  <p className="text-base font-extrabold text-slate-900 tabular-nums">
                    {numTotal > 0 ? formatMoney(saldoRestante, moneda) : '—'}
                  </p>
                </div>
              </div>

              <div className="text-xs space-y-1.5">
                <p>
                  <strong>Forma de pago:</strong> {formaPago || '—'}
                  {tipoDocumento === 'recibo_sena' && plazoDias
                    ? ` · Plazo para cancelar el saldo: ${plazoDias} días corridos.`
                    : ''}
                </p>
                {observaciones && (
                  <p className="whitespace-pre-line text-slate-700">
                    <strong>Observaciones y condiciones:</strong> {observaciones}
                  </p>
                )}
              </div>
            </div>

            {/* Signature Blocks */}
            <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs">
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-800">{config.agenciaNombre}</p>
                <p className="text-[11px] text-slate-500">Firma y aclaración · Vendedor / Agencia</p>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-800">{contraparteNombre || 'Comprador'}</p>
                <p className="text-[11px] text-slate-500">
                  Firma y aclaración · DNI {contraparteDni || '____________'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Emitted Documents History */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <History className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-900">
            Historial de Documentos Emitidos ({documents.length})
          </h3>
        </div>
        {documents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            <FileText className="mx-auto h-8 w-8 text-slate-300 mb-1.5" />
            Todavía no se guardaron boletos ni recibos. Al hacer clic en "Guardar e Imprimir / PDF" quedarán archivados acá.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-plate rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-700">
                    {doc.numero}
                  </span>
                  <span className="font-bold text-slate-800">
                    {DOC_TYPE_LABELS[doc.tipoDocumento]}
                  </span>
                  <span className="text-slate-500">
                    · {formatDate(doc.fecha)} · {doc.patente || 'Sin patente'} ·{' '}
                    {doc.contraparteNombre || 'Sin nombre'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatMoney(doc.monto, doc.moneda)}
                  </span>
                  <button
                    type="button"
                    onClick={() => loadFromHistory(doc)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                  >
                    Cargar / Reimprimir
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
