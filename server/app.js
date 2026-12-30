import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ROOT_DIR,
  UPLOADS_DIR,
  normalizePatenteKey,
  formatPatente,
  sanitizeVehicleInput,
} from './store.js';
import { getLiveDollarQuotes, pickRateFromQuotes } from './dolar.js';
import { db, isNeonEnabled } from './db.js';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  hashPassword,
  parseCookies,
  sanitizeUser,
  setSessionCookie,
  signToken,
  stripVehicleForSeller,
  verifyPassword,
  verifyToken,
} from './auth.js';
import {
  deleteAllVehiclePhotos,
  deleteStoredPhoto,
  isCloudinaryEnabled,
  savePhotoBuffer,
} from './media.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));

// Local uploads serving (when not using Cloudinary)
if (!process.env.VERCEL && fs.existsSync(UPLOADS_DIR)) {
  app.use('/uploads', express.static(UPLOADS_DIR));
} else if (!process.env.VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// Memory storage for Multer -> works both in Vercel Serverless (Cloudinary) and local PC
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 15 },
  fileFilter: (_req, file, cb) => {
    const isImageMime = Boolean(file.mimetype && file.mimetype.startsWith('image/'));
    const isImageExt = Boolean(
      file.originalname && /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp)$/i.test(file.originalname)
    );
    if (isImageMime || isImageExt) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen (JPG, PNG, WEBP, etc.)'));
    }
  },
});

// Helper to wrap async route handlers
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((err) => {
    console.error('API Error:', err);
    res.status(500).json({ error: err?.message || 'Error interno del servidor.' });
  });

// Attach current user from HttpOnly JWT cookie
async function resolveSessionUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload?.sub) return null;
  const user = await db.findUserById(payload.sub);
  if (!user || !user.activo) return null;
  return user;
}

const requireAuth = asyncHandler(async (req, res, next) => {
  await db.ensureReady();
  const user = await resolveSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Sesión requerida. Iniciá sesión para continuar.' });
  }
  req.user = user;
  next();
});

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.rol !== 'admin') {
    return res.status(403).json({
      error: 'Acceso restringido: esta función es exclusiva para el Administrador.',
    });
  }
  next();
};

// ==========================================
// HEALTH & AUTHENTICATION
// ==========================================
app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    await db.ensureReady();
    res.json({
      ok: true,
      storage: isNeonEnabled() ? 'neon-postgresql' : 'local-json',
      media: isCloudinaryEnabled() ? 'cloudinary' : 'local-fs',
    });
  })
);

app.get(
  '/api/auth/status',
  asyncHandler(async (req, res) => {
    await db.ensureReady();
    const users = await db.listUsers();
    const needsSetup = users.length === 0;
    const currentUser = needsSetup ? null : await resolveSessionUser(req);
    res.json({
      needsSetup,
      user: sanitizeUser(currentUser),
      storageMode: isNeonEnabled() ? 'neon' : 'local',
      mediaMode: isCloudinaryEnabled() ? 'cloudinary' : 'local',
    });
  })
);

// First-time Admin setup (ONLY works when 0 users exist)
app.post(
  '/api/auth/setup',
  asyncHandler(async (req, res) => {
    await db.ensureReady();
    const users = await db.listUsers();
    if (users.length > 0) {
      return res.status(403).json({
        error: 'El sistema ya tiene un Administrador configurado. Iniciá sesión normalmente.',
      });
    }
    const nombre = String(req.body?.nombre || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const agenciaNombre = String(req.body?.agenciaNombre || '').trim();

    if (!nombre || !email || password.length < 6) {
      return res.status(400).json({
        error: 'Completá nombre, email válido y una contraseña de al menos 6 caracteres.',
      });
    }

    const admin = await db.createUser({
      nombre,
      email,
      passwordHash: hashPassword(password),
      rol: 'admin',
      activo: true,
    });

    if (agenciaNombre) {
      await db.saveConfig({ agenciaNombre });
    }

    const token = signToken({ sub: admin.id, rol: admin.rol, email: admin.email });
    setSessionCookie(res, token);
    res.status(201).json({ user: sanitizeUser(admin) });
  })
);

app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    await db.ensureReady();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Ingresá tu email y contraseña.' });
    }
    const user = await db.findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Email o contraseña incorrectos.' });
    }
    if (!user.activo) {
      return res.status(403).json({
        error: 'Tu cuenta está desactivada. Consultá con el Administrador de la agencia.',
      });
    }

    const token = signToken({ sub: user.id, rol: user.rol, email: user.email });
    setSessionCookie(res, token);
    res.json({ user: sanitizeUser(user) });
  })
);

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ==========================================
// GESTIÓN DE USUARIOS (SOLO ADMIN)
// ==========================================
app.get(
  '/api/usuarios',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const users = await db.listUsers();
    res.json(users.map(sanitizeUser));
  })
);

