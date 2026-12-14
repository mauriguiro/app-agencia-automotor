const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

let cache = {
  fetchedAt: 0,
  cotizaciones: [],
};

const ALLOWED_CASAS = ['blue', 'oficial', 'bolsa', 'contadoconliqui'];

const LABELS = {
  blue: 'Dólar Blue',
  oficial: 'Dólar Oficial',
  bolsa: 'Dólar MEP (Bolsa)',
  contadoconliqui: 'Dólar CCL',
};

function normalizeQuote(item) {
  const compra = Number(item.compra) || 0;
  const venta = Number(item.venta) || 0;
  const promedio = compra > 0 && venta > 0 ? Math.round(((compra + venta) / 2) * 100) / 100 : venta || compra;
  return {
    casa: item.casa,
    nombre: LABELS[item.casa] || item.nombre || item.casa,
    compra,
    venta,
    promedio,
    fechaActualizacion: item.fechaActualizacion || new Date().toISOString(),
  };
}

async function fetchFromDolarApi() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`DolarApi HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Formato inesperado de DolarApi');

    const map = new Map();
    for (const row of data) {
      if (ALLOWED_CASAS.includes(row.casa)) {
        map.set(row.casa, normalizeQuote(row));
      }
    }
    return ALLOWED_CASAS.map((casa) => map.get(casa)).filter(Boolean);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromBluelytics() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch('https://api.bluelytics.com.ar/v2/latest', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Bluelytics HTTP ${res.status}`);
    const data = await res.json();
    const fecha = data.last_update || new Date().toISOString();
    const list = [];
    if (data.blue) {
      list.push(
        normalizeQuote({
          casa: 'blue',
          compra: data.blue.value_buy,
          venta: data.blue.value_sell,
          fechaActualizacion: fecha,
        })
      );
    }
    if (data.oficial) {
      list.push(
        normalizeQuote({
          casa: 'oficial',
          compra: data.oficial.value_buy,
          venta: data.oficial.value_sell,
          fechaActualizacion: fecha,
        })
      );
    }
    return list;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getLiveDollarQuotes({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.cotizaciones.length > 0 && now - cache.fetchedAt < CACHE_TTL_MS) {
    return {
      online: true,
      cached: true,
      fetchedAt: new Date(cache.fetchedAt).toISOString(),
      cotizaciones: cache.cotizaciones,
    };
  }

  try {
    const cotizaciones = await fetchFromDolarApi();
    if (cotizaciones.length > 0) {
      cache = { fetchedAt: now, cotizaciones };
      return {
        online: true,
        cached: false,
        fetchedAt: new Date(now).toISOString(),
        cotizaciones,
      };
    }
  } catch {
    // try secondary provider
  }

  try {
    const cotizaciones = await fetchFromBluelytics();
    if (cotizaciones.length > 0) {
      cache = { fetchedAt: now, cotizaciones };
      return {
        online: true,
        cached: false,
        fetchedAt: new Date(now).toISOString(),
        cotizaciones,
      };
    }
  } catch {
    // offline fallback
  }

  return {
    online: false,
    cached: cache.cotizaciones.length > 0,
    fetchedAt: cache.fetchedAt ? new Date(cache.fetchedAt).toISOString() : null,
    cotizaciones: cache.cotizaciones,
  };
}

export function pickRateFromQuotes(cotizaciones, fuenteDolar = 'blue', tipoPrecioDolar = 'venta') {
  if (!Array.isArray(cotizaciones) || cotizaciones.length === 0) return null;
  const quote = cotizaciones.find((q) => q.casa === fuenteDolar) || cotizaciones[0];
  if (!quote) return null;
  const value =
    tipoPrecioDolar === 'compra'
      ? quote.compra
      : tipoPrecioDolar === 'promedio'
        ? quote.promedio
        : quote.venta;
  if (!Number.isFinite(value) || value <= 0) return null;
  return {
    rate: value,
    quote,
  };
}
