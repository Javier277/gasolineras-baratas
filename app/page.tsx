import Buscador from "./components/Buscador";
import { PRODUCTOS } from "@/lib/miteco";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Gasolineras baratas
        </h1>
        <p className="mt-1 text-sm text-muted">
          Compara el precio del combustible cerca de ti con los datos oficiales
          del Ministerio.
        </p>
      </header>

      <Buscador productos={PRODUCTOS} />

      <footer className="mt-10 border-t border-borde pt-5 text-center text-xs text-muted">
        <p>
          Datos del{" "}
          <a
            href="https://geoportalgasolineras.es/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-accent"
          >
            Geoportal de Gasolineras
          </a>{" "}
          (MITECO). Los precios los declaran las propias estaciones y pueden
          variar. Comprueba siempre el precio en el surtidor.
        </p>
      </footer>
    </main>
  );
}
