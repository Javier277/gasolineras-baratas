# Gasolineras baratas

Buscador de gasolineras por código postal o ubicación, ordenadas por precio
del combustible elegido, con los datos oficiales del MITECO.

Sin base de datos, sin API keys y sin servicios de pago: todo cabe en el plan
gratuito de Vercel.

## Empezar

```bash
npm install
npm run dev          # http://localhost:3000
```

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (incluye typecheck) |
| `npm run lint` | ESLint |
| `npm run test:fase1` | Verifica el parseo contra la API real del MITECO |
| `npm run gen:provincias` | Regenera `lib/provincias.ts` desde datos reales |

`test:fase1` llama a la API en vivo. Comprueba invariantes que un cambio
descuidado en la capa de datos rompería: ningún precio a 0, precios en rango
plausible, coordenadas dentro de España y prefijo de CP coincidente con la
provincia. Ejecútalo si tocas `lib/miteco.ts`.

## Estructura

```
lib/miteco.ts       Tipos, parseo, caché de 30 min. Aquí viven los gotchas.
lib/buscar.ts       Resolver origen, filtrar por radio, ordenar por precio.
lib/provincias.ts   Bounding box y centroide de las 52 provincias (generado).
lib/formato.ts      Formateo para la UI (coma decimal, distancias, enlaces).
app/api/gasolineras/route.ts   Route Handler.
app/page.tsx        Página.
app/components/     Buscador (cliente) y Resultados (presentación).
scripts/            Verificación y generación de datos. No van a producción.
```

## API

`GET /api/gasolineras`

| Parámetro | Valor | Por defecto |
|---|---|---|
| `cp` | Código postal español, 5 dígitos | — |
| `lat`, `lon` | Coordenadas WGS84 (alternativa a `cp`) | — |
| `producto` | `1` G95 · `3` G98 · `4` Gasóleo A · `5` Gasóleo Premium · `17` GLP | `1` |
| `radio` | Kilómetros, máximo 100 | `10` |

```bash
curl "http://localhost:3000/api/gasolineras?cp=28015&producto=1&radio=10"
curl "http://localhost:3000/api/gasolineras?lat=40.4168&lon=-3.7038&producto=4&radio=5"
```

Devuelve las 20 más baratas dentro del radio, con estadísticas de la zona y
el ahorro estimado al repostar 50 litros. Si no hay nada en el radio,
`sugerenciaRadioKm` indica a qué distancia está la más cercana.

## Cómo funciona

**Del código postal a la provincia.** Los 2 primeros dígitos de un CP español
son el código INE de provincia y coinciden con el `IDProvincia` de la API. Así
se descarga solo esa provincia (~300 KB) en lugar del dataset nacional (~10 MB).

**De las coordenadas a la provincia.** Sin geocoding de pago:
`lib/provincias.ts` guarda el bounding box de cada provincia, calculado a
partir de las coordenadas reales de sus estaciones. Se consultan todas las
provincias cuyo bounding box, ampliado por el radio de búsqueda, contiene el
punto — así una gasolinera más barata al otro lado de un límite provincial
sigue apareciendo.

**Punto de referencia de un CP.** Se deriva del propio dataset: centroide de
las estaciones con ese CP exacto, o del prefijo de 4 o 3 dígitos si ese CP no
tiene ninguna.

La API del MITECO **no envía cabeceras CORS**, así que la llamada sale siempre
del servidor.

## Gotchas de la API

Están documentados en [CLAUDE.md](./CLAUDE.md) con el detalle de por qué
importan. Los dos que más muerden:

- El endpoint filtrado por producto devuelve `PrecioProducto`, **no** los
  campos `Precio Gasolina 95 E5` del dataset completo.
- Precios y coordenadas son strings con coma decimal, y hay estaciones reales
  con coordenadas `"0,000000"`.

## Despliegue

Zero-config en Vercel: importa el repo y listo. No hay variables de entorno.

Las respuestas llevan `Cache-Control: s-maxage=1800`, que es la frecuencia con
la que el Ministerio actualiza los precios.

## Datos

[Geoportal de Gasolineras](https://geoportalgasolineras.es/) (MITECO). Los
precios los declaran las propias estaciones y pueden variar.
