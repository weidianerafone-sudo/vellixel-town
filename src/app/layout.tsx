import "@fontsource/jersey-10/latin-400.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Vellixel Town", description: "Bangun kota Jepang zaman Edo dalam pixel art. Mulai dari dusun kecil, besarkan menjadi kota kastel." };

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1a3357" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