app.post(
  '/api/usuarios',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const nombre = String(req.body?.nombre || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const rol = req.body?.rol === 'admin' ? 'admin' : 'vendedor';

    if (!nombre || !email || password.length < 6) {
      return res.status(400).json({
        error: 'Nombre, email y contraseña (mínimo 6 caracteres) son obligatorios.',
      });
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Ya existe un usuario con ese email.' });
    }

    const created = await db.createUser({
      nombre,
      email,
      passwordHash: hashPassword(password),
      rol,
      activo: true,
    });
    res.status(201).json(sanitizeUser(created));
  })
);

app.put(
  '/api/usuarios/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const target = await db.findUserById(req.params.id);
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const patch = {};
    if (req.body?.nombre !== undefined) patch.nombre = String(req.body.nombre).trim() || target.nombre;
    if (req.body?.rol !== undefined) {
      const nextRol = req.body.rol === 'admin' ? 'admin' : 'vendedor';
      if (target.id === req.user.id && nextRol !== 'admin') {
        return res.status(400).json({ error: 'No podés quitarte tu propio rol de Administrador.' });
      }
      patch.rol = nextRol;
    }
    if (req.body?.activo !== undefined) {
      if (target.id === req.user.id && !req.body.activo) {
        return res.status(400).json({ error: 'No podés desactivar tu propia cuenta.' });
      }
      patch.activo = Boolean(req.body.activo);
    }
    if (req.body?.password && String(req.body.password).length > 0) {
      if (String(req.body.password).length < 6) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
      }
      patch.passwordHash = hashPassword(String(req.body.password));
    }

    const updated = await db.updateUser(req.params.id, patch);
    res.json(sanitizeUser(updated));
  })
);

app.delete(
  '/api/usuarios/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'No podés eliminar tu propia cuenta de Administrador.' });
    }
    const ok = await db.deleteUser(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// ==========================================
// CONFIG & LIVE DOLLAR
// ==========================================
app.get(
  '/api/config',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json(await db.getConfig());
  })
);

app.put(
  '/api/config',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = { ...(req.body || {}) };
    if (body.tipoCambioUSD !== undefined) {
      const rate = Number(body.tipoCambioUSD);
      if (!Number.isFinite(rate) || rate <= 0) {
        return res.status(400).json({ error: 'Ingresá una cotización válida mayor a 0.' });
      }
    }
    let saved = await db.saveConfig(body);
    if (saved.modoDolar === 'auto') {
      const live = await getLiveDollarQuotes({ force: false });
      const picked = pickRateFromQuotes(live.cotizaciones, saved.fuenteDolar, saved.tipoPrecioDolar);
      if (picked) {
        saved = await db.saveConfig({
          tipoCambioUSD: picked.rate,
          dolarActualizadoAt: picked.quote.fechaActualizacion || live.fetchedAt || new Date().toISOString(),
        });
      }
    }
    res.json(saved);
  })
);

