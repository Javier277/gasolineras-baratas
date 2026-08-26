import type { MetadataRoute } from "next";

/**
 * Manifest de la web app. Sin esto, "Añadir a pantalla de inicio" en iOS
 * crea un simple marcador que abre el navegador con su barra de direcciones,
 * en lugar de algo que parece una app.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gasolineras baratas",
    short_name: "Gasolineras",
    description:
      "Encuentra la gasolinera más barata cerca de ti con los precios " +
      "oficiales del Ministerio.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7f9",
    theme_color: "#067a53",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
