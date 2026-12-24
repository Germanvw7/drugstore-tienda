import BannerManager from "@/components/admin/BannerManager";
import OfferTabs from "@/components/admin/OfferTabs";
import { bannerLinks, listBanners } from "@/lib/banners";

export const dynamic = "force-dynamic";

export default async function BannersPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Carteles
      </h1>
      <OfferTabs />
      <p className="mt-4 text-sm text-brand-cream/60">
        Se ven en el inicio de la tienda, primero el más nuevo. Un cartel solo
        avisa: para que se cobre distinto, armá la oferta.
      </p>
      <BannerManager banners={await listBanners()} links={bannerLinks} />
    </div>
  );
}
