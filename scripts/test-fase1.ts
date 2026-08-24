/**
 * Verificación de la Fase 1 contra datos reales de MITECO.
 * Ejecutar: npm run test:fase1
 *
 * No toca la UI. Comprueba que el parseo es correcto antes de seguir.
 */

import {
  PRODUCTOS,
  fetchProvincia,
  getProducto,
  haversine,
  normalizar,
  parseFechaEs,
  parseNumeroEs,
  provinciaDesdeCP,
  type Estacion,
} from "../lib/miteco.ts";

const CP_PRUEBA = "28015";

let fallos = 0;

function check(descripcion: string, condicion: boolean, detalle = "") {
  const marca = condicion ? "  ok  " : " FALLO";
  console.log(`${marca}  ${descripcion}${detalle ? `  -> ${detalle}` : ""}`);
  if (!condicion) fallos++;
}

function eur(n: number) {
  return n.toFixed(3).replace(".", ",") + " €/L";
}

// ---------------------------------------------------------------------------

function testParseo() {
  console.log("\n=== 1. Parseo de los gotchas del JSON ===");

  check("coma decimal en precio", parseNumeroEs("1,599") === 1.599);
  check("coma decimal en longitud negativa", parseNumeroEs("-3,481639") === -3.481639);
  check('string VACIO "" -> null (NO 0)', parseNumeroEs("") === null);
  check("espacios en blanco -> null", parseNumeroEs("   ") === null);
  check("undefined -> null", parseNumeroEs(undefined) === null);
  check("basura -> null", parseNumeroEs("N/D") === null);
  check("entero sin coma", parseNumeroEs("2") === 2);

  const fecha = parseFechaEs("24/08/2026 11:32:40");
  check(
    "fecha española dd/mm/yyyy",
    fecha !== null && fecha.getDate() === 24 && fecha.getMonth() === 7,
    fecha?.toISOString(),
  );

  console.log("\n=== 2. Regla CP -> provincia ===");
  check(`"${CP_PRUEBA}" -> "28"`, provinciaDesdeCP(CP_PRUEBA) === "28");
  check('"08001" -> "08"', provinciaDesdeCP("08001") === "08");
  check('"01001" -> "01" (cero inicial)', provinciaDesdeCP("01001") === "01");
  check('"51001" -> "51" (Ceuta)', provinciaDesdeCP("51001") === "51");
  check('"99999" -> null (fuera de rango)', provinciaDesdeCP("99999") === null);
  check('"2801" -> null (4 digitos)', provinciaDesdeCP("2801") === null);
  check('"00123" -> null (provincia 00)', provinciaDesdeCP("00123") === null);

  console.log("\n=== 3. normalizar() descarta lo que debe ===");
  const g95 = getProducto("1")!;
  const base = {
    "C.P.": "28015",
    "Dirección": "CALLE FALSA 1",
    "Horario": "L-D: 24H",
    Latitud: "40,430000",
    Localidad: "MADRID",
    "Longitud (WGS84)": "-3,710000",
    Margen: "D",
    Municipio: "Madrid",
    Provincia: "MADRID",
    "Rótulo": "TEST",
    "Tipo Venta": "P",
    "Remisión": "dm",
    IDEESS: "1",
    IDMunicipio: "1",
    IDProvincia: "28",
    IDCCAA: "13",
  };

  check(
    "registro válido -> Estacion con precio number",
    normalizar({ ...base, PrecioProducto: "1,599" }, g95)?.precio === 1.599,
  );
  check(
    'precio "" -> null (descartado, no 0)',
    normalizar({ ...base, PrecioProducto: "" }, g95) === null,
  );
  check(
    "sin campo de precio -> null",
    normalizar({ ...base }, g95) === null,
  );
  check(
    "sin coordenadas -> null",
    normalizar({ ...base, PrecioProducto: "1,5", Latitud: "" }, g95) === null,
  );
  check(
    "lee también el campo del dataset completo",
    normalizar({ ...base, "Precio Gasolina 95 E5": "1,45" }, g95)?.precio === 1.45,
  );
  check(
    "coordenadas convertidas a number",
    normalizar({ ...base, PrecioProducto: "1,5" }, g95)?.lon === -3.71,
  );
  check(
    'coordenadas "0,000000" (Null Island) -> null',
    normalizar(
      { ...base, PrecioProducto: "1,5", Latitud: "0,000000", "Longitud (WGS84)": "0,000000" },
      g95,
    ) === null,
  );
  check(
    "coordenadas fuera de España -> null",
    normalizar(
      { ...base, PrecioProducto: "1,5", Latitud: "48,85", "Longitud (WGS84)": "2,35" },
      g95,
    ) === null,
  );

  console.log("\n=== 4. Haversine ===");
  // Puerta del Sol -> Sagrada Familia ~ 505 km
  const d = haversine(40.4168, -3.7038, 41.4036, 2.1744);
  check("Madrid -> Barcelona ≈ 505 km", d > 495 && d < 515, `${d.toFixed(1)} km`);
  check("distancia a sí mismo = 0", haversine(40, -3, 40, -3) === 0);
}

// ---------------------------------------------------------------------------

