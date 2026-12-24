import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { Baloo_2, Inter } from "next/font/google";
import "./globals.css";
import { storeInfo } from "@/data/store-info";
import { siteUrl } from "@/lib/site-url";
import { themeInitScript } from "@/lib/theme-constants";

const baloo = Baloo_2({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  openGraph: {
    siteName: storeInfo.name,
    locale: "es_AR",
    type: "website",
    images: "/icons/tienda-512.png",
  },
  title: `${storeInfo.name} | ${storeInfo.tagline}`,
  description:
    "Kiosco, almacén, bebidas y comida. Pedí online por menor o por mayor y retirá en el local o recibilo por envío a domicilio.",
  appleWebApp: { capable: true, title: storeInfo.name },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      className={`${baloo.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-brand-black text-brand-cream">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        {children}
      </body>
    </html>
  );
}