app.get(
  '/api/dolar/live',
  requireAuth,
  asyncHandler(async (req, res) => {
    const force = req.query.force === 'true' || req.query.force === '1';
    const live = await getLiveDollarQuotes({ force });
    let config = await db.getConfig();

    if (config.modoDolar === 'auto' && live.cotizaciones.length > 0) {
      const picked = pickRateFromQuotes(live.cotizaciones, config.fuenteDolar, config.tipoPrecioDolar);
      if (picked) {
        const nextTs = picked.quote.fechaActualizacion || live.fetchedAt || new Date().toISOString();
        if (picked.rate !== config.tipoCambioUSD || nextTs !== config.dolarActualizadoAt) {
          config = await db.saveConfig({
            tipoCambioUSD: picked.rate,
            dolarActualizadoAt: nextTs,
          });
        }
      }
    }

    res.json({
      online: live.online,
      cached: live.cached,
      fetchedAt: live.fetchedAt,
      cotizaciones: live.cotizaciones,
      config,
    });
  })
);

app.get(
  '/api/backup/export',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const [config, vehiculos, clientes, reservas, caja, agenda, documentos] = await Promise.all([
      db.getConfig(),
      db.listVehicles(),
      db.listClients(),
      db.listReservations(),
      db.listCashflow(),
      db.listAppointments(),
      db.listDocuments(),
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="respaldo-agencia-${stamp}.json"`);
    res.json({
      exportedAt: new Date().toISOString(),
      config,
      total: vehiculos.length,
      vehiculos,
      clientes,
      reservas,
      caja,
      agenda,
      documentos,
    });
  })
);

// ==========================================
// MÓDULO: STOCK DE VEHÍCULOS
// ==========================================
app.get(
  '/api/vehiculos',
  requireAuth,
  asyncHandler(async (req, res) => {
    const vehicles = await db.listVehicles();
    if (req.user.rol !== 'admin') {
      return res.json(vehicles.map(stripVehicleForSeller));
    }
    res.json(vehicles);
  })
);

app.post(
  '/api/vehiculos',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const patenteKey = normalizePatenteKey(req.body?.patente);
    if (!patenteKey) return res.status(400).json({ error: 'La patente es obligatoria.' });
    if (!req.body?.marca?.trim() || !req.body?.modelo?.trim()) {
      return res.status(400).json({ error: 'La marca y el modelo son obligatorios.' });
    }
    const duplicate = await db.findVehicleByPatenteKey(patenteKey);
    if (duplicate) {
      return res.status(409).json({
        error: `Ya existe un vehículo registrado con la patente ${duplicate.patente}.`,
      });
    }
    const sanitized = sanitizeVehicleInput(req.body);
    const created = await db.createVehicle(sanitized, req.user.id);
    res.status(201).json(created);
  })
);

app.put(
  '/api/vehiculos/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const existing = await db.getVehicleById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Vehículo no encontrado.' });

    const newPatenteKey = normalizePatenteKey(req.body?.patente ?? existing.patente);
    if (!newPatenteKey) return res.status(400).json({ error: 'La patente es obligatoria.' });
    const duplicate = await db.findVehicleByPatenteKey(newPatenteKey);
    if (duplicate && duplicate.id !== req.params.id) {
      return res.status(409).json({
        error: `Ya existe otro vehículo con la patente ${duplicate.patente}.`,
      });
    }

    const sanitized = sanitizeVehicleInput(req.body, existing);
    const updated = await db.updateVehicle(req.params.id, sanitized);
    res.json(updated);
  })
);

app.patch(
  '/api/vehiculos/:id/estado',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.getVehicleById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Vehículo no encontrado.' });
    const allowed = ['disponible', 'preparacion', 'reservado', 'vendido'];
    if (!allowed.includes(req.body?.estado)) {
      return res.status(400).json({ error: 'Estado inválido.' });
    }
    const updated = await db.updateVehicle(req.params.id, {
      ...existing,
      estado: req.body.estado,
      venta: req.body.venta ? { ...existing.venta, ...req.body.venta } : existing.venta,
    });
    res.json(req.user.rol === 'admin' ? updated : stripVehicleForSeller(updated));
  })
);

app.delete(
  '/api/vehiculos/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const removed = await db.deleteVehicle(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Vehículo no encontrado.' });
    await deleteAllVehiclePhotos(removed.id, removed.fotos || []);
    res.json({ ok: true, id: removed.id });
  })
);

// Upload photos (allowed for both admin and vendedor!)
app.post('/api/vehiculos/:id/fotos', requireAuth, (req, res) => {
  upload.array('fotos', 15)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Error al subir imágenes.' });
    }
    try {
      const existing = await db.getVehicleById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Vehículo no encontrado.' });
      const files = req.files || [];
      if (!files.length) return res.status(400).json({ error: 'No se recibieron imágenes.' });

      const hadCover = (existing.fotos || []).some((f) => f.isCover);
      const uploaded = [];
      for (let i = 0; i < files.length; i++) {
        const saved = await savePhotoBuffer(existing.id, files[i]);
        uploaded.push({ ...saved, isCover: !hadCover && i === 0 });
      }

      const updated = await db.updateVehicle(existing.id, {
        ...existing,
        fotos: [...(existing.fotos || []), ...uploaded],
      });
      res.status(201).json(req.user.rol === 'admin' ? updated : stripVehicleForSeller(updated));
    } catch (e) {
      console.error('Upload error:', e);
      res.status(500).json({ error: e?.message || 'Error al guardar las fotos.' });
    }
  });
});

app.patch(
  '/api/vehiculos/:id/fotos/:photoId/portada',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.getVehicleById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Vehículo no encontrado.' });
    const hasPhoto = (existing.fotos || []).some((f) => f.id === req.params.photoId);
    if (!hasPhoto) return res.status(404).json({ error: 'Foto no encontrada.' });

    const nextFotos = existing.fotos.map((f) => ({ ...f, isCover: f.id === req.params.photoId }));
    const updated = await db.updateVehicle(existing.id, { ...existing, fotos: nextFotos });
    res.json(req.user.rol === 'admin' ? updated : stripVehicleForSeller(updated));
  })
);

app.delete(
  '/api/vehiculos/:id/fotos/:photoId',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const existing = await db.getVehicleById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Vehículo no encontrado.' });
    const photo = (existing.fotos || []).find((f) => f.id === req.params.photoId);
    if (!photo) return res.status(404).json({ error: 'Foto no encontrada.' });

    const nextFotos = existing.fotos.filter((f) => f.id !== req.params.photoId);
    if (photo.isCover && nextFotos.length > 0) nextFotos[0].isCover = true;

    await deleteStoredPhoto(existing.id, photo);
    const updated = await db.updateVehicle(existing.id, { ...existing, fotos: nextFotos });
    res.json(updated);
  })
);

// ==========================================
// MÓDULO: CLIENTES / INTERESADOS
// ==========================================
app.get(
  '/api/clientes',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json(await db.listClients());
  })
);

app.post(
  '/api/clientes',
  requireAuth,
  asyncHandler(async (req, res) => {
    const nombre = String(req.body?.nombre || '').trim();
    if (!nombre) return res.status(400).json({ error: 'El nombre del cliente es obligatorio.' });
    const now = new Date().toISOString();
    const created = await db.createClient(
      {
        id: crypto.randomUUID(),
        nombre,
        dniCuit: String(req.body?.dniCuit || '').trim(),
        telefono: String(req.body?.telefono || '').trim(),
        email: String(req.body?.email || '').trim(),
        localidad: String(req.body?.localidad || '').trim(),
        tipo: req.body?.tipo || 'interesado',
        estado: req.body?.estado || 'nuevo',
        vehiculoInteresPatente: req.body?.vehiculoInteresPatente
          ? formatPatente(req.body.vehiculoInteresPatente)
          : '',
        presupuestoMax:
          req.body?.presupuestoMax !== '' && req.body?.presupuestoMax != null
            ? Number(req.body.presupuestoMax)
            : null,
        moneda: req.body?.moneda === 'USD' ? 'USD' : 'ARS',
        buscaDescripcion: String(req.body?.buscaDescripcion || '').trim(),
        notas: String(req.body?.notas || '').trim(),
        createdAt: now,
        updatedAt: now,
      },
      req.user.id
    );
    res.status(201).json(created);
  })
);

app.put(
  '/api/clientes/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = {};
    if (req.body?.nombre !== undefined) patch.nombre = String(req.body.nombre).trim();
    if (req.body?.dniCuit !== undefined) patch.dniCuit = String(req.body.dniCuit).trim();
    if (req.body?.telefono !== undefined) patch.telefono = String(req.body.telefono).trim();
    if (req.body?.email !== undefined) patch.email = String(req.body.email).trim();
    if (req.body?.localidad !== undefined) patch.localidad = String(req.body.localidad).trim();
    if (req.body?.tipo !== undefined) patch.tipo = req.body.tipo;
    if (req.body?.estado !== undefined) patch.estado = req.body.estado;
    if (req.body?.vehiculoInteresPatente !== undefined) {
      patch.vehiculoInteresPatente = req.body.vehiculoInteresPatente
        ? formatPatente(req.body.vehiculoInteresPatente)
        : '';
    }
    if (req.body?.presupuestoMax !== undefined) {
      patch.presupuestoMax =
        req.body.presupuestoMax === '' || req.body.presupuestoMax === null
          ? null
          : Number(req.body.presupuestoMax);
    }
    if (req.body?.moneda !== undefined) patch.moneda = req.body.moneda === 'USD' ? 'USD' : 'ARS';
    if (req.body?.buscaDescripcion !== undefined) {
      patch.buscaDescripcion = String(req.body.buscaDescripcion).trim();
    }
    if (req.body?.notas !== undefined) patch.notas = String(req.body.notas).trim();

    const updated = await db.updateClient(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Cliente no encontrado.' });
    res.json(updated);
  })
);

app.delete(
  '/api/clientes/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteClient(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Cliente no encontrado.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// ==========================================
// MÓDULO: SEÑAS Y RESERVAS
// ==========================================
app.get(
  '/api/reservas',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json(await db.listReservations());
  })
);

app.post(
  '/api/reservas',
  requireAuth,
  asyncHandler(async (req, res) => {
    const clienteNombre = String(req.body?.clienteNombre || '').trim();
    const patente = req.body?.patente ? formatPatente(req.body.patente) : '';
    if (!clienteNombre || !patente) {
      return res.status(400).json({ error: 'El cliente y la patente del vehículo son obligatorios.' });
    }
    const existingList = await db.listReservations();
    const now = new Date().toISOString();
    const nextNum = String(existingList.length + 1).padStart(4, '0');
    const created = await db.createReservation(
      {
        id: crypto.randomUUID(),
        numero: `RES-${nextNum}`,
        vehiculoId: String(req.body?.vehiculoId || ''),
        patente,
        vehiculoResumen: String(req.body?.vehiculoResumen || '').trim(),
        clienteNombre,
        clienteDni: String(req.body?.clienteDni || '').trim(),
        clienteTelefono: String(req.body?.clienteTelefono || '').trim(),
        montoSena: Number(req.body?.montoSena) || 0,
        moneda: req.body?.moneda === 'USD' ? 'USD' : 'ARS',
        precioAcordado:
          req.body?.precioAcordado !== '' && req.body?.precioAcordado != null
            ? Number(req.body.precioAcordado)
            : null,
        formaPago: req.body?.formaPago || 'efectivo',
        fechaReserva: req.body?.fechaReserva || now.slice(0, 10),
        fechaVencimiento: String(req.body?.fechaVencimiento || ''),
        estado: req.body?.estado || 'activa',
        notas: String(req.body?.notas || '').trim(),
        createdAt: now,
        updatedAt: now,
      },
      req.user.id
    );

    if (req.body?.marcarVehiculoReservado && created.estado === 'activa') {
      const targetVehicle =
        (created.vehiculoId && (await db.getVehicleById(created.vehiculoId))) ||
        (await db.findVehicleByPatenteKey(normalizePatenteKey(created.patente)));
      if (targetVehicle && targetVehicle.estado !== 'vendido') {
        await db.updateVehicle(targetVehicle.id, {
          ...targetVehicle,
          estado: 'reservado',
          venta: {
            ...targetVehicle.venta,
            compradorNombre: created.clienteNombre,
            compradorDni: created.clienteDni,
            compradorTelefono: created.clienteTelefono,
            fechaVenta: created.fechaReserva,
            precioFinal: created.precioAcordado ?? targetVehicle.venta?.precioFinal ?? null,
          },
        });
      }
    }

    if (req.body?.registrarEnCaja && created.montoSena > 0) {
      await db.createCashflow(
        {
          id: crypto.randomUUID(),
          tipo: 'ingreso',
          categoria: 'sena',
          concepto: `Seña ${created.numero} · ${created.patente} (${created.clienteNombre})`,
          monto: created.montoSena,
          moneda: created.moneda,
          formaPago: created.formaPago,
          fecha: created.fechaReserva,
          patente: created.patente,
          comprobante: created.numero,
          notas: created.notas || 'Registrado automáticamente desde Señas y Reservas',
          createdAt: now,
        },
        req.user.id
      );
    }

    res.status(201).json(created);
  })
);

app.put(
  '/api/reservas/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = {};
    for (const key of [
      'vehiculoId',
      'vehiculoResumen',
      'clienteNombre',
      'clienteDni',
      'clienteTelefono',
      'formaPago',
      'fechaReserva',
      'fechaVencimiento',
      'estado',
      'notas',
    ]) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key];
    }
    if (req.body?.patente !== undefined) patch.patente = formatPatente(req.body.patente);
    if (req.body?.montoSena !== undefined) patch.montoSena = Number(req.body.montoSena) || 0;
    if (req.body?.moneda !== undefined) patch.moneda = req.body.moneda === 'USD' ? 'USD' : 'ARS';
    if (req.body?.precioAcordado !== undefined) {
      patch.precioAcordado =
        req.body.precioAcordado === '' || req.body.precioAcordado === null
          ? null
          : Number(req.body.precioAcordado);
    }

    const updated = await db.updateReservation(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Reserva no encontrada.' });

    if (req.body?.sincronizarVehiculo) {
      const targetVehicle =
        (updated.vehiculoId && (await db.getVehicleById(updated.vehiculoId))) ||
        (await db.findVehicleByPatenteKey(normalizePatenteKey(updated.patente)));
      if (targetVehicle) {
        const nextVehicle = { ...targetVehicle };
        if (updated.estado === 'concretada') {
          nextVehicle.estado = 'vendido';
          nextVehicle.venta = {
            ...targetVehicle.venta,
            compradorNombre: updated.clienteNombre,
            compradorDni: updated.clienteDni,
            compradorTelefono: updated.clienteTelefono,
            fechaVenta: new Date().toISOString().slice(0, 10),
            precioFinal: updated.precioAcordado ?? targetVehicle.precioVenta,
          };
        } else if (updated.estado === 'cancelada' || updated.estado === 'vencida') {
          if (nextVehicle.estado === 'reservado') nextVehicle.estado = 'disponible';
        } else if (updated.estado === 'activa') {
          nextVehicle.estado = 'reservado';
        }
        await db.updateVehicle(targetVehicle.id, nextVehicle);
      }
    }

    res.json(updated);
  })
);

app.delete(
  '/api/reservas/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteReservation(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Reserva no encontrada.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// ==========================================
// MÓDULO: CAJA Y GASTOS (SOLO ADMIN)
// ==========================================
app.get(
  '/api/caja',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.json(await db.listCashflow());
  })
);

app.post(
  '/api/caja',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const concepto = String(req.body?.concepto || '').trim();
    const monto = Number(req.body?.monto);
    if (!concepto || !Number.isFinite(monto) || monto <= 0) {
      return res.status(400).json({ error: 'Concepto y monto mayor a 0 son obligatorios.' });
    }
    const now = new Date().toISOString();
    const created = await db.createCashflow(
      {
        id: crypto.randomUUID(),
        tipo: req.body?.tipo === 'ingreso' ? 'ingreso' : 'egreso',
        categoria: req.body?.categoria || 'otro',
        concepto,
        monto,
        moneda: req.body?.moneda === 'USD' ? 'USD' : 'ARS',
        formaPago: req.body?.formaPago || 'efectivo',
        fecha: req.body?.fecha || now.slice(0, 10),
        patente: req.body?.patente ? formatPatente(req.body.patente) : '',
        comprobante: String(req.body?.comprobante || '').trim(),
        notas: String(req.body?.notas || '').trim(),
        createdAt: now,
      },
      req.user.id
    );
    res.status(201).json(created);
  })
);

app.delete(
  '/api/caja/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteCashflow(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Movimiento no encontrado.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// ==========================================
// MÓDULO: AGENDA / TURNOS
// ==========================================
app.get(
  '/api/agenda',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json(await db.listAppointments());
  })
);

app.post(
  '/api/agenda',
  requireAuth,
  asyncHandler(async (req, res) => {
    const titulo = String(req.body?.titulo || '').trim();
    const fecha = String(req.body?.fecha || '').trim();
    if (!titulo || !fecha) {
      return res.status(400).json({ error: 'El título y la fecha son obligatorios.' });
    }
    const now = new Date().toISOString();
    const created = await db.createAppointment(
      {
        id: crypto.randomUUID(),
        titulo,
        tipo: req.body?.tipo || 'visita_cliente',
        fecha,
        hora: String(req.body?.hora || '10:00'),
        patente: req.body?.patente ? formatPatente(req.body.patente) : '',
        clienteNombre: String(req.body?.clienteNombre || '').trim(),
        clienteTelefono: String(req.body?.clienteTelefono || '').trim(),
        estado: req.body?.estado || 'pendiente',
        notas: String(req.body?.notas || '').trim(),
        createdAt: now,
        updatedAt: now,
      },
      req.user.id
    );
    res.status(201).json(created);
  })
);

app.put(
  '/api/agenda/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = {};
    for (const key of ['titulo', 'tipo', 'fecha', 'hora', 'clienteNombre', 'clienteTelefono', 'estado', 'notas']) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key];
    }
    if (req.body?.patente !== undefined) {
      patch.patente = req.body.patente ? formatPatente(req.body.patente) : '';
    }
    const updated = await db.updateAppointment(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Turno no encontrado.' });
    res.json(updated);
  })
);

app.delete(
  '/api/agenda/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteAppointment(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Turno no encontrado.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// ==========================================
// MÓDULO: BOLETOS Y RECIBOS
// ==========================================
app.get(
  '/api/documentos',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json(await db.listDocuments());
  })
);

app.post(
  '/api/documentos',
  requireAuth,
  asyncHandler(async (req, res) => {
    const list = await db.listDocuments();
    const now = new Date().toISOString();
    const tipoDocumento = req.body?.tipoDocumento || 'recibo_sena';
    const prefix =
      tipoDocumento === 'boleto' ? 'BOL' : tipoDocumento === 'recibo_pago' ? 'PAG' : 'SEN';
    const count = list.filter((d) => d.tipoDocumento === tipoDocumento).length + 1;
    const numero = `${prefix}-${String(count).padStart(4, '0')}`;
    const created = await db.createDocument(
      {
        id: crypto.randomUUID(),
        numero,
        tipoDocumento,
        fecha: req.body?.fecha || now.slice(0, 10),
        patente: req.body?.patente ? formatPatente(req.body.patente) : '',
        vehiculoResumen: String(req.body?.vehiculoResumen || '').trim(),
        contraparteNombre: String(req.body?.contraparteNombre || '').trim(),
        contraparteDni: String(req.body?.contraparteDni || '').trim(),
        monto: Number(req.body?.monto) || 0,
        moneda: req.body?.moneda === 'USD' ? 'USD' : 'ARS',
        payload: req.body?.payload || {},
        createdAt: now,
      },
      req.user.id
    );
    res.status(201).json(created);
  })
);

app.delete(
  '/api/documentos/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ok = await db.deleteDocument(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Documento no encontrado.' });
    res.json({ ok: true, id: req.params.id });
  })
);

// Serve built frontend locally when dist/ exists (Vercel handles static assets via outputDirectory)
const distDir = path.join(ROOT_DIR, 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

export default app;
