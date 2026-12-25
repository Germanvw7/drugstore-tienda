import OfferManager from "@/components/admin/OfferManager";
import OfferTabs from "@/components/admin/OfferTabs";
import { listOffers } from "@/lib/offers";
import { listProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function AdminOfertasPage() {
  const [offers, products] = await Promise.all([listOffers(), listProducts()]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Ofertas
      </h1>
      <OfferTabs />
      <p className="mt-4 text-sm text-brand-cream/60">
        Se cobran solas en la página y en las ventas de mostrador. El 3x2 y el
        2x1 cuentan unidades del mismo producto.
      </p>
      <OfferManager
        offers={offers}
        products={products
          .filter((p) => p.retailPrice > 0)
          .sort((a, b) => a.name.localeCompare(b.name, "es"))}
      />
    </div>
  );
}
