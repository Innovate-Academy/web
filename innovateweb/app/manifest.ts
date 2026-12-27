import type { MetadataRoute } from "next";

const BRAND_VERSION = "3";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Innovate Academy | Academia de programación en directo",
    short_name: "Innovate Academy",
    description:
      "Nueve cursos de programación y tres packs en directo por Google Meet. Grupos reducidos, proyecto final y matrícula directa online.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b2b6b",
    icons: [
      {
        src: `/brand/favicon-innovate-192.png?v=${BRAND_VERSION}`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/brand/favicon-innovate-512.png?v=${BRAND_VERSION}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/brand/favicon-innovate-maskable-512.png?v=${BRAND_VERSION}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
