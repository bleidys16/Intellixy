import type { MetadataRoute } from "next";

/** Lo que usa el teléfono al instalar la app en la pantalla de inicio. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Intellixy",
    short_name: "Intellixy",
    description: "Tu material. Tu aprendizaje.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#fef8f0",
    theme_color: "#fef8f0",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
