import type { ReactNode } from "react";
import type { Metadata } from "next";
import AdminNav from "@/components/admin/AdminNav";
import StockAlerts from "@/components/admin/StockAlerts";

export const metadata: Metadata = {
  title: "Panel de administración | Drugstore",
  // Se instala en el celular como una aplicación aparte de la tienda.
  manifest: "/panel.webmanifest",
  appleWebApp: { capable: true, title: "Panel" },
  icons: { apple: "/icons/panel-180.png" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AdminNav />
      <StockAlerts />
      <main className="flex-1">{children}</main>
    </div>
  );
}
