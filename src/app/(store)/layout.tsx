import type { ReactNode } from "react";
import { after } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppFloatButton from "@/components/WhatsAppFloatButton";
import VisitTracker from "@/components/VisitTracker";
import HoursProvider from "@/components/HoursProvider";
import { getDeliverySettings } from "@/lib/delivery";
import { getSchedules } from "@/lib/store-hours";
import OwnerBar from "@/components/OwnerBar";
import CartSync from "@/components/CartSync";
import { releaseUnpaidOrders } from "@/lib/payments";
import { notifyExpirations } from "@/lib/push";
import { currentOwner } from "@/lib/owners";
import { getPopular } from "@/lib/popular";
import { listActiveProducts } from "@/lib/products";

// El menú sale de la base: sin esto, las páginas que Next genera en el build
// (como el checkout) mostrarían las categorías de ese momento.
export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: {
  children: ReactNode;
}) {
  after(releaseUnpaidOrders);
  after(notifyExpirations);
  const [products, { companions }, schedules, delivery, owner] =
    await Promise.all([
      listActiveProducts(),
      getPopular(),
      getSchedules(),
      getDeliverySettings(),
      currentOwner(),
    ]);

  return (
    <HoursProvider schedules={schedules}>
      {owner && <OwnerBar />}
      <Header products={products} />
      <main className="flex-1">{children}</main>
      <Footer schedules={schedules} />
      <CartSync products={products} />
      <CartDrawer
        products={products}
        companions={companions}
        delivery={delivery}
      />
      <WhatsAppFloatButton />
      <VisitTracker />
    </HoursProvider>
  );
}
