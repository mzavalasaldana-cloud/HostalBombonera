import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { getPublicSiteUrl, isIndexingAllowed } from "@/lib/public-constants";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const allowIndexing = isIndexingAllowed();

export const metadata: Metadata = {
  metadataBase: new URL(getPublicSiteUrl()),
  title: {
    default: "Hostal La Bombonera | Chepén",
    template: "%s",
  },
  description:
    "Tu descanso, en el centro de Chepén. Habitaciones matrimoniales y dobles con cochera gratis, Wi-Fi y recepción 24 h.",
  robots: allowIndexing
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    siteName: "Hostal La Bombonera",
    locale: "es_PE",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-PE" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FBF6EE] text-[#2A1B1E] flex flex-col">
        {children}
      </body>
    </html>
  );
}
