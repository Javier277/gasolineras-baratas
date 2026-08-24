import type { EstacionConDistancia, Resultado } from "@/lib/buscar";
import {
  distancia,
  enlaceMapa,
  enlaceRuta,
  euros,
  fechaOficial,
  precio,
  titulo,
} from "@/lib/formato";

/** Cabecera con el contexto de la búsqueda y los datos de mercado. */
export function Resumen({ datos }: { datos: Resultado }) {
  const { origen, estadisticas } = datos;

  return (
    <section className="rounded-2xl border border-borde bg-surface p-4">
      <p className="text-sm">
        <strong>{datos.totalEnRadio}</strong> gasolineras con{" "}
        <strong>{datos.producto.nombre}</strong> a menos de{" "}
        <strong>{datos.radioKm} km</strong>{" "}
        {origen.tipo === "cp" ? (
          <>
            del <strong>{origen.cp}</strong>
          </>
        ) : (
          "de tu ubicación"
        )}
        .
      </p>

      {estadisticas && (
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Dato etiqueta="Más barata" valor={precio(estadisticas.min)} destacado />
          <Dato etiqueta="Media" valor={precio(estadisticas.media)} />
          <Dato etiqueta="Más cara" valor={precio(estadisticas.max)} />
        </dl>
      )}

      <p className="mt-3 text-xs text-muted">
        Precios oficiales del Ministerio · {fechaOficial(datos.fecha)}
        {origen.precision === "cp-aproximado" && (
          <> · sin gasolineras en ese CP exacto, se busca en la zona</>
        )}
        {origen.precision === "provincia" && (
          <> · CP sin gasolineras cerca, se busca desde el centro de la provincia</>
        )}
        {datos.desdeCacheObsoleta && (
          <> · el servicio oficial no responde, mostrando la última copia guardada</>
        )}
      </p>
    </section>
  );
}

function Dato({
  etiqueta,
  valor,
  destacado,
}: {
  etiqueta: string;
  valor: string;
  destacado?: boolean;
}) {
  return (
    <div className="rounded-xl bg-surface-alt px-2 py-2">
      <dt className="text-[11px] uppercase tracking-wide text-muted">{etiqueta}</dt>
      <dd
        className={`font-mono text-sm font-semibold ${destacado ? "text-accent" : ""}`}
      >
        {valor}
      </dd>
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Tarjeta grande con la gasolinera más barata del radio. */
export function Destacada({
  estacion,
  ahorro50L,
}: {
  estacion: EstacionConDistancia;
  ahorro50L: number | null;
}) {
  return (
    <section
      className="overflow-hidden rounded-2xl border-2 border-accent bg-surface shadow-sm"
      aria-label="La más barata"
    >
      <p className="bg-accent px-4 py-1.5 text-xs font-bold uppercase tracking-wider
                    text-white dark:text-[#062018]">
        La más barata
      </p>

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{titulo(estacion.rotulo)}</h2>
            <p className="mt-0.5 text-sm text-muted">
              {titulo(estacion.direccion)}
            </p>
            <p className="text-sm text-muted">
              {titulo(estacion.municipio)} · {distancia(estacion.distanciaKm)}
            </p>
          </div>
          <p className="shrink-0 text-right">
            <span className="font-mono text-3xl font-extrabold text-accent sm:text-4xl">
              {precio(estacion.precio)}
            </span>
            <span className="block text-xs text-muted">€/litro</span>
          </p>
        </div>

        {ahorro50L !== null && ahorro50L > 0.05 && (
          <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-sm">
            Ahorras <strong>{euros(ahorro50L)}</strong> al llenar 50 litros
            frente a la media de la zona.
          </p>
        )}

        <p className="mt-3 text-sm">
          <span className="text-muted">Horario: </span>
          {estacion.horario || "No indicado"}
        </p>

        <Etiquetas estacion={estacion} />

        <div className="mt-4 flex gap-2">
          <a
            href={enlaceRuta(estacion.lat, estacion.lon)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-center font-semibold
                       text-white hover:opacity-90 dark:text-[#062018]"
          >
            Cómo llegar
          </a>
          <a
            href={enlaceMapa(estacion.lat, estacion.lon)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-borde px-4 py-2.5 text-center
                       font-medium hover:border-accent"
          >
            Ver en el mapa
          </a>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

/** Una fila del listado del resto de gasolineras. */
export function FilaEstacion({
  estacion,
  posicion,
}: {
  estacion: EstacionConDistancia;
  posicion: number;
}) {
  return (
    <li>
      <a
        href={enlaceMapa(estacion.lat, estacion.lon)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-alt"
      >
        <span className="w-5 shrink-0 text-center font-mono text-xs text-muted">
          {posicion}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">
            {titulo(estacion.rotulo)}
          </span>
          <span className="block truncate text-sm text-muted">
            {titulo(estacion.direccion)}
          </span>
          <span className="block text-xs text-muted">
            {titulo(estacion.municipio)} · {distancia(estacion.distanciaKm)}
            {estacion.tipoVenta === "R" && " · solo socios"}
          </span>
        </span>

        <span className="shrink-0 text-right">
          <span className="block font-mono font-bold">{precio(estacion.precio)}</span>
          <span className="block text-[11px] text-muted">€/L</span>
        </span>
      </a>
    </li>
  );
}

// ---------------------------------------------------------------------------

function Etiquetas({ estacion }: { estacion: EstacionConDistancia }) {
  const etiquetas: string[] = [];
  if (/24H/i.test(estacion.horario)) etiquetas.push("Abierta 24 h");
  // "R" = venta restringida a socios o cooperativistas.
  if (estacion.tipoVenta === "R") etiquetas.push("Solo socios");
  // Los CP acabados en "000" son comodines del dataset, no direcciones reales.
  if (estacion.cp && !estacion.cp.endsWith("000")) {
    etiquetas.push(`CP ${estacion.cp}`);
  }

  if (etiquetas.length === 0) return null;

  return (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {etiquetas.map((t) => (
        <li
          key={t}
          className="rounded-full bg-surface-alt px-2.5 py-1 text-xs text-muted"
        >
          {t}
        </li>
      ))}
    </ul>
  );
}