async function testDatosReales() {
  console.log(`\n=== 5. Datos reales: CP ${CP_PRUEBA}, Gasolina 95 E5 ===`);

  const provincia = provinciaDesdeCP(CP_PRUEBA);
  if (!provincia) throw new Error("CP de prueba inválido");
  console.log(`CP ${CP_PRUEBA} -> IDProvincia ${provincia}`);

  const t0 = Date.now();
  const { fecha, estaciones, desdeCacheObsoleta } = await fetchProvincia(
    provincia,
    "1",
  );
  const ms = Date.now() - t0;

  console.log(`Fecha oficial: ${fecha}   (${ms} ms, ${estaciones.length} estaciones)`);
  check("la API devolvió estaciones", estaciones.length > 100, `${estaciones.length}`);
  check("no venimos de caché obsoleta", !desdeCacheObsoleta);
  check("fecha oficial parseable", parseFechaEs(fecha) !== null);

  // --- Invariantes sobre TODOS los registros normalizados ---
  const sinPrecio = estaciones.filter((e) => !(e.precio > 0));
  check("ningún precio 0 o NaN", sinPrecio.length === 0, `${sinPrecio.length} malos`);

  const precioRaro = estaciones.filter((e) => e.precio < 0.3 || e.precio > 3.5);
  check(
    "precios en rango plausible 0,30–3,50 €/L",
    precioRaro.length === 0,
    precioRaro.map((e) => `${e.rotulo} ${e.precio}`).join(", "),
  );

  const fueraDeEspana = estaciones.filter(
    (e) => e.lat < 27 || e.lat > 44 || e.lon < -19 || e.lon > 5,
  );
  check("coordenadas dentro de España", fueraDeEspana.length === 0);

  const provinciaMal = estaciones.filter((e) => e.idProvincia !== provincia);
  check(
    "todas las estaciones son de la provincia pedida",
    provinciaMal.length === 0,
  );

  const cpMal = estaciones.filter((e) => e.cp.slice(0, 2) !== provincia);
  check(
    "el prefijo del CP coincide con la provincia (regla de negocio)",
    cpMal.length === 0,
    cpMal.map((e) => e.cp).join(", "),
  );

  check(
    "todos tienen rótulo",
    estaciones.every((e) => e.rotulo.length > 0),
  );

  // --- Caché ---
  const t1 = Date.now();
  await fetchProvincia(provincia, "1");
  const msCache = Date.now() - t1;
  check("segunda llamada servida de caché", msCache < 50, `${msCache} ms`);

  // --- Punto de referencia derivado de los propios datos ---
  const mismasCP = estaciones.filter((e) => e.cp === CP_PRUEBA);
  const enMunicipio = estaciones.filter((e) => e.municipio === "Madrid");
  const ancla = mismasCP.length > 0 ? mismasCP : enMunicipio;
  const ref = {
    lat: ancla.reduce((s, e) => s + e.lat, 0) / ancla.length,
    lon: ancla.reduce((s, e) => s + e.lon, 0) / ancla.length,
  };
  console.log(
    `\nAncla: ${mismasCP.length > 0 ? `${mismasCP.length} estaciones con CP ${CP_PRUEBA}` : `centroide de ${enMunicipio.length} estaciones del municipio de Madrid`}` +
      `  (${ref.lat.toFixed(5)}, ${ref.lon.toFixed(5)})`,
  );

  const conDistancia = estaciones
    .map((e) => ({ ...e, km: haversine(ref.lat, ref.lon, e.lat, e.lon) }))
    .sort((a, b) => a.precio - b.precio);

  imprimirTop("LAS 5 MÁS BARATAS DE LA PROVINCIA 28", conDistancia.slice(0, 5));

  const RADIO = 10;
  const cerca = conDistancia.filter((e) => e.km <= RADIO);
  check(`hay estaciones en ${RADIO} km del ancla`, cerca.length > 0, `${cerca.length}`);
  imprimirTop(`LAS 5 MÁS BARATAS EN ${RADIO} km DEL CP ${CP_PRUEBA}`, cerca.slice(0, 5));

  // --- Ahorro frente a la media (lo que mostrará la card destacada) ---
  const media = cerca.reduce((s, e) => s + e.precio, 0) / cerca.length;
  const barata = cerca[0];
  const ahorro50L = (media - barata.precio) * 50;
  console.log(
    `\nMedia en ${RADIO} km: ${eur(media)}  |  más barata: ${eur(barata.precio)}` +
      `  |  ahorro al llenar 50 L: ${ahorro50L.toFixed(2).replace(".", ",")} €`,
  );
  check("la media es un número finito", Number.isFinite(media));
  check("la más barata no supera la media", barata.precio <= media);
  check("el ahorro es positivo", ahorro50L > 0);

  // --- El resto de productos responden ---
  console.log("\n=== 6. Todos los productos del selector ===");
  for (const p of PRODUCTOS) {
    const r = await fetchProvincia(provincia, p.id);
    const min = Math.min(...r.estaciones.map((e) => e.precio));
    check(
      `${p.nombre.padEnd(16)} (id ${p.id.padEnd(2)})`,
      r.estaciones.length > 0 && Number.isFinite(min) && min > 0,
      `${r.estaciones.length.toString().padStart(3)} estaciones, mín ${eur(min)}`,
    );
  }
}

function imprimirTop(titulo: string, lista: (Estacion & { km: number })[]) {
  console.log(`\n--- ${titulo} ---`);
  lista.forEach((e, i) => {
    console.log(
      `${i + 1}. ${eur(e.precio).padEnd(12)} ${e.rotulo.padEnd(22)} ` +
        `${e.km.toFixed(1).padStart(5)} km  ${e.municipio}`,
    );
    console.log(`   ${e.direccion} (${e.cp})  ·  ${e.horario}`);
  });
}

// ---------------------------------------------------------------------------

async function main() {
  testParseo();
  await testDatosReales();

  console.log("\n" + "=".repeat(60));
  if (fallos === 0) {
    console.log("FASE 1 OK — el parseo cuadra con los datos reales.");
  } else {
    console.log(`FASE 1 CON ${fallos} FALLO(S) — no avanzar a la Fase 2.`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("\nError fatal:", err);
  process.exitCode = 1;
});
