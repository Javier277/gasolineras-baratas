import { ErrorBusqueda, buscar } from "@/lib/buscar";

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
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  try {
    const resultado = await buscar({
      cp: searchParams.get("cp"),
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
      producto: searchParams.get("producto"),
      radio: searchParams.get("radio"),
    });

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
