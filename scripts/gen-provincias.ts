/**
 * Genera lib/provincias.ts a partir de datos reales del MITECO.
 *
 * Recorre las 52 provincias, calcula el bounding box y el centroide de sus
 * estaciones y vuelca una tabla estática. Con ella el Route Handler resuelve
 * coordenadas -> provincia sin ningún servicio externo de geocoding.
 *
 * Es un script de build, no se ejecuta en producción:
 *   npm run gen:provincias
 */

import { writeFileSync } from "node:fs";
import { fetchProvincia } from "../lib/miteco.ts";

const BASE =
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

type ProvinciaCruda = { IDPovincia: string; Provincia: string; CCAA: string };

type Fila = {
  id: string;
  nombre: string;
  ccaa: string;
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
  lat: number;
  lon: number;
  n: number;
};

/** Nombres de la API en MAYÚSCULAS; los pasamos a algo presentable. */
function bonito(nombre: string): string {
  return nombre
    .toLocaleLowerCase("es-ES")
    .split(/(\s|\/|-|\(|\))/)
    .map((t) => (/^[a-záéíóúñü]/.test(t) ? t[0].toLocaleUpperCase("es-ES") + t.slice(1) : t))
    .join("")
    .replace(/\bY\b/g, "y")
    .replace(/\bDe\b/g, "de")
    .replace(/\bDel\b/g, "del")
    .replace(/\bLa\b/g, "la")
    .replace(/\bEl\b/g, "el");
}

async function main() {
  // OJO: el listado de provincias usa la clave "IDPovincia" (sin la "r").
  const res = await fetch(`${BASE}/Listados/Provincias/`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  const provincias = (await res.json()) as ProvinciaCruda[];
  console.log(`${provincias.length} provincias en el catálogo`);

  const filas: Fila[] = [];

  for (const p of provincias) {
    const id = p.IDPovincia.padStart(2, "0");
    // Gasóleo A es el producto con mayor cobertura: mejor muestra geográfica.
    const { estaciones } = await fetchProvincia(id, "4");
    if (estaciones.length === 0) {
      console.log(`  ${id} ${p.Provincia}: SIN ESTACIONES, se omite`);
      continue;
    }
    const lats = estaciones.map((e) => e.lat);
    const lons = estaciones.map((e) => e.lon);
    filas.push({
      id,
      nombre: bonito(p.Provincia),
      ccaa: p.CCAA,
      latMin: Math.min(...lats),
      latMax: Math.max(...lats),
      lonMin: Math.min(...lons),
      lonMax: Math.max(...lons),
      lat: lats.reduce((a, b) => a + b, 0) / lats.length,
      lon: lons.reduce((a, b) => a + b, 0) / lons.length,
      n: estaciones.length,
    });
    console.log(
      `  ${id} ${p.Provincia.padEnd(22)} ${estaciones.length.toString().padStart(4)} estaciones`,
    );
  }

  filas.sort((a, b) => a.id.localeCompare(b.id));

  const r = (n: number) => Number(n.toFixed(4));
  const cuerpo = filas
    .map(
      (f) =>
        `  { id: "${f.id}", nombre: "${f.nombre}", ccaa: "${f.ccaa}",` +
        ` lat: ${r(f.lat)}, lon: ${r(f.lon)},` +
        ` latMin: ${r(f.latMin)}, latMax: ${r(f.latMax)},` +
        ` lonMin: ${r(f.lonMin)}, lonMax: ${r(f.lonMax)} },`,
    )
    .join("\n");

  const salida = `/**
 * Tabla estática de provincias: bounding box y centroide.
 *
 * GENERADO AUTOMÁTICAMENTE por scripts/gen-provincias.ts — no editar a mano.
 * Los límites salen de las coordenadas reales de las estaciones de servicio,
 * así que aproximan la provincia por donde hay gasolineras (que es justo lo
 * que nos interesa). Permite resolver coordenadas -> provincia sin geocoding
 * de pago.
 *
 * Generado: ${new Date().toISOString().slice(0, 10)}
 */

export type ProvinciaGeo = {
  id: string;
  nombre: string;
  ccaa: string;
  /** Centroide de las estaciones de la provincia. */
  lat: number;
  lon: number;
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
};

export const PROVINCIAS: ProvinciaGeo[] = [
${cuerpo}
];

export function getProvinciaGeo(id: string): ProvinciaGeo | undefined {
  const clave = id.padStart(2, "0");
  return PROVINCIAS.find((p) => p.id === clave);
}
`;

  writeFileSync(new URL("../lib/provincias.ts", import.meta.url), salida);
  console.log(`\nEscrito lib/provincias.ts con ${filas.length} provincias.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
