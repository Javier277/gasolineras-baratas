/** Formateo para la UI. Todo en convención española (coma decimal). */

const PRECIO = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const EURO = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1.609 -> "1,609" */
export function precio(n: number): string {
  return PRECIO.format(n);
}

/** 8.58 -> "8,58 €" */
export function euros(n: number): string {
  return EURO.format(n);
}

/** 0.84 -> "840 m" | 7.69 -> "7,7 km" | 12.0 -> "12 km" */
export function distancia(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km >= 10) return `${Math.round(km)} km`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/**
 * "24/08/2026 11:43:08" -> "24/08 a las 11:43"
 * La API devuelve la fecha en formato español, no ISO.
 */
export function fechaOficial(fecha: string): string {
  const m = fecha.trim().match(/^(\d{2})\/(\d{2})\/\d{4}\s+(\d{2}):(\d{2})/);
  if (!m) return fecha;
  const [, dia, mes, hora, min] = m;
  return `${dia}/${mes} a las ${hora}:${min}`;
}

/** Preposiciones y artículos que en español no van en mayúscula a media frase. */
const CONECTORES = new Set([
  "De", "Del", "La", "Las", "El", "Los", "Y", "E", "A", "Al", "En", "Con", "Por",
]);

/**
 * Direcciones y rótulos en MAYÚSCULAS -> Capitalizados.
 * "AVENIDA NUESTRA SRA. DE FATIMA" -> "Avenida Nuestra Sra. de Fatima"
 */
export function titulo(texto: string): string {
  const capitalizado = texto
    .toLocaleLowerCase("es-ES")
    .replace(/(^|[\s(/-])([a-záéíóúñü])/g, (_, sep: string, letra: string) =>
      sep + letra.toLocaleUpperCase("es-ES"),
    );

  return capitalizado.replace(
    /\b([A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]*)\b/g,
    (palabra, _p1, posicion: number) =>
      posicion > 0 && CONECTORES.has(palabra)
        ? palabra.toLocaleLowerCase("es-ES")
        : palabra,
  );
}

/** Enlace a la ficha del sitio en Google Maps. */
export function enlaceMapa(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

/** Enlace a la navegación paso a paso. */
export function enlaceRuta(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}
