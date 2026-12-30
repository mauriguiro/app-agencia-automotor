import type { Currency, ExpenseCategory, PurchaseType, Vehicle, VehicleStatus } from '../types/vehicle';

export function formatMoney(amount: number | null | undefined, currency: Currency = 'ARS'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'Sin precio';
  const formatted = new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return currency === 'USD' ? `U$S ${formatted}` : `$ ${formatted}`;
}

export function stripNonDigits(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  const digits = String(raw).replace(/\D/g, '');
  return digits.replace(/^0+(?=\d)/, '');
}

export function formatThousandsInput(raw: string | number | null | undefined): string {
  const digits = stripNonDigits(raw);
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function convertMoney(
  amount: number | null | undefined,
  from: Currency,
  to: Currency,
  tipoCambioUSD: number
): number | null {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return null;
  if (from === to) return amount;
  const rate = tipoCambioUSD > 0 ? tipoCambioUSD : 1200;
  if (from === 'USD' && to === 'ARS') return amount * rate;
  return amount / rate;
}

export function formatKm(km: number | null | undefined): string {
  if (km === null || km === undefined || Number.isNaN(km)) return 'No especificado';
  return `${new Intl.NumberFormat('es-AR').format(km)} km`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatPatentePreview(raw: string): string {
  const key = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(key)) {
    return `${key.slice(0, 2)} ${key.slice(2, 5)} ${key.slice(5, 7)}`;
  }
  if (/^[A-Z]{3}\d{3}$/.test(key)) {
    return `${key.slice(0, 3)} ${key.slice(3, 6)}`;
  }
  return raw.toUpperCase();
}

export function isMercosurPlate(patente: string): boolean {
  const key = patente.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(key);
}

export function getCoverPhoto(vehicle: Vehicle) {
  return vehicle.fotos.find((f) => f.isCover) || vehicle.fotos[0] || null;
}

export function getTotalGastos(vehicle: Vehicle): number {
  return (vehicle.gastos || []).reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
}

export function getCostoTotal(vehicle: Vehicle): number | null {
  if (vehicle.precioCompra === null || vehicle.precioCompra === undefined) {
    const gastos = getTotalGastos(vehicle);
    return gastos > 0 ? gastos : null;
  }
  return vehicle.precioCompra + getTotalGastos(vehicle);
}

export function getMargenEstimado(vehicle: Vehicle): number | null {
  const venta = vehicle.estado === 'vendido' && vehicle.venta?.precioFinal != null
    ? vehicle.venta.precioFinal
    : vehicle.precioVenta;
  const costo = getCostoTotal(vehicle);
  if (venta === null || venta === undefined || costo === null) return null;
  return venta - costo;
}

export const STATUS_CONFIG: Record<
  VehicleStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  disponible: {
    label: 'En Stock',
    bg: 'bg-emerald-50 dark:bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200 dark:border-emerald-500/35',
  },
  preparacion: {
    label: 'En Preparación',
    bg: 'bg-amber-50 dark:bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
    border: 'border-amber-200 dark:border-amber-500/35',
  },
  reservado: {
    label: 'Reservado',
    bg: 'bg-blue-50 dark:bg-blue-500/15',
    text: 'text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
    border: 'border-blue-200 dark:border-blue-500/35',
  },
  vendido: {
    label: 'Vendido',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
  },
};

export const PURCHASE_TYPE_LABELS: Record<PurchaseType, string> = {
  compra_directa: 'Compra directa',
  permuta: 'Permuta / Parte de pago',
  consignacion: 'Consignación',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  mecanica: 'Mecánica',
  chapa_pintura: 'Chapa y pintura',
  gestoria: 'Gestoría / Papeles',
  estetica: 'Estética / Lavado',
  neumaticos: 'Neumáticos / Frenos',
  vtv: 'VTV / Verificación',
  otro: 'Otro',
};

export const COMMON_BRANDS = [
  'Renault',
  'Volkswagen',
  'Ford',
  'Toyota',
  'Fiat',
  'Chevrolet',
  'Peugeot',
  'Citroën',
  'Honda',
  'Nissan',
  'Jeep',
  'Hyundai',
  'Kia',
  'Mercedes-Benz',
  'BMW',
  'Audi',
  'Chery',
  'Suzuki',
  'RAM',
  'DS',
];

export const VEHICLE_TYPES = [
  'Hatchback',
  'Sedán',
  'SUV',
  'Pick-up',
  'Utilitario / Furgón',
  'Coupé',
  'Rural / Familiar',
  'Monovolumen',
  'Convertible',
  'Otro',
];

export const FUEL_TYPES = ['Nafta', 'Diésel', 'Nafta / GNC', 'Híbrido', 'Eléctrico'];
export const TRANSMISSION_TYPES = ['Manual', 'Automática', 'CVT', 'Automática Secuencial (DSG / Tiptronic)'];
export const TRACTION_TYPES = ['Delantera', 'Trasera', '4x4 / AWD', 'Integral'];
