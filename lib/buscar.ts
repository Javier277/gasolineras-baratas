/**
 * Lógica de búsqueda: resolver el punto de origen, reunir las estaciones
 * candidatas y ordenarlas por precio. Vive separada del Route Handler para
 * poder probarla sin levantar el servidor.
 */

import {
  fetchProvincia,
  getProducto,
  haversine,
  provinciaDesdeCP,
  type Estacion,
  type Producto,
} from "./miteco.ts";
import { PROVINCIAS, getProvinciaGeo, type ProvinciaGeo } from "./provincias.ts";

export const RADIO_POR_DEFECTO_KM = 10;
export const RADIO_MAX_KM = 100;
export const MAX_RESULTADOS = 20;
/** Depósito de referencia para calcular el ahorro. */
export const LITROS_DEPOSITO = 50;

export type EstacionConDistancia = Estacion & { distanciaKm: number };

export type Origen = {
  tipo: "cp" | "coords";
  lat: number;
  lon: number;
  cp?: string;
  /** Cómo se ha localizado el punto a partir del CP. */
  precision?: "cp-exacto" | "cp-aproximado" | "provincia";
  provincias: { id: string; nombre: string }[];
};

export type Estadisticas = {
  min: number;
  max: number;
  media: number;
  mediana: number;
};

export type Resultado = {
  origen: Origen;
  producto: { id: string; nombre: string };
  radioKm: number;
  /** Fecha oficial del MITECO, tal cual: "24/08/2026 11:32:40". */
  fecha: string;
  desdeCacheObsoleta: boolean;
  totalEnRadio: number;
  estadisticas: Estadisticas | null;
  /** Ahorro en € al repostar 50 L en la más barata frente a la media. */
  ahorro50L: number | null;
  estaciones: EstacionConDistancia[];
  /** Si no hay nada en el radio, la distancia a la estación más cercana. */
  sugerenciaRadioKm: number | null;
};

export class ErrorBusqueda extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "ErrorBusqueda";
  }
}

// ---------------------------------------------------------------------------
// Resolución de provincias
// ---------------------------------------------------------------------------

/** Grados aproximados por km, para expandir un bounding box. */
const GRADOS_LAT_POR_KM = 1 / 111;

function bboxContiene(p: ProvinciaGeo, lat: number, lon: number, margenKm: number) {
  const mLat = margenKm * GRADOS_LAT_POR_KM;
  // Un grado de longitud se acorta con la latitud.
  const mLon = margenKm * (1 / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180))));
  return (
    lat >= p.latMin - mLat &&
    lat <= p.latMax + mLat &&
    lon >= p.lonMin - mLon &&
    lon <= p.lonMax + mLon
  );
}

/**
 * Provincias candidatas para unas coordenadas.
 *
 * Reverse geocoding "casero": se queda con las provincias cuyo bounding box,
 * ampliado por el radio de búsqueda, contiene el punto. Cerca de un límite
 * provincial salen varias, que es justo lo que queremos: la gasolinera más
 * barata a 8 km puede estar en la provincia de al lado.
 *
 * Si el punto cae fuera de todo (mar, extranjero), cae a la provincia con el
 * centroide más próximo para no dejar al usuario sin respuesta.
 */
export function provinciasCandidatas(
  lat: number,
  lon: number,
  radioKm: number,
  maxProvincias = 4,
): ProvinciaGeo[] {
  const dentro = PROVINCIAS.filter((p) => bboxContiene(p, lat, lon, radioKm));

  const orden = (p: ProvinciaGeo) => haversine(lat, lon, p.lat, p.lon);
  if (dentro.length > 0) {
    return dentro.sort((a, b) => orden(a) - orden(b)).slice(0, maxProvincias);
  }
  return [...PROVINCIAS].sort((a, b) => orden(a) - orden(b)).slice(0, 1);
}

/**
 * Punto de referencia para un código postal, derivado del propio dataset:
 * no hace falta ningún servicio de geocoding.
 *
 * Busca estaciones con ese CP exacto y usa su centroide. Si no hay ninguna
 * (muchos CP no tienen gasolinera), relaja el prefijo a 4 y luego a 3 dígitos,
 * que en España mantiene la zona. Como último recurso, el centroide de la
 * provincia.
 */
export function anclaDesdeCP(
  cp: string,
  estaciones: Estacion[],
  provincia: ProvinciaGeo,
): { lat: number; lon: number; precision: Origen["precision"] } {
  const centroide = (lista: Estacion[]) => ({
    lat: lista.reduce((s, e) => s + e.lat, 0) / lista.length,
    lon: lista.reduce((s, e) => s + e.lon, 0) / lista.length,
  });

  const exactas = estaciones.filter((e) => e.cp === cp);
  if (exactas.length > 0) {
    return { ...centroide(exactas), precision: "cp-exacto" };
  }

  for (const digitos of [4, 3]) {
    const prefijo = cp.slice(0, digitos);
    const cercanas = estaciones.filter((e) => e.cp.startsWith(prefijo));
    if (cercanas.length > 0) {
      return { ...centroide(cercanas), precision: "cp-aproximado" };
    }
  }

  return { lat: provincia.lat, lon: provincia.lon, precision: "provincia" };
}

