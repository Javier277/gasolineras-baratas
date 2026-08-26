import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Icono para la pantalla de inicio de iOS (apple-touch-icon).
 *
 * 180×180 es el tamaño que pide iOS. Fondo opaco y sin esquinas redondeadas
 * a propósito: iOS aplica su propia máscara y, si se la damos ya redondeada,
 * queda un borde feo.
 */
export default function AppleIcon() {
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
            width: 88,
            height: 88,
            background: "#ffffff",
            borderRadius: "50% 50% 50% 0",
            transform: "rotate(-45deg)",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
