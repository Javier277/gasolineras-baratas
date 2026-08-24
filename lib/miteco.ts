/**
 * Capa de datos del Geoportal de Gasolineras (MITECO).
 * API pública, sin autenticación. Todos los gotchas del formato
 * se resuelven aquí para que el resto de la app trabaje con datos limpios.
 */

const BASE =
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes";

/** Los precios oficiales se refrescan cada ~30 min. */
export const TTL_MS = 30 * 60 * 1000;

const TIMEOUT_MS = 12_000;

// ---------------------------------------------------------------------------
// Productos
// ---------------------------------------------------------------------------

export type IdProducto = "1" | "3" | "4" | "5" | "17";

export type Producto = {
  id: IdProducto;
  nombre: string;
  corto: string;
  /**
   * Nombre del campo en el endpoint SIN filtro de producto (dataset completo).
   * El endpoint que usamos devuelve "PrecioProducto", pero normalizar()
   * acepta ambas formas por robustez.
   */
  campo: string;
};

export const PRODUCTOS: Producto[] = [
  { id: "1", nombre: "Gasolina 95 E5", corto: "G95", campo: "Precio Gasolina 95 E5" },
  { id: "3", nombre: "Gasolina 98 E5", corto: "G98", campo: "Precio Gasolina 98 E5" },
  { id: "4", nombre: "Gasóleo A", corto: "Diésel", campo: "Precio Gasoleo A" },
  { id: "5", nombre: "Gasóleo Premium", corto: "Diésel+", campo: "Precio Gasoleo Premium" },
  { id: "17", nombre: "GLP", corto: "GLP", campo: "Precio Gases licuados del petróleo" },
];

export function getProducto(id: string): Producto | undefined {
  return PRODUCTOS.find((p) => p.id === id);
}

// ---------------------------------------------------------------------------
// Tipos crudos (tal cual llegan de la API)
// ---------------------------------------------------------------------------

/**
 * Registro crudo. OJO: nombres con espacios, acentos y puntos.
 * Todos los valores son string; los numéricos usan COMA decimal.
 * Un combustible no disponible llega como string VACÍO "", nunca null.
 */
export type EstacionCruda = {
  "C.P.": string;
  "Dirección": string;
  "Horario": string;
  "Latitud": string;
  "Localidad": string;
  "Longitud (WGS84)": string;
  "Margen": string;
  "Municipio": string;
  "Provincia": string;
  "Rótulo": string;
  "Tipo Venta": string;
  "Remisión": string;
  "IDEESS": string;
  "IDMunicipio": string;
  "IDProvincia": string;
  "IDCCAA": string;
  /** Solo en el endpoint FiltroProvinciaProducto. */
  PrecioProducto?: string;
  /** Campos del dataset completo: "Precio Gasolina 95 E5", etc. */
  [campoPrecio: string]: string | undefined;
};

export type RespuestaCruda = {
  Fecha: string;
  ListaEESSPrecio: EstacionCruda[];
  Nota?: string;
  ResultadoConsulta?: string;
};

// ---------------------------------------------------------------------------
// Tipo normalizado
// ---------------------------------------------------------------------------

export type Estacion = {
  id: string;
  rotulo: string;
  direccion: string;
  cp: string;
  localidad: string;
  municipio: string;
  provincia: string;
  idProvincia: string;
  horario: string;
  lat: number;
  lon: number;
  /** €/litro. Siempre > 0: los registros sin precio se descartan. */
  precio: number;
  /** "D" derecha, "I" izquierda, "N" no aplica. */
  margen: string;
  /** "P" público, "R" restringido a socios/cooperativa. */
  tipoVenta: string;
};

export type ResultadoProvincia = {
  fecha: string;
  estaciones: Estacion[];
  /** true si servimos una copia caducada porque la API falló. */
  desdeCacheObsoleta: boolean;
};

// ---------------------------------------------------------------------------
// Parseo
// ---------------------------------------------------------------------------

/**
 * "1,599" -> 1.599 | "" -> null | "-3,481639" -> -3.481639
 * Devuelve null ante cualquier valor no utilizable para que el llamante
 * pueda descartar el registro en lugar de calcular con un 0 fantasma.
 */
