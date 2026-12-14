import path from 'node:path';
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import {
  DATA_DIR,
  CLIENTES_FILE,
  RESERVAS_FILE,
  CAJA_FILE,
  AGENDA_FILE,
  DOCUMENTOS_FILE,
  readConfig as readLocalConfig,
  writeConfig as writeLocalConfig,
  readVehicles as readLocalVehicles,
  writeVehicles as writeLocalVehicles,
  readCollection,
  writeCollection,
  seedClientes,
  seedReservas,
  seedCaja,
  seedAgenda,
  seedDocumentos,
} from './store.js';
import { hashPassword } from './auth.js';

const USUARIOS_FILE = path.join(DATA_DIR, 'usuarios.json');

export function isNeonEnabled() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

let sqlClient = null;
let schemaReadyPromise = null;

function getSql() {
  if (!sqlClient) {
    sqlClient = neon(process.env.DATABASE_URL);
  }
  return sqlClient;
}

async function ensureNeonSchema() {
  if (!isNeonEnabled()) return;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS configuracion (
          id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
          tipo_cambio_usd NUMERIC(14,2) NOT NULL DEFAULT 1700,
          modo_dolar TEXT NOT NULL DEFAULT 'auto',
          fuente_dolar TEXT NOT NULL DEFAULT 'blue',
          tipo_precio_dolar TEXT NOT NULL DEFAULT 'venta',
          dolar_actualizado_at TEXT NOT NULL DEFAULT '',
          agencia_nombre TEXT NOT NULL DEFAULT 'AutoControl Automotores',
          agencia_direccion TEXT NOT NULL DEFAULT '',
          agencia_telefono TEXT NOT NULL DEFAULT '',
          agencia_cuit TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS usuarios (
          id TEXT PRIMARY KEY,
          nombre TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          rol TEXT NOT NULL CHECK (rol IN ('admin', 'vendedor')),
          activo BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS vehiculos (
          id TEXT PRIMARY KEY,
          patente TEXT NOT NULL,
          patente_key TEXT NOT NULL UNIQUE,
          marca TEXT NOT NULL,
          modelo TEXT NOT NULL,
          version TEXT NOT NULL DEFAULT '',
          anio INTEGER NOT NULL,
          tipo TEXT NOT NULL DEFAULT 'Hatchback',
          color TEXT NOT NULL DEFAULT '',
          kilometraje INTEGER,
          combustible TEXT NOT NULL DEFAULT 'Nafta',
          transmision TEXT NOT NULL DEFAULT 'Manual',
          traccion TEXT NOT NULL DEFAULT 'Delantera',
          puertas TEXT NOT NULL DEFAULT '5',
          motor TEXT NOT NULL DEFAULT '',
          nro_chasis TEXT NOT NULL DEFAULT '',
          nro_motor TEXT NOT NULL DEFAULT '',
          moneda TEXT NOT NULL DEFAULT 'ARS',
          precio_compra NUMERIC(16,2),
          precio_venta NUMERIC(16,2),
          fecha_ingreso TEXT NOT NULL DEFAULT '',
          tipo_ingreso TEXT NOT NULL DEFAULT 'compra_directa',
          estado TEXT NOT NULL DEFAULT 'disponible',
          ubicacion TEXT NOT NULL DEFAULT '',
          detalles TEXT NOT NULL DEFAULT '',
          equipamiento TEXT NOT NULL DEFAULT '',
          titular_anterior JSONB NOT NULL DEFAULT '{}'::jsonb,
          venta JSONB NOT NULL DEFAULT '{}'::jsonb,
          documentacion JSONB NOT NULL DEFAULT '{}'::jsonb,
          gastos JSONB NOT NULL DEFAULT '[]'::jsonb,
          fotos JSONB NOT NULL DEFAULT '[]'::jsonb,
          creado_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS clientes (
          id TEXT PRIMARY KEY,
          nombre TEXT NOT NULL,
          dni_cuit TEXT NOT NULL DEFAULT '',
          telefono TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          localidad TEXT NOT NULL DEFAULT '',
          tipo TEXT NOT NULL DEFAULT 'interesado',
          estado TEXT NOT NULL DEFAULT 'nuevo',
          vehiculo_interes_patente TEXT NOT NULL DEFAULT '',
          presupuesto_max NUMERIC(16,2),
          moneda TEXT NOT NULL DEFAULT 'ARS',
          busca_descripcion TEXT NOT NULL DEFAULT '',
          notas TEXT NOT NULL DEFAULT '',
          creado_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS reservas (
          id TEXT PRIMARY KEY,
          numero TEXT NOT NULL,
          vehiculo_id TEXT NOT NULL DEFAULT '',
          patente TEXT NOT NULL,
          vehiculo_resumen TEXT NOT NULL DEFAULT '',
          cliente_nombre TEXT NOT NULL,
          cliente_dni TEXT NOT NULL DEFAULT '',
          cliente_telefono TEXT NOT NULL DEFAULT '',
          monto_sena NUMERIC(16,2) NOT NULL DEFAULT 0,
          moneda TEXT NOT NULL DEFAULT 'ARS',
          precio_acordado NUMERIC(16,2),
          forma_pago TEXT NOT NULL DEFAULT 'efectivo',
          fecha_reserva TEXT NOT NULL DEFAULT '',
          fecha_vencimiento TEXT NOT NULL DEFAULT '',
          estado TEXT NOT NULL DEFAULT 'activa',
          notas TEXT NOT NULL DEFAULT '',
          creado_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS caja_movimientos (
          id TEXT PRIMARY KEY,
          tipo TEXT NOT NULL CHECK (tipo IN ('ingreso', 'egreso')),
          categoria TEXT NOT NULL DEFAULT 'otro',
          concepto TEXT NOT NULL,
          monto NUMERIC(16,2) NOT NULL,
          moneda TEXT NOT NULL DEFAULT 'ARS',
          forma_pago TEXT NOT NULL DEFAULT 'efectivo',
          fecha TEXT NOT NULL DEFAULT '',
          patente TEXT NOT NULL DEFAULT '',
          comprobante TEXT NOT NULL DEFAULT '',
          notas TEXT NOT NULL DEFAULT '',
          creado_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS agenda_turnos (
          id TEXT PRIMARY KEY,
          titulo TEXT NOT NULL,
          tipo TEXT NOT NULL DEFAULT 'visita_cliente',
          fecha TEXT NOT NULL,
          hora TEXT NOT NULL DEFAULT '10:00',
          patente TEXT NOT NULL DEFAULT '',
          cliente_nombre TEXT NOT NULL DEFAULT '',
          cliente_telefono TEXT NOT NULL DEFAULT '',
          estado TEXT NOT NULL DEFAULT 'pendiente',
          notas TEXT NOT NULL DEFAULT '',
          creado_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS documentos_emitidos (
          id TEXT PRIMARY KEY,
          numero TEXT NOT NULL,
          tipo_documento TEXT NOT NULL DEFAULT 'recibo_sena',
          fecha TEXT NOT NULL DEFAULT '',
          patente TEXT NOT NULL DEFAULT '',
          vehiculo_resumen TEXT NOT NULL DEFAULT '',
          contraparte_nombre TEXT NOT NULL DEFAULT '',
          contraparte_dni TEXT NOT NULL DEFAULT '',
          monto NUMERIC(16,2) NOT NULL DEFAULT 0,
          moneda TEXT NOT NULL DEFAULT 'ARS',
          payload JSONB NOT NULL DEFAULT '{}'::jsonb,
          emitido_por TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        INSERT INTO configuracion (id) VALUES (1) ON CONFLICT (id) DO NOTHING
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

// ===== MAPPERS (PG snake_case <-> App camelCase) =====
function mapConfigRow(row) {
  return {
    tipoCambioUSD: Number(row.tipo_cambio_usd) || 1700,
    modoDolar: row.modo_dolar === 'manual' ? 'manual' : 'auto',
    fuenteDolar: row.fuente_dolar || 'blue',
    tipoPrecioDolar: row.tipo_precio_dolar || 'venta',
    dolarActualizadoAt: row.dolar_actualizado_at || '',
    agenciaNombre: row.agencia_nombre || 'AutoControl Automotores',
    agenciaDireccion: row.agencia_direccion || '',
    agenciaTelefono: row.agencia_telefono || '',
    agenciaCuit: row.agencia_cuit || '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapUserRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    passwordHash: row.password_hash,
    rol: row.rol,
    activo: Boolean(row.activo),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapVehicleRow(row) {
  return {
    id: row.id,
    patente: row.patente,
    patenteKey: row.patente_key,
    marca: row.marca,
    modelo: row.modelo,
    version: row.version || '',
    anio: Number(row.anio),
    tipo: row.tipo || 'Hatchback',
    color: row.color || '',
    kilometraje: row.kilometraje != null ? Number(row.kilometraje) : null,
    combustible: row.combustible || 'Nafta',
    transmision: row.transmision || 'Manual',
    traccion: row.traccion || 'Delantera',
    puertas: row.puertas || '5',
    motor: row.motor || '',
    nroChasis: row.nro_chasis || '',
    nroMotor: row.nro_motor || '',
    moneda: row.moneda === 'USD' ? 'USD' : 'ARS',
    precioCompra: row.precio_compra != null ? Number(row.precio_compra) : null,
    precioVenta: row.precio_venta != null ? Number(row.precio_venta) : null,
    fechaIngreso: row.fecha_ingreso || '',
    tipoIngreso: row.tipo_ingreso || 'compra_directa',
    estado: row.estado || 'disponible',
    ubicacion: row.ubicacion || '',
    detalles: row.detalles || '',
    equipamiento: row.equipamiento || '',
    titularAnterior: row.titular_anterior || {},
    venta: row.venta || {},
    documentacion: row.documentacion || {},
    gastos: Array.isArray(row.gastos) ? row.gastos : [],
    fotos: Array.isArray(row.fotos) ? row.fotos : [],
    creadoPor: row.creado_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapClientRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    dniCuit: row.dni_cuit || '',
    telefono: row.telefono || '',
    email: row.email || '',
    localidad: row.localidad || '',
    tipo: row.tipo || 'interesado',
    estado: row.estado || 'nuevo',
    vehiculoInteresPatente: row.vehiculo_interes_patente || '',
    presupuestoMax: row.presupuesto_max != null ? Number(row.presupuesto_max) : null,
    moneda: row.moneda === 'USD' ? 'USD' : 'ARS',
    buscaDescripcion: row.busca_descripcion || '',
    notas: row.notas || '',
    creadoPor: row.creado_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapReservationRow(row) {
  return {
    id: row.id,
    numero: row.numero,
    vehiculoId: row.vehiculo_id || '',
    patente: row.patente,
    vehiculoResumen: row.vehiculo_resumen || '',
    clienteNombre: row.cliente_nombre,
    clienteDni: row.cliente_dni || '',
    clienteTelefono: row.cliente_telefono || '',
    montoSena: Number(row.monto_sena) || 0,
    moneda: row.moneda === 'USD' ? 'USD' : 'ARS',
    precioAcordado: row.precio_acordado != null ? Number(row.precio_acordado) : null,
    formaPago: row.forma_pago || 'efectivo',
    fechaReserva: row.fecha_reserva || '',
    fechaVencimiento: row.fecha_vencimiento || '',
    estado: row.estado || 'activa',
    notas: row.notas || '',
    creadoPor: row.creado_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapCashflowRow(row) {
  return {
    id: row.id,
    tipo: row.tipo,
    categoria: row.categoria || 'otro',
    concepto: row.concepto,
    monto: Number(row.monto) || 0,
    moneda: row.moneda === 'USD' ? 'USD' : 'ARS',
    formaPago: row.forma_pago || 'efectivo',
    fecha: row.fecha || '',
    patente: row.patente || '',
    comprobante: row.comprobante || '',
    notas: row.notas || '',
    creadoPor: row.creado_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapAppointmentRow(row) {
  return {
    id: row.id,
    titulo: row.titulo,
    tipo: row.tipo || 'visita_cliente',
    fecha: row.fecha,
    hora: row.hora || '10:00',
    patente: row.patente || '',
    clienteNombre: row.cliente_nombre || '',
    clienteTelefono: row.cliente_telefono || '',
    estado: row.estado || 'pendiente',
    notas: row.notas || '',
    creadoPor: row.creado_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapDocumentRow(row) {
  return {
    id: row.id,
    numero: row.numero,
    tipoDocumento: row.tipo_documento || 'recibo_sena',
    fecha: row.fecha || '',
    patente: row.patente || '',
    vehiculoResumen: row.vehiculo_resumen || '',
    contraparteNombre: row.contraparte_nombre || '',
    contraparteDni: row.contraparte_dni || '',
    monto: Number(row.monto) || 0,
    moneda: row.moneda === 'USD' ? 'USD' : 'ARS',
    payload: row.payload || {},
    emitidoPor: row.emitido_por || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

// ===== UNIFIED REPOSITORY =====
export const db = {
  async ensureReady() {
    if (isNeonEnabled()) {
      await ensureNeonSchema();
    }
    // Optional env-based bootstrap admin if database has 0 users
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const users = await this.listUsers();
      if (users.length === 0) {
        await this.createUser({
          id: crypto.randomUUID(),
          nombre: process.env.ADMIN_NOMBRE || 'Administrador',
          email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
          passwordHash: hashPassword(process.env.ADMIN_PASSWORD),
          rol: 'admin',
          activo: true,
        });
      }
    }
  },

  // --- CONFIG ---
  async getConfig() {
    if (!isNeonEnabled()) return readLocalConfig();
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM configuracion WHERE id = 1`;
    return rows[0] ? mapConfigRow(rows[0]) : readLocalConfig();
  },

  async saveConfig(patch) {
    if (!isNeonEnabled()) return writeLocalConfig(patch);
    await ensureNeonSchema();
    const current = await this.getConfig();
    const next = {
      tipoCambioUSD:
        patch.tipoCambioUSD !== undefined ? Number(patch.tipoCambioUSD) : current.tipoCambioUSD,
      modoDolar: patch.modoDolar !== undefined ? patch.modoDolar : current.modoDolar,
      fuenteDolar: patch.fuenteDolar !== undefined ? patch.fuenteDolar : current.fuenteDolar,
      tipoPrecioDolar:
        patch.tipoPrecioDolar !== undefined ? patch.tipoPrecioDolar : current.tipoPrecioDolar,
      dolarActualizadoAt:
        patch.dolarActualizadoAt !== undefined
          ? String(patch.dolarActualizadoAt)
          : current.dolarActualizadoAt,
      agenciaNombre:
        patch.agenciaNombre !== undefined
          ? String(patch.agenciaNombre).trim() || current.agenciaNombre
          : current.agenciaNombre,
      agenciaDireccion:
        patch.agenciaDireccion !== undefined
          ? String(patch.agenciaDireccion).trim()
          : current.agenciaDireccion,
      agenciaTelefono:
        patch.agenciaTelefono !== undefined
          ? String(patch.agenciaTelefono).trim()
          : current.agenciaTelefono,
      agenciaCuit:
        patch.agenciaCuit !== undefined ? String(patch.agenciaCuit).trim() : current.agenciaCuit,
    };
    const sql = getSql();
    const rows = await sql`
      UPDATE configuracion SET
        tipo_cambio_usd = ${next.tipoCambioUSD},
        modo_dolar = ${next.modoDolar},
        fuente_dolar = ${next.fuenteDolar},
        tipo_precio_dolar = ${next.tipoPrecioDolar},
        dolar_actualizado_at = ${next.dolarActualizadoAt},
        agencia_nombre = ${next.agenciaNombre},
        agencia_direccion = ${next.agenciaDireccion},
        agencia_telefono = ${next.agenciaTelefono},
        agencia_cuit = ${next.agenciaCuit},
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;
    return mapConfigRow(rows[0]);
  },

  // --- USERS ---
  async listUsers() {
    if (!isNeonEnabled()) return readCollection(USUARIOS_FILE, () => []);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM usuarios ORDER BY created_at ASC`;
    return rows.map(mapUserRow);
  },

  async findUserByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!isNeonEnabled()) {
      const users = readCollection(USUARIOS_FILE, () => []);
      return users.find((u) => u.email.toLowerCase() === clean) || null;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM usuarios WHERE LOWER(email) = ${clean} LIMIT 1`;
    return rows[0] ? mapUserRow(rows[0]) : null;
  },

  async findUserById(id) {
    if (!isNeonEnabled()) {
      const users = readCollection(USUARIOS_FILE, () => []);
      return users.find((u) => u.id === id) || null;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM usuarios WHERE id = ${id} LIMIT 1`;
    return rows[0] ? mapUserRow(rows[0]) : null;
  },

  async createUser(user) {
    const now = new Date().toISOString();
    const full = {
      id: user.id || crypto.randomUUID(),
      nombre: user.nombre,
      email: user.email.toLowerCase(),
      passwordHash: user.passwordHash,
      rol: user.rol === 'admin' ? 'admin' : 'vendedor',
      activo: user.activo !== false,
      createdAt: now,
      updatedAt: now,
    };
    if (!isNeonEnabled()) {
      const list = readCollection(USUARIOS_FILE, () => []);
      list.push(full);
      writeCollection(USUARIOS_FILE, list);
      return full;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO usuarios (id, nombre, email, password_hash, rol, activo)
      VALUES (${full.id}, ${full.nombre}, ${full.email}, ${full.passwordHash}, ${full.rol}, ${full.activo})
      RETURNING *
    `;
    return mapUserRow(rows[0]);
  },

  async updateUser(id, patch) {
    if (!isNeonEnabled()) {
      const list = readCollection(USUARIOS_FILE, () => []);
      const idx = list.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      writeCollection(USUARIOS_FILE, list);
      return list[idx];
    }
    await ensureNeonSchema();
    const prev = await this.findUserById(id);
    if (!prev) return null;
    const next = { ...prev, ...patch };
    const sql = getSql();
    const rows = await sql`
      UPDATE usuarios SET
        nombre = ${next.nombre},
        email = ${next.email.toLowerCase()},
        password_hash = ${next.passwordHash},
        rol = ${next.rol},
        activo = ${Boolean(next.activo)},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapUserRow(rows[0]) : null;
  },

  async deleteUser(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(USUARIOS_FILE, () => []);
      const next = list.filter((u) => u.id !== id);
      if (next.length === list.length) return false;
      writeCollection(USUARIOS_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM usuarios WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },

  // --- VEHICLES ---
  async listVehicles() {
    if (!isNeonEnabled()) return readLocalVehicles();
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM vehiculos ORDER BY created_at DESC`;
    return rows.map(mapVehicleRow);
  },

  async getVehicleById(id) {
    if (!isNeonEnabled()) {
      return readLocalVehicles().find((v) => v.id === id) || null;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM vehiculos WHERE id = ${id} LIMIT 1`;
    return rows[0] ? mapVehicleRow(rows[0]) : null;
  },

  async findVehicleByPatenteKey(patenteKey) {
    if (!isNeonEnabled()) {
      return readLocalVehicles().find((v) => v.patenteKey === patenteKey) || null;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM vehiculos WHERE patente_key = ${patenteKey} LIMIT 1`;
    return rows[0] ? mapVehicleRow(rows[0]) : null;
  },

  async createVehicle(v, userId = null) {
    if (!isNeonEnabled()) {
      const list = readLocalVehicles();
      const item = { ...v, creadoPor: userId };
      list.unshift(item);
      writeLocalVehicles(list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO vehiculos (
        id, patente, patente_key, marca, modelo, version, anio, tipo, color, kilometraje,
        combustible, transmision, traccion, puertas, motor, nro_chasis, nro_motor,
        moneda, precio_compra, precio_venta, fecha_ingreso, tipo_ingreso, estado, ubicacion,
        detalles, equipamiento, titular_anterior, venta, documentacion, gastos, fotos, creado_por
      ) VALUES (
        ${v.id}, ${v.patente}, ${v.patenteKey}, ${v.marca}, ${v.modelo}, ${v.version}, ${v.anio},
        ${v.tipo}, ${v.color}, ${v.kilometraje}, ${v.combustible}, ${v.transmision}, ${v.traccion},
        ${v.puertas}, ${v.motor}, ${v.nroChasis}, ${v.nroMotor}, ${v.moneda}, ${v.precioCompra},
        ${v.precioVenta}, ${v.fechaIngreso}, ${v.tipoIngreso}, ${v.estado}, ${v.ubicacion},
        ${v.detalles}, ${v.equipamiento}, ${JSON.stringify(v.titularAnterior || {})}::jsonb,
        ${JSON.stringify(v.venta || {})}::jsonb, ${JSON.stringify(v.documentacion || {})}::jsonb,
        ${JSON.stringify(v.gastos || [])}::jsonb, ${JSON.stringify(v.fotos || [])}::jsonb, ${userId}
      )
      RETURNING *
    `;
    return mapVehicleRow(rows[0]);
  },

  async updateVehicle(id, v) {
    if (!isNeonEnabled()) {
      const list = readLocalVehicles();
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      list[idx] = { ...v, updatedAt: new Date().toISOString() };
      writeLocalVehicles(list);
      return list[idx];
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      UPDATE vehiculos SET
        patente = ${v.patente},
        patente_key = ${v.patenteKey},
        marca = ${v.marca},
        modelo = ${v.modelo},
        version = ${v.version},
        anio = ${v.anio},
        tipo = ${v.tipo},
        color = ${v.color},
        kilometraje = ${v.kilometraje},
        combustible = ${v.combustible},
        transmision = ${v.transmision},
        traccion = ${v.traccion},
        puertas = ${v.puertas},
        motor = ${v.motor},
        nro_chasis = ${v.nroChasis},
        nro_motor = ${v.nroMotor},
        moneda = ${v.moneda},
        precio_compra = ${v.precioCompra},
        precio_venta = ${v.precioVenta},
        fecha_ingreso = ${v.fechaIngreso},
        tipo_ingreso = ${v.tipoIngreso},
        estado = ${v.estado},
        ubicacion = ${v.ubicacion},
        detalles = ${v.detalles},
        equipamiento = ${v.equipamiento},
        titular_anterior = ${JSON.stringify(v.titularAnterior || {})}::jsonb,
        venta = ${JSON.stringify(v.venta || {})}::jsonb,
        documentacion = ${JSON.stringify(v.documentacion || {})}::jsonb,
        gastos = ${JSON.stringify(v.gastos || [])}::jsonb,
        fotos = ${JSON.stringify(v.fotos || [])}::jsonb,
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapVehicleRow(rows[0]) : null;
  },

  async deleteVehicle(id) {
    if (!isNeonEnabled()) {
      const list = readLocalVehicles();
      const idx = list.findIndex((v) => v.id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      writeLocalVehicles(list);
      return removed;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM vehiculos WHERE id = ${id} RETURNING *`;
    return rows[0] ? mapVehicleRow(rows[0]) : null;
  },

  // --- CLIENTS ---
  async listClients() {
    if (!isNeonEnabled()) return readCollection(CLIENTES_FILE, seedClientes);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM clientes ORDER BY created_at DESC`;
    return rows.map(mapClientRow);
  },

  async createClient(c, userId = null) {
    if (!isNeonEnabled()) {
      const list = readCollection(CLIENTES_FILE, seedClientes);
      const item = { ...c, creadoPor: userId };
      list.unshift(item);
      writeCollection(CLIENTES_FILE, list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO clientes (
        id, nombre, dni_cuit, telefono, email, localidad, tipo, estado,
        vehiculo_interes_patente, presupuesto_max, moneda, busca_descripcion, notas, creado_por
      ) VALUES (
        ${c.id}, ${c.nombre}, ${c.dniCuit}, ${c.telefono}, ${c.email}, ${c.localidad},
        ${c.tipo}, ${c.estado}, ${c.vehiculoInteresPatente}, ${c.presupuestoMax}, ${c.moneda},
        ${c.buscaDescripcion}, ${c.notas}, ${userId}
      )
      RETURNING *
    `;
    return mapClientRow(rows[0]);
  },

  async updateClient(id, patch) {
    if (!isNeonEnabled()) {
      const list = readCollection(CLIENTES_FILE, seedClientes);
      const idx = list.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      writeCollection(CLIENTES_FILE, list);
      return list[idx];
    }
    await ensureNeonSchema();
    const sql = getSql();
    const prevRows = await sql`SELECT * FROM clientes WHERE id = ${id} LIMIT 1`;
    if (!prevRows[0]) return null;
    const prev = mapClientRow(prevRows[0]);
    const next = { ...prev, ...patch };
    const rows = await sql`
      UPDATE clientes SET
        nombre = ${next.nombre}, dni_cuit = ${next.dniCuit}, telefono = ${next.telefono},
        email = ${next.email}, localidad = ${next.localidad}, tipo = ${next.tipo},
        estado = ${next.estado}, vehiculo_interes_patente = ${next.vehiculoInteresPatente},
        presupuesto_max = ${next.presupuestoMax}, moneda = ${next.moneda},
        busca_descripcion = ${next.buscaDescripcion}, notas = ${next.notas},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapClientRow(rows[0]) : null;
  },

  async deleteClient(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(CLIENTES_FILE, seedClientes);
      const next = list.filter((c) => c.id !== id);
      if (next.length === list.length) return false;
      writeCollection(CLIENTES_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM clientes WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },

  // --- RESERVATIONS ---
  async listReservations() {
    if (!isNeonEnabled()) return readCollection(RESERVAS_FILE, seedReservas);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM reservas ORDER BY created_at DESC`;
    return rows.map(mapReservationRow);
  },

  async createReservation(r, userId = null) {
    if (!isNeonEnabled()) {
      const list = readCollection(RESERVAS_FILE, seedReservas);
      const item = { ...r, creadoPor: userId };
      list.unshift(item);
      writeCollection(RESERVAS_FILE, list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO reservas (
        id, numero, vehiculo_id, patente, vehiculo_resumen, cliente_nombre, cliente_dni,
        cliente_telefono, monto_sena, moneda, precio_acordado, forma_pago,
        fecha_reserva, fecha_vencimiento, estado, notas, creado_por
      ) VALUES (
        ${r.id}, ${r.numero}, ${r.vehiculoId}, ${r.patente}, ${r.vehiculoResumen},
        ${r.clienteNombre}, ${r.clienteDni}, ${r.clienteTelefono}, ${r.montoSena},
        ${r.moneda}, ${r.precioAcordado}, ${r.formaPago}, ${r.fechaReserva},
        ${r.fechaVencimiento}, ${r.estado}, ${r.notas}, ${userId}
      )
      RETURNING *
    `;
    return mapReservationRow(rows[0]);
  },

  async updateReservation(id, patch) {
    if (!isNeonEnabled()) {
      const list = readCollection(RESERVAS_FILE, seedReservas);
      const idx = list.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      writeCollection(RESERVAS_FILE, list);
      return list[idx];
    }
    await ensureNeonSchema();
    const sql = getSql();
    const prevRows = await sql`SELECT * FROM reservas WHERE id = ${id} LIMIT 1`;
    if (!prevRows[0]) return null;
    const prev = mapReservationRow(prevRows[0]);
    const next = { ...prev, ...patch };
    const rows = await sql`
      UPDATE reservas SET
        vehiculo_id = ${next.vehiculoId}, patente = ${next.patente},
        vehiculo_resumen = ${next.vehiculoResumen}, cliente_nombre = ${next.clienteNombre},
        cliente_dni = ${next.clienteDni}, cliente_telefono = ${next.clienteTelefono},
        monto_sena = ${next.montoSena}, moneda = ${next.moneda},
        precio_acordado = ${next.precioAcordado}, forma_pago = ${next.formaPago},
        fecha_reserva = ${next.fechaReserva}, fecha_vencimiento = ${next.fechaVencimiento},
        estado = ${next.estado}, notas = ${next.notas}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapReservationRow(rows[0]) : null;
  },

  async deleteReservation(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(RESERVAS_FILE, seedReservas);
      const next = list.filter((r) => r.id !== id);
      if (next.length === list.length) return false;
      writeCollection(RESERVAS_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM reservas WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },

  // --- CASHFLOW ---
  async listCashflow() {
    if (!isNeonEnabled()) return readCollection(CAJA_FILE, seedCaja);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM caja_movimientos ORDER BY created_at DESC`;
    return rows.map(mapCashflowRow);
  },

  async createCashflow(m, userId = null) {
    if (!isNeonEnabled()) {
      const list = readCollection(CAJA_FILE, seedCaja);
      const item = { ...m, creadoPor: userId };
      list.unshift(item);
      writeCollection(CAJA_FILE, list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO caja_movimientos (
        id, tipo, categoria, concepto, monto, moneda, forma_pago, fecha, patente, comprobante, notas, creado_por
      ) VALUES (
        ${m.id}, ${m.tipo}, ${m.categoria}, ${m.concepto}, ${m.monto}, ${m.moneda},
        ${m.formaPago}, ${m.fecha}, ${m.patente}, ${m.comprobante}, ${m.notas}, ${userId}
      )
      RETURNING *
    `;
    return mapCashflowRow(rows[0]);
  },

  async deleteCashflow(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(CAJA_FILE, seedCaja);
      const next = list.filter((m) => m.id !== id);
      if (next.length === list.length) return false;
      writeCollection(CAJA_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM caja_movimientos WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },

  // --- AGENDA ---
  async listAppointments() {
    if (!isNeonEnabled()) return readCollection(AGENDA_FILE, seedAgenda);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM agenda_turnos ORDER BY fecha ASC, hora ASC`;
    return rows.map(mapAppointmentRow);
  },

  async createAppointment(a, userId = null) {
    if (!isNeonEnabled()) {
      const list = readCollection(AGENDA_FILE, seedAgenda);
      const item = { ...a, creadoPor: userId };
      list.unshift(item);
      writeCollection(AGENDA_FILE, list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO agenda_turnos (
        id, titulo, tipo, fecha, hora, patente, cliente_nombre, cliente_telefono, estado, notas, creado_por
      ) VALUES (
        ${a.id}, ${a.titulo}, ${a.tipo}, ${a.fecha}, ${a.hora}, ${a.patente},
        ${a.clienteNombre}, ${a.clienteTelefono}, ${a.estado}, ${a.notas}, ${userId}
      )
      RETURNING *
    `;
    return mapAppointmentRow(rows[0]);
  },

  async updateAppointment(id, patch) {
    if (!isNeonEnabled()) {
      const list = readCollection(AGENDA_FILE, seedAgenda);
      const idx = list.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      writeCollection(AGENDA_FILE, list);
      return list[idx];
    }
    await ensureNeonSchema();
    const sql = getSql();
    const prevRows = await sql`SELECT * FROM agenda_turnos WHERE id = ${id} LIMIT 1`;
    if (!prevRows[0]) return null;
    const prev = mapAppointmentRow(prevRows[0]);
    const next = { ...prev, ...patch };
    const rows = await sql`
      UPDATE agenda_turnos SET
        titulo = ${next.titulo}, tipo = ${next.tipo}, fecha = ${next.fecha}, hora = ${next.hora},
        patente = ${next.patente}, cliente_nombre = ${next.clienteNombre},
        cliente_telefono = ${next.clienteTelefono}, estado = ${next.estado}, notas = ${next.notas},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapAppointmentRow(rows[0]) : null;
  },

  async deleteAppointment(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(AGENDA_FILE, seedAgenda);
      const next = list.filter((a) => a.id !== id);
      if (next.length === list.length) return false;
      writeCollection(AGENDA_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM agenda_turnos WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },

  // --- DOCUMENTS ---
  async listDocuments() {
    if (!isNeonEnabled()) return readCollection(DOCUMENTOS_FILE, seedDocumentos);
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM documentos_emitidos ORDER BY created_at DESC`;
    return rows.map(mapDocumentRow);
  },

  async createDocument(doc, userId = null) {
    if (!isNeonEnabled()) {
      const list = readCollection(DOCUMENTOS_FILE, seedDocumentos);
      const item = { ...doc, emitidoPor: userId };
      list.unshift(item);
      writeCollection(DOCUMENTOS_FILE, list);
      return item;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO documentos_emitidos (
        id, numero, tipo_documento, fecha, patente, vehiculo_resumen,
        contraparte_nombre, contraparte_dni, monto, moneda, payload, emitido_por
      ) VALUES (
        ${doc.id}, ${doc.numero}, ${doc.tipoDocumento}, ${doc.fecha}, ${doc.patente},
        ${doc.vehiculoResumen}, ${doc.contraparteNombre}, ${doc.contraparteDni},
        ${doc.monto}, ${doc.moneda}, ${JSON.stringify(doc.payload || {})}::jsonb, ${userId}
      )
      RETURNING *
    `;
    return mapDocumentRow(rows[0]);
  },

  async deleteDocument(id) {
    if (!isNeonEnabled()) {
      const list = readCollection(DOCUMENTOS_FILE, seedDocumentos);
      const next = list.filter((d) => d.id !== id);
      if (next.length === list.length) return false;
      writeCollection(DOCUMENTOS_FILE, next);
      return true;
    }
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM documentos_emitidos WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  },
};
