import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bingo Barcelona",
    short_name: "Bingo BCN",
    description: "Cartón de bingo de licencias para el Manga Barcelona.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#d4f2fb",
    theme_color: "#d4f2fb",
    lang: "es",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