export function parseNumeroEs(valor: string | undefined | null): number | null {
  if (valor == null) return null;
  const limpio = valor.trim();
  if (limpio === "") return null;
  const n = Number(limpio.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** "24/08/2026 11:32:40" -> Date. La API usa formato español, no ISO. */
export function parseFechaEs(fecha: string): Date | null {
  const m = fecha
    .trim()
    .match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [, d, mes, a, h, min, s] = m;
  return new Date(+a, +mes - 1, +d, +h, +min, +s);
}

function limpiarTexto(valor: string | undefined): string {
  return (valor ?? "").trim();
}

/**
 * Bounding box generoso de España (incluye Canarias y Baleares).
 * Hay estaciones reales con Latitud/Longitud "0,000000": parsean como 0
 * sin error, pero son basura geográfica (Null Island). Si no se filtran,
 * ensucian el cálculo de distancias.
 */
function coordenadaValida(lat: number, lon: number): boolean {
  if (lat === 0 && lon === 0) return false;
  return lat >= 27 && lat <= 44 && lon >= -19 && lon <= 5;
}

/**
 * Convierte un registro crudo en `Estacion`.
 * Devuelve null si falta el precio del producto pedido o las coordenadas:
 * esos registros DEBEN descartarse antes de calcular mínimos o medias.
 */
export function normalizar(
  cruda: EstacionCruda,
  producto: Producto,
): Estacion | null {
  // El endpoint filtrado usa "PrecioProducto"; el dataset completo usa
  // el campo con nombre largo. Aceptamos ambos.
  const precio =
    parseNumeroEs(cruda.PrecioProducto) ?? parseNumeroEs(cruda[producto.campo]);
  if (precio === null || precio <= 0) return null;

  const lat = parseNumeroEs(cruda["Latitud"]);
  const lon = parseNumeroEs(cruda["Longitud (WGS84)"]);
  if (lat === null || lon === null || !coordenadaValida(lat, lon)) return null;

  return {
    id: limpiarTexto(cruda["IDEESS"]),
    rotulo: limpiarTexto(cruda["Rótulo"]) || "Sin rótulo",
    direccion: limpiarTexto(cruda["Dirección"]),
    cp: limpiarTexto(cruda["C.P."]),
    localidad: limpiarTexto(cruda["Localidad"]),
    municipio: limpiarTexto(cruda["Municipio"]),
    provincia: limpiarTexto(cruda["Provincia"]),
    idProvincia: limpiarTexto(cruda["IDProvincia"]),
    horario: limpiarTexto(cruda["Horario"]),
    lat,
    lon,
    precio,
    margen: limpiarTexto(cruda["Margen"]),
    tipoVenta: limpiarTexto(cruda["Tipo Venta"]),
  };
}

// ---------------------------------------------------------------------------
// Códigos postales y provincias
// ---------------------------------------------------------------------------

/**
 * Los 2 primeros dígitos de un CP español son el código INE de provincia,
 * que coincide exactamente con el IDProvincia de la API ("28015" -> "28").
 * Rango válido: 01..52. Nunca descargamos el dataset nacional completo.
 */
export function provinciaDesdeCP(cp: string): string | null {
  const limpio = cp.trim();
  if (!/^\d{5}$/.test(limpio)) return null;
  const prefijo = limpio.slice(0, 2);
  const n = Number(prefijo);
  if (n < 1 || n > 52) return null;
  return prefijo;
}

// ---------------------------------------------------------------------------
// Distancia
// ---------------------------------------------------------------------------

const R_TIERRA_KM = 6371;

export function haversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R_TIERRA_KM * Math.asin(Math.sqrt(a));
}

// ---------------------------------------------------------------------------
// Fetch con caché
// ---------------------------------------------------------------------------

type EntradaCache = { datos: ResultadoProvincia; expira: number };

/**
 * Caché en memoria por instancia serverless. No se comparte entre
 * instancias, pero evita machacar la API y sirve de red de seguridad:
 * si la API cae devolvemos la última copia buena aunque haya caducado.
 */
const cache = new Map<string, EntradaCache>();

const HEADERS = {
  // La API rechaza puntualmente clientes sin User-Agent de navegador.
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "es-ES,es;q=0.9",
};

async function pedirJson(url: string): Promise<RespuestaCruda> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`MITECO respondió ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as RespuestaCruda;
  if (!json || !Array.isArray(json.ListaEESSPrecio)) {
    throw new Error("MITECO devolvió una respuesta con forma inesperada");
  }
  return json;
}

/**
 * Descarga y normaliza las estaciones de una provincia para un producto.
 * Caché de 30 min. Reintenta una vez y, si todo falla, cae a la última
 * copia en caché aunque esté caducada.
 */
export async function fetchProvincia(
  idProvincia: string,
  idProducto: string,
): Promise<ResultadoProvincia> {
  const producto = getProducto(idProducto);
  if (!producto) throw new Error(`Producto no soportado: ${idProducto}`);
  if (!/^\d{1,2}$/.test(idProvincia)) {
    throw new Error(`IDProvincia inválido: ${idProvincia}`);
  }
  // La API acepta "5" y "05", pero normalizamos la clave de caché.
  const prov = idProvincia.padStart(2, "0");
  const clave = `${prov}:${producto.id}`;

  const enCache = cache.get(clave);
  if (enCache && enCache.expira > Date.now()) return enCache.datos;

  const url = `${BASE}/EstacionesTerrestres/FiltroProvinciaProducto/${prov}/${producto.id}`;

  let ultimoError: unknown;
  for (let intento = 0; intento < 2; intento++) {
    try {
      const json = await pedirJson(url);
      const estaciones = json.ListaEESSPrecio.map((c) =>
        normalizar(c, producto),
      ).filter((e): e is Estacion => e !== null);
      const datos: ResultadoProvincia = {
        fecha: json.Fecha,
        estaciones,
        desdeCacheObsoleta: false,
      };
      cache.set(clave, { datos, expira: Date.now() + TTL_MS });
      return datos;
    } catch (err) {
      ultimoError = err;
    }
  }

  if (enCache) {
    return { ...enCache.datos, desdeCacheObsoleta: true };
  }
  throw new Error(
    `No se pudo consultar MITECO (provincia ${prov}, producto ${producto.id}): ` +
      `${ultimoError instanceof Error ? ultimoError.message : String(ultimoError)}`,
  );
}
