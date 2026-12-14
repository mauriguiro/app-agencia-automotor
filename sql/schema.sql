-- ==============================================================
-- AutoControl Agencia Automotor - Esquema PostgreSQL (Neon)
-- Nota: El servidor ejecuta este esquema automáticamente al
-- iniciar si las tablas todavía no existen.
-- ==============================================================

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
);

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin', 'vendedor')),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
);

CREATE INDEX IF NOT EXISTS idx_vehiculos_marca ON vehiculos (LOWER(marca));
CREATE INDEX IF NOT EXISTS idx_vehiculos_anio ON vehiculos (anio);
CREATE INDEX IF NOT EXISTS idx_vehiculos_estado ON vehiculos (estado);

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
);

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
);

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
);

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
);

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
);
