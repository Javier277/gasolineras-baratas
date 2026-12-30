@AGENTS.md

# Buscador de gasolineras baratas (España)

App Next.js que, dado un código postal o la ubicación del usuario, devuelve
las gasolineras cercanas ordenadas por precio del combustible elegido.

Sin base de datos, sin API keys, sin servicios de pago. Todo cabe en el
plan gratuito de Vercel.

## Arquitectura

- `lib/miteco.ts` — capa de datos. Tipos, parseo, caché y **todos** los
  gotchas del formato. El resto de la app solo ve `Estacion` ya limpio.
- `app/api/gasolineras/route.ts` — Route Handler. La API del MITECO **no
  tiene CORS**: nunca se llama desde el cliente.
- `app/page.tsx` — UI.

## Fuente de datos

API REST del Geoportal de Gasolineras (MITECO). Pública, sin autenticación.

```
https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/
```

El dominio antiguo (`sedeaplicaciones.minetur.gob.es`) responde 503
(visto el 30/12/2026). Mismas rutas y mismo formato en el nuevo.

`vercel.json` fija la región `cdg1` (París): desde la región por defecto
(`iad1`, Washington) las peticiones al dominio nuevo agotan el tiempo.

Endpoints en uso:

- `EstacionesTerrestres/FiltroProvinciaProducto/{IDProvincia}/{IDProducto}`
- `Listados/ProductosPetroliferos/` — catálogo de combustibles
- `Listados/Provincias/` — catálogo de provincias

## Regla clave de negocio

Los 2 primeros dígitos de un CP español son el código INE de provincia, que
coincide exactamente con el `IDProvincia` de la API: `"28015"` → `"28"`.

**Nunca descargues el dataset nacional completo (~10 MB).** Resuelve siempre
la provincia primero (~300 KB) y filtra en memoria.

## Gotchas del JSON — verificados contra datos reales

Todos comprobados con `npm run test:fase1`. No los "simplifiques".

### 1. El endpoint filtrado NO devuelve los campos `Precio <combustible>`

Este es el gotcha que más despista. `FiltroProvinciaProducto` devuelve un
único campo **`PrecioProducto`**. Los nombres largos (`"Precio Gasolina 95 E5"`,
`"Precio Gasoleo A"`, …) solo aparecen en el endpoint **sin** filtro de
producto. `normalizar()` acepta las dos formas, en ese orden.

### 2. Números como string con coma decimal

Precios y coordenadas: `"1,599"`, `"-3,481639"`. Hay que hacer
`replace(",", ".")` antes de parsear. Lo resuelve `parseNumeroEs()`.

### 3. Combustible no disponible = string VACÍO `""`, nunca `null`

`Number("")` es `0`, no `NaN`. Si no se filtra antes, el mínimo sale 0 y la
"más barata" es una gasolinera que no vende ese combustible.
`parseNumeroEs("")` devuelve `null` y `normalizar()` descarta el registro.

Nota: el endpoint filtrado ya excluye las estaciones sin ese producto, así
que en la práctica no llegan vacíos — pero el filtro se mantiene porque el
dataset completo sí los trae y no queremos depender de eso.

### 4. Coordenadas `"0,000000"` (Null Island)

**Encontrado en datos reales**: p. ej. IDEESS 12883 (SUPER GASOIL, Valdemoro)
tiene `Latitud` y `Longitud` a `"0,000000"`. Parsea como `0` sin error, pero
está en el golfo de Guinea. Ensucia el cálculo de distancias.
`normalizar()` valida contra el bounding box de España (lat 27–44,
lon −19–5, que cubre Canarias y Baleares) y descarta el registro.

### 5. Nombres de campo con espacios, acentos y puntos

Los reales: `"C.P."`, `"Dirección"`, `"Horario"`, `"Latitud"`,
`"Longitud (WGS84)"`, `"Localidad"`, `"Municipio"`, `"Provincia"`,
`"Rótulo"`, `"Margen"`, `"Tipo Venta"`, `"Remisión"`, `"IDEESS"`,
`"IDMunicipio"`, `"IDProvincia"`, `"IDCCAA"`.

### 6. La respuesta va envuelta

`{ "Fecha": "...", "ListaEESSPrecio": [...], "Nota": "...", "ResultadoConsulta": "OK" }`

### 7. `Fecha` viene en formato español, no ISO

`"24/08/2026 11:32:40"` (dd/mm/yyyy). `new Date()` la interpreta mal.
Usa `parseFechaEs()`.

