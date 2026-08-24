"use client";

import { useCallback, useRef, useState } from "react";
import type { Resultado } from "@/lib/buscar";
import type { Producto } from "@/lib/miteco";
import { Destacada, FilaEstacion, Resumen } from "./Resultados";

const RADIOS = [3, 5, 10, 20, 50];

type Estado =
  | { fase: "inicio" }
  | { fase: "cargando" }
  | { fase: "error"; mensaje: string }
  | { fase: "listo"; datos: Resultado };

export default function Buscador({ productos }: { productos: Producto[] }) {
  const [cp, setCp] = useState("");
  const [producto, setProducto] = useState("1");
  const [radio, setRadio] = useState(10);
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });
  const [localizando, setLocalizando] = useState(false);

  // Descarta respuestas de búsquedas que el usuario ya ha sustituido.
  const peticion = useRef(0);

  const consultar = useCallback(
    async (query: URLSearchParams) => {
      const id = ++peticion.current;
      setEstado({ fase: "cargando" });
      try {
        const res = await fetch(`/api/gasolineras?${query}`);
        const datos = await res.json();
        if (id !== peticion.current) return;
        if (!res.ok) {
          setEstado({
            fase: "error",
            mensaje: datos?.error ?? "No se ha podido completar la búsqueda.",
          });
          return;
        }
        setEstado({ fase: "listo", datos });
      } catch {
        if (id !== peticion.current) return;
        setEstado({
          fase: "error",
          mensaje: "Sin conexión con el servidor. Revisa tu conexión a internet.",
        });
      }
    },
    [],
  );

  function buscarPorCP(e: React.FormEvent) {
    e.preventDefault();
    const limpio = cp.trim();
    if (!/^\d{5}$/.test(limpio)) {
      setEstado({
        fase: "error",
        mensaje: "Escribe un código postal español de 5 dígitos. Por ejemplo, 28015.",
      });
      return;
    }
    consultar(
      new URLSearchParams({ cp: limpio, producto, radio: String(radio) }),
    );
  }

  function buscarPorUbicacion() {
    if (!("geolocation" in navigator)) {
      setEstado({
        fase: "error",
        mensaje: "Tu navegador no permite compartir la ubicación. Usa el código postal.",
      });
      return;
    }
    setLocalizando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocalizando(false);
        setCp("");
        consultar(
          new URLSearchParams({
            lat: String(pos.coords.latitude),
            lon: String(pos.coords.longitude),
            producto,
            radio: String(radio),
          }),
        );
      },
      (err) => {
        setLocalizando(false);
        const mensajes: Record<number, string> = {
          1: "Has denegado el acceso a tu ubicación. Puedes buscar por código postal.",
          2: "No se ha podido determinar tu ubicación. Prueba con el código postal.",
          3: "La localización ha tardado demasiado. Prueba con el código postal.",
        };
        setEstado({
          fase: "error",
          mensaje: mensajes[err.code] ?? "No se ha podido obtener tu ubicación.",
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  /** Al cambiar combustible o radio, repite la última búsqueda con lo nuevo. */
  function rebuscar(cambios: { producto?: string; radio?: number }) {
    const nuevoProducto = cambios.producto ?? producto;
    const nuevoRadio = cambios.radio ?? radio;
    if (cambios.producto !== undefined) setProducto(cambios.producto);
    if (cambios.radio !== undefined) setRadio(cambios.radio);

    if (estado.fase !== "listo") return;
    const { origen } = estado.datos;
    const base: Record<string, string> =
      origen.tipo === "cp" && origen.cp
        ? { cp: origen.cp }
        : { lat: String(origen.lat), lon: String(origen.lon) };
    consultar(
      new URLSearchParams({
        ...base,
        producto: nuevoProducto,
        radio: String(nuevoRadio),
      }),
    );
  }

  const campo =
    "w-full rounded-xl border border-borde bg-surface px-4 py-3 text-base " +
    "outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

  // Los selects van a media columna: menos padding para que no recorten el texto.
  const selector =
    "w-full rounded-xl border border-borde bg-surface px-2.5 py-3 text-sm " +
    "outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

  return (
    <div className="space-y-6">
      {/* ---------------- Formulario ---------------- */}
      <section className="rounded-2xl border border-borde bg-surface p-4 shadow-sm sm:p-5">
        <form onSubmit={buscarPorCP} className="space-y-3">
          <div className="flex gap-2">
            <input
              value={cp}
              onChange={(e) => setCp(e.target.value.replace(/\D/g, "").slice(0, 5))}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="Código postal"
              aria-label="Código postal"
              className={campo}
            />
            <button
              type="submit"
              disabled={estado.fase === "cargando"}
              className="shrink-0 rounded-xl bg-accent px-5 py-3 font-semibold text-white
                         transition-opacity hover:opacity-90 disabled:opacity-50
                         dark:text-[#062018]"
            >
              Buscar
            </button>
          </div>

          <button
            type="button"
            onClick={buscarPorUbicacion}
            disabled={localizando || estado.fase === "cargando"}
            className="flex w-full items-center justify-center gap-2 rounded-xl border
                       border-borde bg-surface-alt px-4 py-3 font-medium
                       transition-colors hover:border-accent disabled:opacity-50"
          >
            <span aria-hidden>📍</span>
            {localizando ? "Localizando…" : "Usar mi ubicación"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">
                Combustible
              </span>
              <select
                value={producto}
                onChange={(e) => rebuscar({ producto: e.target.value })}
                className={selector}
              >
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">
                Radio
              </span>
              <select
                value={radio}
                onChange={(e) => rebuscar({ radio: Number(e.target.value) })}
                className={selector}
              >
                {RADIOS.map((r) => (
                  <option key={r} value={r}>
                    {r} km
                  </option>
                ))}
              </select>
            </label>
          </div>
        </form>
      </section>

      {/* ---------------- Resultados ---------------- */}
      {estado.fase === "inicio" && <Bienvenida />}
      {estado.fase === "cargando" && <Esqueleto />}
      {estado.fase === "error" && (
        <Aviso tono="error" titulo="Vaya" texto={estado.mensaje} />
      )}
      {estado.fase === "listo" && (
        <Listado datos={estado.datos} onAmpliar={(r) => rebuscar({ radio: r })} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Listado({
  datos,
  onAmpliar,
}: {
  datos: Resultado;
  onAmpliar: (radio: number) => void;
}) {
  if (datos.estaciones.length === 0) {
    const sugerido = datos.sugerenciaRadioKm;
    const opcion = sugerido ? RADIOS.find((r) => r >= sugerido) : undefined;
    return (
      <Aviso
        tono="neutro"
        titulo="Sin resultados"
        texto={
          sugerido
            ? `No hay gasolineras con ${datos.producto.nombre} en ${datos.radioKm} km. La más cercana está a unos ${sugerido} km.`
            : `No hay gasolineras con ${datos.producto.nombre} en esta zona.`
        }
      >
        {opcion && (
          <button
            onClick={() => onAmpliar(opcion)}
            className="mt-3 rounded-lg bg-accent px-4 py-2 text-sm font-semibold
                       text-white hover:opacity-90 dark:text-[#062018]"
          >
            Ampliar a {opcion} km
          </button>
        )}
      </Aviso>
    );
  }

  const [masBarata, ...resto] = datos.estaciones;

  return (
    <div className="space-y-4">
      <Resumen datos={datos} />
      <Destacada estacion={masBarata} ahorro50L={datos.ahorro50L} />

      {resto.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
            Otras cercanas
          </h2>
          <ul className="divide-y divide-borde overflow-hidden rounded-2xl border
                         border-borde bg-surface">
            {resto.map((e, i) => (
              <FilaEstacion key={e.id} estacion={e} posicion={i + 2} />
            ))}
          </ul>
        </section>
      )}

      {datos.totalEnRadio > datos.estaciones.length && (
        <p className="px-1 text-center text-xs text-muted">
          Mostrando las {datos.estaciones.length} más baratas de{" "}
          {datos.totalEnRadio} gasolineras en {datos.radioKm} km.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Bienvenida() {
  return (
    <div className="rounded-2xl border border-dashed border-borde px-6 py-10 text-center">
      <p className="text-4xl" aria-hidden>
        ⛽
      </p>
      <p className="mt-3 font-medium">Busca por código postal o ubicación</p>
      <p className="mt-1 text-sm text-muted">
        Precios oficiales del Ministerio, actualizados cada 30 minutos.
      </p>
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="esqueleto space-y-4" aria-busy="true" aria-label="Buscando">
      <div className="h-6 rounded-lg bg-surface-alt" />
      <div className="h-40 rounded-2xl bg-surface-alt" />
      <div className="h-14 rounded-xl bg-surface-alt" />
      <div className="h-14 rounded-xl bg-surface-alt" />
      <div className="h-14 rounded-xl bg-surface-alt" />
    </div>
  );
}

function Aviso({
  tono,
  titulo,
  texto,
  children,
}: {
  tono: "error" | "neutro";
  titulo: string;
  texto: string;
  children?: React.ReactNode;
}) {
  const esError = tono === "error";
  return (
    <div
      role={esError ? "alert" : undefined}
      className={`rounded-2xl border p-5 text-center ${
        esError
          ? "border-danger/30 bg-danger-soft"
          : "border-borde bg-surface"
      }`}
    >
      <p className={`font-semibold ${esError ? "text-danger" : ""}`}>{titulo}</p>
      <p className="mt-1 text-sm text-muted">{texto}</p>
      {children}
    </div>
  );
}
