import { ErrorBusqueda, buscar } from "@/lib/buscar";
import {
  MAX_PETICIONES,
  comprobarLimite,
  ipDesdePeticion,
} from "@/lib/ratelimit";

/**
 * GET /api/gasolineras
 *
 * Parámetros:
 *   cp        código postal español (5 dígitos)          — o bien lat + lon
 *   lat, lon  coordenadas WGS84
 *   producto  1 | 3 | 4 | 5 | 17   (por defecto 1, Gasolina 95 E5)
 *   radio     km, máximo 100       (por defecto 10)
 *
 * La API del MITECO no envía cabeceras CORS, así que la llamada tiene que
 * salir siempre desde aquí (servidor), nunca desde el navegador.
 *
 * Límite: 20 peticiones por minuto e IP. Solo se cuentan los fallos de caché;
 * lo que sirve el CDN no llega hasta aquí.
 */
export async function GET(request: Request) {
  const limite = comprobarLimite(ipDesdePeticion(request));

  if (!limite.permitido) {
    return Response.json(
      {
        error:
          `Has hecho más de ${MAX_PETICIONES} búsquedas en un minuto. ` +
          `Espera ${limite.reiniciaEn} segundos y vuelve a intentarlo.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limite.reiniciaEn),
          // Nunca cachear un 429: es específico de esta IP.
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const { searchParams } = new URL(request.url);

  try {
    const resultado = await buscar({
      cp: searchParams.get("cp"),
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
      producto: searchParams.get("producto"),
      radio: searchParams.get("radio"),
    });

    // Sin cabeceras X-RateLimit aquí a propósito: esta respuesta la cachea el
    // CDN y se sirve a otras personas, así que el contador de una IP acabaría
    // mostrándose a otra.
    return Response.json(resultado, {
      headers: {
        // Los precios oficiales solo cambian cada ~30 min: que el CDN de
        // Vercel absorba las peticiones repetidas.
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    if (err instanceof ErrorBusqueda) {
      return Response.json({ error: err.message }, { status: err.status });
    }

    console.error("[/api/gasolineras]", err);
    return Response.json(
      {
        error:
          "No se ha podido consultar el servicio oficial de precios. " +
          "Suele ser temporal: inténtalo de nuevo en unos minutos.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