### 8. El listado de provincias tiene la clave mal escrita

`Listados/Provincias/` devuelve **`IDPovincia`** (sin la "r"), no
`IDProvincia`. Los registros de estaciones sí usan `IDProvincia` bien
escrito. No unifiques a ciegas.

### 9. IDProvincia admite ceros iniciales — y sin ellos

`/05/17` y `/5/17` devuelven lo mismo. Normalizamos a 2 dígitos con
`padStart(2, "0")` para que la clave de caché sea estable.

### 10. Hay CPs "comodín" como `"28000"`

No son códigos postales reales, pero el prefijo de provincia sigue siendo
válido. No los descartes.

### 11. La API se cae puntualmente

Requiere `User-Agent` de navegador. `fetchProvincia()` envía cabeceras
realistas, reintenta una vez y, si todo falla, sirve la última copia buena
de caché aunque esté caducada (`desdeCacheObsoleta: true`).

## Caché

Los precios oficiales se refrescan cada ~30 min (lo dice el campo `Nota`).

- `lib/miteco.ts`: caché en memoria de 30 min por `provincia:producto`.
  Es por instancia serverless, no compartida, pero evita machacar la API.
- Route Handler: `Cache-Control: s-maxage=1800` para que el CDN de Vercel
  absorba el resto.

## IDs de producto

| ID | Combustible |
|----|-------------|
| 1  | Gasolina 95 E5 |
| 3  | Gasolina 98 E5 |
| 4  | Gasóleo A (la API lo llama "Gasóleo A habitual") |
| 5  | Gasóleo Premium |
| 17 | Gases licuados del petróleo (GLP) |

## Límite de peticiones

`lib/ratelimit.ts`: **60 peticiones por minuto e IP**, ventana deslizante en
memoria. Devuelve 429 con `Retry-After` y `Cache-Control: no-store`.

Por qué 60 y no menos: usando la app no se llega (explorar los 5 combustibles
con todos los radios son 25 búsquedas distintas), pero en las redes móviles
españolas el CGNAT hace que varias personas compartan la misma IP pública. Con
un límite bajo se bloquearían entre ellas. A un script lo para igual.

Ventana deslizante, no contador de ventana fija: la fija tiene un agujero en
la frontera (60 al final de un minuto + 60 al principio del siguiente = 120 en
dos segundos). Hay un test que lo cubre.

Dos matices que hay que tener presentes antes de "arreglarlo":

- El contador **no se comparte entre instancias serverless**. Con varias
  instancias vivas el límite global efectivo es mayor. Medido en producción:
  con el límite en 20 llegaron a pasar 21. Es un freno contra el que machaca
  F5, no una cuota exacta.
- Solo cuenta los **fallos de caché**. Lo que sirve el CDN (`s-maxage=1800`)
  ni llega a la función, así que la protección real de cara al MITECO es el
  caché, y esto es la segunda línea.

Las respuestas 200 **no** llevan cabeceras `X-RateLimit-*` a propósito: las
cachea el CDN y se sirven a otras personas, así que el contador de una IP
acabaría mostrándose a otra.

Ojo: cambiar el desplegable de combustible o de radio también lanza una
búsqueda y consume cuota, no solo el botón Buscar.

## Instalación como app (PWA)

- `app/manifest.ts` — `display: standalone`, para que iOS y Android abran el
  icono como app y no como pestaña del navegador.
- `app/icon.tsx` (512×512) y `app/apple-icon.tsx` (180×180) — se generan en
  el build con `ImageResponse` de `next/og`. Se dibujan con formas, **sin
  texto ni emoji**, para no depender de descargar fuentes durante el build.
- `metadata.appleWebApp` en el layout emite las meta que iOS necesita.
- `viewportFit: "cover"` + `env(safe-area-inset-*)` en `globals.css`, para
  que el contenido no quede bajo la isla dinámica.

Importante: en iPhone, "Añadir a pantalla de inicio" **solo crea una app de
verdad desde Safari**. Desde Chrome iOS crea un marcador que abre Chrome.

## Verificación

```bash
npm run test:fase1       # parseo + datos reales de la provincia 28
npm run test:ratelimit   # limitador (no espera un minuto real)
npm run build        # incluye typecheck
```

`scripts/test-fase1.ts` comprueba las invariantes contra la API en vivo:
ningún precio 0, precios en rango plausible, coordenadas dentro de España,
prefijo de CP coincidente con la provincia y caché efectiva. Si tocas
`normalizar()` o `fetchProvincia()`, vuelve a ejecutarlo.
