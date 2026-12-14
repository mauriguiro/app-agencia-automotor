export type UserRole = 'admin' | 'vendedor';

export interface AuthUser {
  id: string;
  nombre: string;
  email: string;
  rol: UserRole;
  activo: boolean;
  createdAt: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  user: AuthUser | null;
  storageMode: 'neon' | 'local';
  mediaMode: 'cloudinary' | 'local';
}

export type Currency = 'ARS' | 'USD';

export type DisplayCurrencyMode = 'ORIGINAL' | 'ARS' | 'USD';

export type DollarMode = 'auto' | 'manual';
export type DollarSource = 'blue' | 'oficial' | 'bolsa' | 'contadoconliqui';
export type DollarPriceSide = 'venta' | 'compra' | 'promedio';

export interface DollarQuote {
  casa: DollarSource;
  nombre: string;
  compra: number;
  venta: number;
  promedio: number;
  fechaActualizacion: string;
}

export interface LiveDollarResponse {
  online: boolean;
  cached: boolean;
  fetchedAt: string | null;
  cotizaciones: DollarQuote[];
  config: AppConfig;
}

export interface AppConfig {
  tipoCambioUSD: number;
  modoDolar: DollarMode;
  fuenteDolar: DollarSource;
  tipoPrecioDolar: DollarPriceSide;
  dolarActualizadoAt: string;
  agenciaNombre: string;
  agenciaDireccion: string;
  agenciaTelefono: string;
  agenciaCuit: string;
  updatedAt: string;
}

export type AppModuleId =
  | 'stock'
  | 'clientes'
  | 'reservas'
  | 'caja'
  | 'agenda'
  | 'documentos'
  | 'conversor'
  | 'configuracion';

export type VehicleStatus = 'disponible' | 'preparacion' | 'reservado' | 'vendido';

export type PurchaseType = 'compra_directa' | 'permuta' | 'consignacion';

export type ExpenseCategory =
  | 'mecanica'
  | 'chapa_pintura'
  | 'gestoria'
  | 'estetica'
  | 'neumaticos'
  | 'vtv'
  | 'otro';

export interface VehiclePhoto {
  id: string;
  filename: string;
  url: string;
  originalName: string;
  uploadedAt: string;
  isCover: boolean;
}

export interface VehicleExpense {
  id: string;
  concepto: string;
  categoria: ExpenseCategory;
  monto: number;
  fecha: string;
  nota?: string;
}

export interface VehicleDocumentation {
  titulo: boolean;
  cedulaVerde: boolean;
  formulario08: boolean;
  verificacionPolicial: boolean;
  vtvVigente: boolean;
  vtvVencimiento?: string;
  libreDeudaPatentes: boolean;
  libreDeudaInfracciones: boolean;
  informeDominio: boolean;
  duplicadoLlave: boolean;
  manuales: boolean;
}

export interface SellerInfo {
  nombre: string;
  dniCuit: string;
  telefono: string;
  localidad: string;
  observaciones?: string;
}

export interface SaleInfo {
  fechaVenta?: string;
  precioFinal?: number | null;
  compradorNombre?: string;
  compradorTelefono?: string;
  compradorDni?: string;
  notasVenta?: string;
}

