import type { Metadata } from "next";
import type { ReactNode } from "react";
import { after } from "next/server";
import { notifyExpirations } from "@/lib/push";
import { releaseUnpaidOrders } from "@/lib/payments";
import { storeAddress } from "@/data/stores";
import { currentStaff } from "@/lib/staff";
import StaffNav from "@/components/equipo/StaffNav";

export const metadata: Metadata = {
  title: "Equipo | Drugstore",
  // Se instala en el celular del empleado como una aplicación aparte.
  manifest: "/equipo.webmanifest",
  appleWebApp: { capable: true, title: "Equipo" },
  icons: { apple: "/icons/panel-180.png" },
  robots: { index: false, follow: false },
};

export default async function StaffLayout({
  children,
}: {
  children: ReactNode;
}) {
  const staff = await currentStaff();
  if (staff) {
    after(releaseUnpaidOrders);
    after(notifyExpirations);
  }
  return (
    <div className="flex min-h-screen flex-col">
      {staff && (
        <StaffNav name={staff.name} address={storeAddress(staff.storeId)} />
      )}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
