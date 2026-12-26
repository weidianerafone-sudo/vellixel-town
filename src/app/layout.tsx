import "@fontsource/jersey-10/latin-400.css";
import "./global.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Vellixel Town",
  applicationName: "Vellixel Town",
  description: "Bangun kota Jepang zaman Edo dalam pixel art. Mulai dari dusun kecil, besarkan menjadi kota kastel.",
  appleWebApp: { capable: true, title: "Vellixel Town", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1a3357" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
