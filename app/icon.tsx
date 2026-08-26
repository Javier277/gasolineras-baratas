import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/**
 * Icono de la app: una gota sobre el verde de la marca.
 *
 * Se dibuja con formas, sin texto ni emoji, para no depender de que satori
 * pueda descargar una fuente o un set de emojis durante el build.
 *
 * La gota ocupa menos de la mitad del lienzo para que siga entera dentro de
 * la zona segura cuando Android la recorta en círculo (icono "maskable").
 */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#067a53",
        }}
      >
        <div
          style={{
            width: 232,
            height: 232,
            background: "#ffffff",
            // Tres esquinas redondas y una en punta: una gota.
            borderRadius: "50% 50% 50% 0",
            transform: "rotate(-45deg)",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