// ---------------------------------------------------------------------------
// Estadísticas
// ---------------------------------------------------------------------------

export function calcularEstadisticas(precios: number[]): Estadisticas | null {
  if (precios.length === 0) return null;
  const orden = [...precios].sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return {
    min: orden[0],
    max: orden[orden.length - 1],
    media: orden.reduce((a, b) => a + b, 0) / orden.length,
    mediana:
      orden.length % 2 === 0 ? (orden[mitad - 1] + orden[mitad]) / 2 : orden[mitad],
  };
}

// ---------------------------------------------------------------------------
// Búsqueda
// ---------------------------------------------------------------------------

export type ParametrosBusqueda = {
  cp?: string | null;
  lat?: string | null;
  lon?: string | null;
  producto?: string | null;
  radio?: string | null;
};

function parseRadio(valor: string | null | undefined): number {
  if (valor == null || valor.trim() === "") return RADIO_POR_DEFECTO_KM;
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) {
    throw new ErrorBusqueda("El radio debe ser un número de km mayor que 0.");
  }
  return Math.min(n, RADIO_MAX_KM);
}

function parseProducto(valor: string | null | undefined): Producto {
  const id = valor?.trim() || "1";
  const producto = getProducto(id);
  if (!producto) {
    throw new ErrorBusqueda(
      `Combustible no soportado: "${id}". Válidos: 1, 3, 4, 5, 17.`,
    );
  }
  return producto;
}

export async function buscar(params: ParametrosBusqueda): Promise<Resultado> {
  const producto = parseProducto(params.producto);
  const radioKm = parseRadio(params.radio);

  const cp = params.cp?.trim();
  const tieneCoords = !!(params.lat?.trim() && params.lon?.trim());

  if (!cp && !tieneCoords) {
    throw new ErrorBusqueda(
      "Indica un código postal (cp) o unas coordenadas (lat y lon).",
    );
  }

  let origen: Origen;
  let candidatas: ProvinciaGeo[];
  let estaciones: Estacion[];
  let fecha: string;
  let desdeCacheObsoleta: boolean;

  if (cp) {
    const idProvincia = provinciaDesdeCP(cp);
    if (!idProvincia) {
      throw new ErrorBusqueda(
        `"${cp}" no es un código postal español válido (5 dígitos, provincia 01–52).`,
      );
    }
    const provincia = getProvinciaGeo(idProvincia);
    if (!provincia) {
      throw new ErrorBusqueda(`No hay datos para la provincia ${idProvincia}.`);
    }

    const datos = await fetchProvincia(idProvincia, producto.id);
    estaciones = datos.estaciones;
    fecha = datos.fecha;
    desdeCacheObsoleta = datos.desdeCacheObsoleta;
    candidatas = [provincia];

    const ancla = anclaDesdeCP(cp, estaciones, provincia);
    origen = {
      tipo: "cp",
      cp,
      lat: ancla.lat,
      lon: ancla.lon,
      precision: ancla.precision,
      provincias: [{ id: provincia.id, nombre: provincia.nombre }],
    };
  } else {
    const lat = Number(params.lat);
    const lon = Number(params.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new ErrorBusqueda("lat y lon deben ser números.");
    }
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      throw new ErrorBusqueda("Coordenadas fuera de rango.");
    }

    candidatas = provinciasCandidatas(lat, lon, radioKm);
    // En paralelo: son como mucho 4 provincias y van cacheadas 30 min.
    const datos = await Promise.all(
      candidatas.map((p) => fetchProvincia(p.id, producto.id)),
    );
    estaciones = datos.flatMap((d) => d.estaciones);
    fecha = datos[0]?.fecha ?? "";
    desdeCacheObsoleta = datos.some((d) => d.desdeCacheObsoleta);

    origen = {
      tipo: "coords",
      lat,
      lon,
      provincias: candidatas.map((p) => ({ id: p.id, nombre: p.nombre })),
    };
  }

  const conDistancia: EstacionConDistancia[] = estaciones.map((e) => ({
    ...e,
    distanciaKm: haversine(origen.lat, origen.lon, e.lat, e.lon),
  }));

  const enRadio = conDistancia
    .filter((e) => e.distanciaKm <= radioKm)
    // Precio primero; a igual precio, la más cercana.
    .sort((a, b) => a.precio - b.precio || a.distanciaKm - b.distanciaKm);

  const estadisticas = calcularEstadisticas(enRadio.map((e) => e.precio));
  const ahorro50L =
    estadisticas === null
      ? null
      : (estadisticas.media - estadisticas.min) * LITROS_DEPOSITO;

  let sugerenciaRadioKm: number | null = null;
  if (enRadio.length === 0 && conDistancia.length > 0) {
    const masCerca = Math.min(...conDistancia.map((e) => e.distanciaKm));
    sugerenciaRadioKm = Math.ceil(masCerca);
  }

  return {
    origen,
    producto: { id: producto.id, nombre: producto.nombre },
    radioKm,
    fecha,
    desdeCacheObsoleta,
    totalEnRadio: enRadio.length,
    estadisticas,
    ahorro50L,
    estaciones: enRadio.slice(0, MAX_RESULTADOS),
    sugerenciaRadioKm,
  };
}
