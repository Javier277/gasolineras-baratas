/**
 * Límite de peticiones por IP, en memoria.
 *
 * Sin Redis ni servicios de pago. Ojo con lo que esto significa de verdad:
 *
 * - El contador NO se comparte entre instancias serverless. Si Vercel levanta
 *   varias, el límite global efectivo es mayor que MAX_PETICIONES. Es un freno
 *   contra el que machaca F5, no una cuota exacta. Medido en producción: con
 *   el límite en 20 llegaron a pasar 21.
 * - La primera línea de defensa real es el CDN: las respuestas se cachean
 *   30 min, así que las búsquedas repetidas ni siquiera llegan aquí. Esto solo
 *   ve los fallos de caché, que son los que cuestan dinero y golpean la API
 *   del Ministerio.
 */

export const VENTANA_MS = 60_000;

/**
 * 60 por minuto e IP.
 *
 * Usando la app de verdad no se llega: explorar los 5 combustibles con todos
 * los radios son 25 búsquedas distintas. El margen extra es por el CGNAT de
 * las redes móviles, donde varias personas comparten la misma IP pública y si
 * no se bloquearían entre ellas. A un script, en cambio, lo para igual.
 */
export const MAX_PETICIONES = 60;

/** A partir de este número de IPs distintas barremos las caducadas. */
const UMBRAL_LIMPIEZA = 2_000;

/**
 * Marcas de tiempo de las últimas peticiones de cada IP (ventana deslizante).
 *
 * Se usa ventana deslizante y no un contador de ventana fija porque la fija
 * tiene un agujero en la frontera: 60 peticiones al final de un minuto más
 * otras 60 al principio del siguiente son 120 en un par de segundos. Así
 * "60 en cualquier minuto" se cumple de verdad.
 */
const marcas = new Map<string, number[]>();

export type ResultadoLimite = {
  permitido: boolean;
  /** Peticiones que le quedan al cliente. */
  restantes: number;
  /** Segundos hasta que se libere al menos un hueco. */
  reiniciaEn: number;
};

function limpiar(corte: number) {
  for (const [clave, lista] of marcas) {
    if (lista.length === 0 || lista[lista.length - 1] <= corte) {
      marcas.delete(clave);
    }
  }
}

export function comprobarLimite(
  clave: string,
  ahora: number = Date.now(),
): ResultadoLimite {
  const corte = ahora - VENTANA_MS;

  if (marcas.size > UMBRAL_LIMPIEZA) limpiar(corte);

  let lista = marcas.get(clave);
  if (!lista) {
    lista = [];
    marcas.set(clave, lista);
  }

  // Descarta las que ya han salido de la ventana. Están ordenadas, así que
  // basta con recortar por delante.
  let caducadas = 0;
  while (caducadas < lista.length && lista[caducadas] <= corte) caducadas++;
  if (caducadas > 0) lista.splice(0, caducadas);

  // Cuando se libera el hueco más antiguo.
  const huecoEn = (l: number[]) =>
    l.length === 0 ? 0 : Math.max(1, Math.ceil((l[0] + VENTANA_MS - ahora) / 1000));

  if (lista.length >= MAX_PETICIONES) {
    return { permitido: false, restantes: 0, reiniciaEn: huecoEn(lista) };
  }

  lista.push(ahora);
  return {
    permitido: true,
    restantes: MAX_PETICIONES - lista.length,
    reiniciaEn: huecoEn(lista),
  };
}

/**
 * IP del cliente. En Vercel siempre llega `x-forwarded-for`; el primer valor
 * es el cliente real y el resto son proxies intermedios.
 */
export function ipDesdePeticion(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) {
    const primera = reenviada.split(",")[0]?.trim();
    if (primera) return primera;
  }
  return request.headers.get("x-real-ip")?.trim() || "desconocida";
}

/** Solo para los tests: deja el estado limpio entre casos. */
export function reiniciarContadores() {
  marcas.clear();
}
