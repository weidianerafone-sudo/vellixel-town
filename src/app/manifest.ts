import type { MetadataRoute } from "next";

/** Lets phones and laptops install the game as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vellixel Town",
    short_name: "Vellixel Town",
    description: "Bangun kota Jepang zaman Edo dalam pixel art. Mulai dari dusun kecil, besarkan menjadi kota kastel.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#1a3357",
    theme_color: "#1a3357",
    categories: ["games"],
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/app/phone.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Kota kastel di HP" },
      { src: "/app/laptop.png", sizes: "1366x768", type: "image/png", form_factor: "wide", label: "Kota kastel di laptop" },
    ],
  };
}
