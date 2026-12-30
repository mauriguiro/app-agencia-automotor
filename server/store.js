import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const DB_FILE = path.join(DATA_DIR, 'vehiculos.json');
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
export const CLIENTES_FILE = path.join(DATA_DIR, 'clientes.json');
export const RESERVAS_FILE = path.join(DATA_DIR, 'reservas.json');
export const CAJA_FILE = path.join(DATA_DIR, 'caja.json');
export const AGENDA_FILE = path.join(DATA_DIR, 'agenda.json');
export const DOCUMENTOS_FILE = path.join(DATA_DIR, 'documentos.json');

export function readConfig() {
  ensureDirs();
  const defaults = {
    tipoCambioUSD: 1700,
    modoDolar: 'auto',
    fuenteDolar: 'blue',
    tipoPrecioDolar: 'venta',
    dolarActualizadoAt: '',
    agenciaNombre: 'AutoControl Automotores',
    agenciaDireccion: 'Av. Libertador 1450, Buenos Aires',
    agenciaTelefono: '11 4555-8900',
    agenciaCuit: '30-71234567-9',
    updatedAt: new Date().toISOString(),
  };
  if (!fs.existsSync(CONFIG_FILE)) {
    writeConfig(defaults);
    return defaults;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    const rate = Number(parsed?.tipoCambioUSD);
    return {
      tipoCambioUSD: Number.isFinite(rate) && rate > 0 ? rate : defaults.tipoCambioUSD,
      modoDolar: parsed?.modoDolar === 'manual' ? 'manual' : 'auto',
      fuenteDolar: ['blue', 'oficial', 'bolsa', 'contadoconliqui'].includes(parsed?.fuenteDolar)
        ? parsed.fuenteDolar
        : 'blue',
      tipoPrecioDolar: ['venta', 'compra', 'promedio'].includes(parsed?.tipoPrecioDolar)
        ? parsed.tipoPrecioDolar
        : 'venta',
      dolarActualizadoAt: String(parsed?.dolarActualizadoAt || ''),
      agenciaNombre:
        String(parsed?.agenciaNombre ?? defaults.agenciaNombre).trim() || defaults.agenciaNombre,
      agenciaDireccion: String(parsed?.agenciaDireccion ?? defaults.agenciaDireccion).trim(),
      agenciaTelefono: String(parsed?.agenciaTelefono ?? defaults.agenciaTelefono).trim(),
      agenciaCuit: String(parsed?.agenciaCuit ?? defaults.agenciaCuit).trim(),
      updatedAt: parsed?.updatedAt || defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export function writeConfig(config) {
  ensureDirs();
  const prev = fs.existsSync(CONFIG_FILE)
    ? (() => {
        try {
          return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
        } catch {
          return {};
        }
      })()
    : {};
  const rate = Number(config?.tipoCambioUSD ?? prev.tipoCambioUSD ?? 1700);
  const modoDolar =
    config?.modoDolar !== undefined
      ? config.modoDolar === 'manual'
        ? 'manual'
        : 'auto'
      : prev.modoDolar === 'manual'
        ? 'manual'
        : 'auto';
  const fuenteDolar = ['blue', 'oficial', 'bolsa', 'contadoconliqui'].includes(config?.fuenteDolar)
    ? config.fuenteDolar
    : ['blue', 'oficial', 'bolsa', 'contadoconliqui'].includes(prev.fuenteDolar)
      ? prev.fuenteDolar
      : 'blue';
  const tipoPrecioDolar = ['venta', 'compra', 'promedio'].includes(config?.tipoPrecioDolar)
    ? config.tipoPrecioDolar
    : ['venta', 'compra', 'promedio'].includes(prev.tipoPrecioDolar)
      ? prev.tipoPrecioDolar
      : 'venta';

  const safe = {
    tipoCambioUSD: Number.isFinite(rate) && rate > 0 ? rate : 1700,
    modoDolar,
    fuenteDolar,
    tipoPrecioDolar,
    dolarActualizadoAt: String(config?.dolarActualizadoAt ?? prev.dolarActualizadoAt ?? ''),
    agenciaNombre:
      String(config?.agenciaNombre ?? prev.agenciaNombre ?? 'AutoControl Automotores').trim() ||
      'AutoControl Automotores',
    agenciaDireccion: String(
      config?.agenciaDireccion ?? prev.agenciaDireccion ?? 'Av. Libertador 1450, Buenos Aires'
    ).trim(),
    agenciaTelefono: String(
      config?.agenciaTelefono ?? prev.agenciaTelefono ?? '11 4555-8900'
    ).trim(),
    agenciaCuit: String(config?.agenciaCuit ?? prev.agenciaCuit ?? '30-71234567-9').trim(),
    updatedAt: new Date().toISOString(),
  };
  const tempFile = `${CONFIG_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(safe, null, 2), 'utf-8');
  fs.renameSync(tempFile, CONFIG_FILE);
  return safe;
}

export function readCollection(filePath, seedFactory = () => []) {
  ensureDirs();
  if (!fs.existsSync(filePath)) {
    const seed = seedFactory();
    writeCollection(filePath, seed);
    return seed;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCollection(filePath, items) {
  ensureDirs();
  const tempFile = `${filePath}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), 'utf-8');
  fs.renameSync(tempFile, filePath);
}

export function seedClientes() {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      nombre: 'Diego Martínez',
      dniCuit: '34.812.455',
      telefono: '11 5890-2211',
      email: 'diego.martinez@email.com',
      localidad: 'Tigre',
      tipo: 'interesado',
      estado: 'negociacion',
      vehiculoInteresPatente: 'KLM 456',
      presupuestoMax: 9500000,
      moneda: 'ARS',
      buscaDescripcion: 'Auto chico económico para uso diario, hasta 2015, nafta.',
      notas: 'Quiere venir a ver el Clio 2011 esta semana. Tiene efectivo.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      nombre: 'Sofía Pellegrini',
      dniCuit: '36.102.998',
      telefono: '11 6332-4190',
      email: 'sofia.pellegrini@email.com',
      localidad: 'Olivos',
      tipo: 'interesado',
      estado: 'contactado',
      vehiculoInteresPatente: 'AD 742 MK',
      presupuestoMax: 22000,
      moneda: 'USD',
      buscaDescripcion: 'Sedán automático diésel o nafta, menos de 90.000 km.',
      notas: 'Consultó por WhatsApp si tomamos un Peugeot 208 2017 en parte de pago.',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function seedReservas() {
  return [];
}

export function seedCaja() {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  return [
    {
      id: crypto.randomUUID(),
      tipo: 'egreso',
      categoria: 'mecanica',
      concepto: 'Service completo Renault Clio (aceite y filtros)',
      monto: 185000,
      moneda: 'ARS',
      formaPago: 'efectivo',
      fecha: today,
      patente: 'KLM 456',
      comprobante: 'FC-0001-0042',
      notas: 'Taller propio',
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      tipo: 'egreso',
      categoria: 'gestoria',
      concepto: 'Verificación policial e informe de dominio VW Vento',
      monto: 120,
      moneda: 'USD',
      formaPago: 'transferencia',
      fecha: today,
      patente: 'AD 742 MK',
      comprobante: 'GEST-892',
      notas: 'Gestoría externa',
      createdAt: now,
    },
  ];
}

export function seedAgenda() {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return [
    {
      id: crypto.randomUUID(),
      titulo: 'Visita y prueba de manejo Renault Clio',
      tipo: 'test_drive',
      fecha: today,
      hora: '16:30',
      patente: 'KLM 456',
      clienteNombre: 'Diego Martínez',
      clienteTelefono: '11 5890-2211',
      estado: 'pendiente',
      notas: 'Tener llave y verificación policial a mano.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      titulo: 'Retirar Ford Ranger de estética (acrílico)',
      tipo: 'taller',
      fecha: tomorrow,
      hora: '11:00',
      patente: 'AE 319 PR',
      clienteNombre: 'Estética Automotor Sur',
      clienteTelefono: '11 4901-3344',
      estado: 'pendiente',
      notas: 'Verificar brillo de capot y lavado de chasis.',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function seedDocumentos() {
  return [];
}

export function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function normalizePatenteKey(raw = '') {
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatPatente(raw = '') {
  const key = normalizePatenteKey(raw);
  if (/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(key)) {
    return `${key.slice(0, 2)} ${key.slice(2, 5)} ${key.slice(5, 7)}`;
  }
  if (/^[A-Z]{3}\d{3}$/.test(key)) {
    return `${key.slice(0, 3)} ${key.slice(3, 6)}`;
  }
  return String(raw).trim().toUpperCase();
}

function getDefaultDocumentation(doc = {}) {
  return {
    titulo: Boolean(doc.titulo),
    cedulaVerde: Boolean(doc.cedulaVerde),
    formulario08: Boolean(doc.formulario08),
    verificacionPolicial: Boolean(doc.verificacionPolicial),
    vtvVigente: Boolean(doc.vtvVigente),
    vtvVencimiento: doc.vtvVencimiento ? String(doc.vtvVencimiento) : '',
    libreDeudaPatentes: Boolean(doc.libreDeudaPatentes),
    libreDeudaInfracciones: Boolean(doc.libreDeudaInfracciones),
    informeDominio: Boolean(doc.informeDominio),
    duplicadoLlave: Boolean(doc.duplicadoLlave),
    manuales: Boolean(doc.manuales),
  };
}

function createSeedVehicles() {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      patente: 'KLM 456',
      patenteKey: 'KLM456',
      marca: 'Renault',
      modelo: 'Clio',
      version: '1.2 16v Pack Plus',
      anio: 2011,
      tipo: 'Hatchback',
      color: 'Gris Estrella',
      kilometraje: 124500,
      combustible: 'Nafta',
      transmision: 'Manual',
      traccion: 'Delantera',
      puertas: '5',
      motor: '1.2 16v 75cv',
      nroChasis: '8A1BB1205BL642198',
      nroMotor: 'D4FG728Q019482',
      moneda: 'ARS',
      precioCompra: 6800000,
      precioVenta: 8900000,
      fechaIngreso: '2026-12-01',
      tipoIngreso: 'compra_directa',
      estado: 'disponible',
      ubicacion: 'Salón Principal',
      detalles:
        'Muy buen estado general. Pintura original en gran parte de la carrocería, leve detalle en paragolpes trasero izquierdo. Distribución hecha a los 115.000 km. Cubiertas delanteras al 80%.',
      equipamiento: 'Aire acondicionado, Dirección asistida, Cierre centralizado, Levanta vidrios delanteros, Estéreo Bluetooth',
      titularAnterior: {
        nombre: 'Martín Gómez',
        dniCuit: '32.458.910',
        telefono: '11 5432-8890',
        localidad: 'San Isidro',
        observaciones: 'Segundo dueño, entrega con manuales.',
      },
      venta: {},
      documentacion: {
        titulo: true,
        cedulaVerde: true,
        formulario08: true,
        verificacionPolicial: true,
        vtvVigente: true,
        vtvVencimiento: '2027-06-30',
        libreDeudaPatentes: true,
        libreDeudaInfracciones: true,
        informeDominio: true,
        duplicadoLlave: true,
        manuales: true,
      },
      gastos: [
        {
          id: crypto.randomUUID(),
          concepto: 'Service completo (aceite y filtros)',
          categoria: 'mecanica',
          monto: 185000,
          fecha: '2026-12-03',
          nota: 'Taller propio',
        },
        {
          id: crypto.randomUUID(),
          concepto: 'Limpieza de tapizados y pulido',
          categoria: 'estetica',
          monto: 120000,
          fecha: '2026-12-05',
          nota: '',
        },
      ],
      fotos: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      patente: 'AD 742 MK',
      patenteKey: 'AD742MK',
      marca: 'Volkswagen',
      modelo: 'Vento',
      version: '2.0 TDI Luxury DSG',
      anio: 2019,
      tipo: 'Sedán',
      color: 'Blanco Puro',
      kilometraje: 78200,
      combustible: 'Diésel',
      transmision: 'Automática',
      traccion: 'Delantera',
      puertas: '4',
      motor: '2.0 TDI 150cv',
      nroChasis: '3VW2B7AJ9KM128445',
      nroMotor: 'DFGA284910',
      moneda: 'USD',
      precioCompra: 17500,
      precioVenta: 21500,
      fechaIngreso: '2026-12-06',
      tipoIngreso: 'permuta',
      estado: 'disponible',
      ubicacion: 'Salón Principal',
      detalles:
        'Unidad impecable tomada en parte de pago. Services oficiales hasta los 60.000 km. Interior en cuero sin desgastes.',
      equipamiento: 'Techo solar, Tapizado de cuero, Climatizador bi-zona, Velocidad crucero, Sensores de estacionamiento, Cámara trasera, 6 Airbags, ESP',
      titularAnterior: {
        nombre: 'Laura Fernández',
        dniCuit: '29.881.340',
        telefono: '11 6120-4411',
        localidad: 'Vicente López',
        observaciones: 'Tomado en permuta por SUV 0km.',
      },
      venta: {},
      documentacion: {
        titulo: true,
        cedulaVerde: true,
        formulario08: true,
        verificacionPolicial: true,
        vtvVigente: true,
        vtvVencimiento: '2027-09-15',
        libreDeudaPatentes: true,
        libreDeudaInfracciones: false,
        informeDominio: true,
        duplicadoLlave: true,
        manuales: true,
      },
      gastos: [
        {
          id: crypto.randomUUID(),
          concepto: 'Verificación policial e informe de dominio',
          categoria: 'gestoria',
          monto: 120,
          fecha: '2026-12-07',
          nota: 'Valor expresado en USD',
        },
      ],
      fotos: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      patente: 'AE 319 PR',
      patenteKey: 'AE319PR',
      marca: 'Ford',
      modelo: 'Ranger',
      version: '3.2 XLS 4x4 MT',
      anio: 2021,
      tipo: 'Pick-up',
      color: 'Azul Belice',
      kilometraje: 64000,
      combustible: 'Diésel',
      transmision: 'Manual',
      traccion: '4x4 / AWD',
      puertas: '4',
      motor: '3.2 Puma 5 cil. 200cv',
      nroChasis: '8AFAR23L0MJ219034',
      nroMotor: 'SA2Q219034',
      moneda: 'USD',
      precioCompra: 24800,
      precioVenta: 29500,
      fechaIngreso: '2026-12-10',
      tipoIngreso: 'compra_directa',
      estado: 'preparacion',
      ubicacion: 'Taller / Estética',
      detalles:
        'Única mano, uso particular. Incluye lona marítima, cobertor de caja y barra antivuelco. Se le realiza tratamiento acrílico antes de exhibir.',
      equipamiento: '4x4 alta y baja, Control de estabilidad y tracción, Pantalla SYNC 8", Apple CarPlay / Android Auto, Cámara de retroceso, 7 Airbags',
      titularAnterior: {
        nombre: 'Carlos Alberto Ruiz',
        dniCuit: '24.510.778',
        telefono: '221 488-9021',
        localidad: 'La Plata',
        observaciones: 'Lista para transferir.',
      },
      venta: {},
      documentacion: {
        titulo: true,
        cedulaVerde: true,
        formulario08: true,
        verificacionPolicial: false,
        vtvVigente: true,
        vtvVencimiento: '2027-04-01',
        libreDeudaPatentes: true,
        libreDeudaInfracciones: true,
        informeDominio: true,
        duplicadoLlave: true,
        manuales: true,
      },
      gastos: [
        {
          id: crypto.randomUUID(),
          concepto: 'Tratamiento acrílico + lavado de chasis',
          categoria: 'estetica',
          monto: 250,
          fecha: '2026-12-11',
          nota: 'En proceso',
        },
      ],
      fotos: [],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function readVehicles() {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedVehicles();
    writeVehicles(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeVehicles(vehicles) {
  ensureDirs();
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(vehicles, null, 2), 'utf-8');
  fs.renameSync(tempFile, DB_FILE);
}

export function sanitizeVehicleInput(body, existing = null) {
  const now = new Date().toISOString();
  const patenteKey = normalizePatenteKey(body.patente ?? existing?.patente ?? '');
  const patente = formatPatente(body.patente ?? existing?.patente ?? '');

  const parseNumOrNull = (val) => {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  };

  const gastos = Array.isArray(body.gastos)
    ? body.gastos.map((g) => ({
        id: g.id || crypto.randomUUID(),
        concepto: String(g.concepto || '').trim(),
        categoria: g.categoria || 'otro',
        monto: Number(g.monto) || 0,
        fecha: g.fecha || now.slice(0, 10),
        nota: String(g.nota || '').trim(),
      }))
    : existing?.gastos ?? [];

  return {
    id: existing?.id || crypto.randomUUID(),
    patente,
    patenteKey,
    marca: String(body.marca ?? existing?.marca ?? '').trim(),
    modelo: String(body.modelo ?? existing?.modelo ?? '').trim(),
    version: String(body.version ?? existing?.version ?? '').trim().toUpperCase(),
    anio: Number(body.anio ?? existing?.anio ?? new Date().getFullYear()),
    tipo: String(body.tipo ?? existing?.tipo ?? 'Sedán').trim(),
    color: String(body.color ?? existing?.color ?? '').trim(),
    kilometraje: parseNumOrNull(body.kilometraje !== undefined ? body.kilometraje : existing?.kilometraje),
    combustible: String(body.combustible ?? existing?.combustible ?? 'Nafta').trim(),
    transmision: String(body.transmision ?? existing?.transmision ?? 'Manual').trim(),
    traccion: String(body.traccion ?? existing?.traccion ?? 'Delantera').trim(),
    puertas: String(body.puertas ?? existing?.puertas ?? '5').trim(),
    motor: String(body.motor ?? existing?.motor ?? '').trim(),
    nroChasis: String(body.nroChasis ?? existing?.nroChasis ?? '').trim().toUpperCase(),
    nroMotor: String(body.nroMotor ?? existing?.nroMotor ?? '').trim().toUpperCase(),
    moneda: body.moneda === 'USD' ? 'USD' : 'ARS',
    precioCompra: parseNumOrNull(body.precioCompra !== undefined ? body.precioCompra : existing?.precioCompra),
    precioVenta: parseNumOrNull(body.precioVenta !== undefined ? body.precioVenta : existing?.precioVenta),
    fechaIngreso: String(body.fechaIngreso ?? existing?.fechaIngreso ?? now.slice(0, 10)),
    tipoIngreso: ['compra_directa', 'permuta', 'consignacion'].includes(body.tipoIngreso)
      ? body.tipoIngreso
      : existing?.tipoIngreso || 'compra_directa',
    estado: ['disponible', 'preparacion', 'reservado', 'vendido'].includes(body.estado)
      ? body.estado
      : existing?.estado || 'disponible',
    ubicacion: String(body.ubicacion ?? existing?.ubicacion ?? '').trim(),
    detalles: String(body.detalles ?? existing?.detalles ?? '').trim(),
    equipamiento: String(body.equipamiento ?? existing?.equipamiento ?? '').trim(),
    titularAnterior: {
      nombre: String(body.titularAnterior?.nombre ?? existing?.titularAnterior?.nombre ?? '').trim(),
      dniCuit: String(body.titularAnterior?.dniCuit ?? existing?.titularAnterior?.dniCuit ?? '').trim(),
      telefono: String(body.titularAnterior?.telefono ?? existing?.titularAnterior?.telefono ?? '').trim(),
      localidad: String(body.titularAnterior?.localidad ?? existing?.titularAnterior?.localidad ?? '').trim(),
      observaciones: String(body.titularAnterior?.observaciones ?? existing?.titularAnterior?.observaciones ?? '').trim(),
    },
    venta: {
      fechaVenta: String(body.venta?.fechaVenta ?? existing?.venta?.fechaVenta ?? ''),
      precioFinal: parseNumOrNull(
        body.venta?.precioFinal !== undefined ? body.venta?.precioFinal : existing?.venta?.precioFinal
      ),
      compradorNombre: String(body.venta?.compradorNombre ?? existing?.venta?.compradorNombre ?? '').trim(),
      compradorTelefono: String(body.venta?.compradorTelefono ?? existing?.venta?.compradorTelefono ?? '').trim(),
      compradorDni: String(body.venta?.compradorDni ?? existing?.venta?.compradorDni ?? '').trim(),
      notasVenta: String(body.venta?.notasVenta ?? existing?.venta?.notasVenta ?? '').trim(),
    },
    documentacion: getDefaultDocumentation(body.documentacion ?? existing?.documentacion ?? {}),
    gastos,
    fotos: existing?.fotos ?? [],
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}
