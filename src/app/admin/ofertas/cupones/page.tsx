import CouponManager from "@/components/admin/CouponManager";
import OfferTabs from "@/components/admin/OfferTabs";
import { listCoupons } from "@/lib/coupons";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Cupones
      </h1>
      <OfferTabs />
      <p className="mt-4 text-sm text-brand-cream/60">
        El cliente escribe el código al pedir en la página. Cada teléfono lo usa
        una sola vez. No se suma con ofertas ni con el precio mayorista.
      </p>
      <CouponManager coupons={await listCoupons()} />
    </div>
  );
}
