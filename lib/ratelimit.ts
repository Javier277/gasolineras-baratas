/**
 * Límite de peticiones por IP, en memoria.
 *
 * Sin Redis ni servicios de pago: un contador de ventana fija por instancia
 * serverless. Ojo con lo que esto significa de verdad:
 *
 * - El contador NO se comparte entre instancias. Si Vercel levanta 3
 *   instancias, el límite efectivo global puede llegar a 3 × MAX_PETICIONES.
 *   Es un cortafuegos contra un usuario que machaca F5, no una cuota exacta.
 * - La primera línea de defensa real es el CDN: las respuestas se cachean
 *   30 min, así que las consultas repetidas ni siquiera llegan aquí. Este
 *   límite solo ve los fallos de caché, que son justo los que cuestan dinero
 *   y golpean la API del Ministerio.
 */

export const VENTANA_MS = 60_000;
export const MAX_PETICIONES = 20;

/** A partir de este tamaño barremos las entradas caducadas. */
const UMBRAL_LIMPIEZA = 2_000;

type Contador = { cuenta: number; reinicia: number };

const contadores = new Map<string, Contador>();

export type ResultadoLimite = {
  permitido: boolean;
  /** Peticiones que le quedan al cliente en esta ventana. */
  restantes: number;
  /** Segundos hasta que la ventana se reinicia. */
  reiniciaEn: number;
};

function limpiar(ahora: number) {
  for (const [clave, contador] of contadores) {
    if (contador.reinicia <= ahora) contadores.delete(clave);
  }
}

export function comprobarLimite(
  clave: string,
  ahora: number = Date.now(),
): ResultadoLimite {
  if (contadores.size > UMBRAL_LIMPIEZA) limpiar(ahora);

  const actual = contadores.get(clave);

  // Sin contador o ventana caducada: empieza una nueva.
  if (!actual || actual.reinicia <= ahora) {
    contadores.set(clave, { cuenta: 1, reinicia: ahora + VENTANA_MS });
    return {
      permitido: true,
      restantes: MAX_PETICIONES - 1,
      reiniciaEn: Math.ceil(VENTANA_MS / 1000),
    };
  }

  const reiniciaEn = Math.max(1, Math.ceil((actual.reinicia - ahora) / 1000));

  if (actual.cuenta >= MAX_PETICIONES) {
    return { permitido: false, restantes: 0, reiniciaEn };
  }

  actual.cuenta++;
  return {
    permitido: true,
    restantes: MAX_PETICIONES - actual.cuenta,
    reiniciaEn,
  };
}

/**
 * IP del cliente. En Vercel siempre llega `x-forwarded-for`; el primer valor
 * es el cliente real y el resto son proxies intermedios.
 *
 * Si varias personas comparten salida a internet (una oficina, un móvil con
 * CGNAT) comparten cuota. Es el precio de no pedir login ni poner cookies.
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
  contadores.clear();
}