export interface Vehicle {
  id: string;
  patente: string;
  patenteKey: string;
  marca: string;
  modelo: string;
  version: string;
  anio: number;
  tipo: string;
  color: string;
  kilometraje: number | null;
  combustible: string;
  transmision: string;
  traccion: string;
  puertas: string;
  motor: string;
  nroChasis: string;
  nroMotor: string;
  moneda: Currency;
  precioCompra: number | null;
  precioVenta: number | null;
  fechaIngreso: string;
  tipoIngreso: PurchaseType;
  estado: VehicleStatus;
  ubicacion: string;
  detalles: string;
  equipamiento: string;
  titularAnterior: SellerInfo;
  venta: SaleInfo;
  documentacion: VehicleDocumentation;
  gastos: VehicleExpense[];
  fotos: VehiclePhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface FilterState {
  search: string;
  marca: string;
  modelo: string;
  anioDesde: string;
  anioHasta: string;
  valorDesde: string;
  valorHasta: string;
  moneda: 'ALL' | Currency;
  estado: 'ALL' | VehicleStatus;
  orden: 'recientes' | 'patente_asc' | 'precio_asc' | 'precio_desc' | 'anio_desc' | 'anio_asc';
}

// ===== MÓDULO: CLIENTES / INTERESADOS =====
export type ClientType = 'interesado' | 'comprador' | 'vendedor' | 'ambos';
export type ClientStatus = 'nuevo' | 'contactado' | 'negociacion' | 'cerrado' | 'descartado';

export interface Client {
  id: string;
  nombre: string;
  dniCuit: string;
  telefono: string;
  email: string;
  localidad: string;
  tipo: ClientType;
  estado: ClientStatus;
  vehiculoInteresPatente: string;
  presupuestoMax: number | null;
  moneda: Currency;
  buscaDescripcion: string;
  notas: string;
  createdAt: string;
  updatedAt: string;
}

// ===== MÓDULO: SEÑAS Y RESERVAS =====
export type ReservationStatus = 'activa' | 'concretada' | 'cancelada' | 'vencida';
export type PaymentMethod = 'efectivo' | 'transferencia' | 'cheque' | 'permuta' | 'financiacion' | 'tarjeta';

export interface Reservation {
  id: string;
  numero: string;
  vehiculoId: string;
  patente: string;
  vehiculoResumen: string;
  clienteNombre: string;
  clienteDni: string;
  clienteTelefono: string;
  montoSena: number;
  moneda: Currency;
  precioAcordado: number | null;
  formaPago: PaymentMethod;
  fechaReserva: string;
  fechaVencimiento: string;
  estado: ReservationStatus;
  notas: string;
  createdAt: string;
  updatedAt: string;
}

// ===== MÓDULO: CAJA Y GASTOS =====
export type CashflowType = 'ingreso' | 'egreso';
export type CashflowCategory =
  | 'venta_auto'
  | 'sena'
  | 'compra_auto'
  | 'mecanica'
  | 'chapa_pintura'
  | 'gestoria'
  | 'estetica'
  | 'alquiler_servicios'
  | 'comision'
  | 'otro';

export interface CashflowEntry {
  id: string;
  tipo: CashflowType;
  categoria: CashflowCategory;
  concepto: string;
  monto: number;
  moneda: Currency;
  formaPago: PaymentMethod;
  fecha: string;
  patente: string;
  comprobante: string;
  notas: string;
  createdAt: string;
}

// ===== MÓDULO: AGENDA / TURNOS =====
export type AppointmentType =
  | 'visita_cliente'
  | 'test_drive'
  | 'entrega'
  | 'taller'
  | 'vtv_verificacion'
  | 'gestoria'
  | 'llamada'
  | 'otro';

export type AppointmentStatus = 'pendiente' | 'completado' | 'cancelado';

export interface Appointment {
  id: string;
  titulo: string;
  tipo: AppointmentType;
  fecha: string;
  hora: string;
  patente: string;
  clienteNombre: string;
  clienteTelefono: string;
  estado: AppointmentStatus;
  notas: string;
  createdAt: string;
  updatedAt: string;
}

// ===== MÓDULO: BOLETOS Y RECIBOS =====
export type DocumentType = 'recibo_sena' | 'boleto' | 'recibo_pago';

export interface EmittedDocument {
  id: string;
  numero: string;
  tipoDocumento: DocumentType;
  fecha: string;
  patente: string;
  vehiculoResumen: string;
  contraparteNombre: string;
  contraparteDni: string;
  monto: number;
  moneda: Currency;
  payload: Record<string, unknown>;
  createdAt: string;
}
