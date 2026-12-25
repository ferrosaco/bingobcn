import type { Metadata, Viewport } from "next";
import { Lilita_One, Nunito } from "next/font/google";

import { SiteShell } from "@/components/site-shell";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-nunito",
});

const display = Lilita_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Bingo Barcelona · licencias Manga BCN",
  description:
    "Crea tu cartón de bingo de licencias para el Manga BCN. Las fotos se quedan en tu dispositivo y puedes exportar el cartón.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e7f7fc",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${nunito.variable} ${display.variable}`}>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
