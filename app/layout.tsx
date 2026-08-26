import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gasolineras baratas cerca de ti",
  description:
    "Busca por código postal o ubicación y encuentra la gasolinera más barata, " +
    "con los precios oficiales del Ministerio actualizados cada 30 minutos.",
  // Hace que iOS abra el icono de la pantalla de inicio como app, a pantalla
  // completa y sin la barra de direcciones del navegador.
  appleWebApp: {
    capable: true,
    title: "Gasolineras",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f14" },
  ],
  // Sin esto, iOS mete la interfaz bajo la isla dinámica y el borde inferior.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
