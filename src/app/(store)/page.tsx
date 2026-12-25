import Link from "next/link";
import { CardIcon, DeliveryIcon, ShopIcon } from "@/components/icons";
import BannerList from "@/components/BannerList";
import BuyAgain from "@/components/BuyAgain";
import ProductCard from "@/components/ProductCard";
import { listHomeBanners } from "@/lib/banners";
import { getDeliverySettings } from "@/lib/delivery";
import { deliverySummary } from "@/lib/delivery-fee";
import { getPopular } from "@/lib/popular";
import { isOnOffer } from "@/lib/price";
import { listActiveProducts } from "@/lib/products";
import { categories } from "@/data/categories";
import { stores } from "@/data/stores";
import { storeInfo } from "@/data/store-info";

// Con menos productos que estos, la sección se ve vacía y no se muestra.
const MIN_BEST_SELLERS = 4;

// Lee la base en cada request: sin esto, Next serviría esta página
// pre-generada en el build y no vería productos u ofertas nuevas hasta el
// próximo deploy.
export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await listActiveProducts();
  const delivery = await getDeliverySettings();
  const { bestSellers } = await getPopular();
  const best = bestSellers
    .flatMap((id) => products.find((p) => p.id === id) ?? [])
    .filter((p) => p.soldOutAt.length < stores.length)
    .slice(0, 6);
  const featured = products.filter((p) => p.featured).slice(0, 6);
  const onSale = products.filter(isOnOffer).slice(0, 6);

  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b border-brand-yellow/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(247,198,0,0.12),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(225,29,46,0.18),transparent_40%)]" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 py-7 md:gap-5 md:py-14">
          <h1 className="max-w-2xl font-display text-[1.9rem] font-extrabold leading-[1.1] text-brand-cream md:text-5xl">
            Pedí online y retirá{" "}
            <span className="text-brand-yellow">en tu esquina</span>
          </h1>
          <p className="max-w-xl text-[15px] text-brand-cream/75 md:text-lg">
            Golosinas, bebidas, comida, limpieza y descartables. Por menor o por
            mayor{delivery.enabled && ", también con envío a tu casa"}.
          </p>
          <Link
            href="/productos"
            className="mt-1 rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink transition-transform hover:scale-105"
          >
            Ver productos
          </Link>
        </div>
      </section>

      <BannerList banners={await listHomeBanners()} />

      <BuyAgain products={products} />

      <section className="mx-auto w-full max-w-6xl px-4 pb-2 pt-6">
        <h2 className="font-display text-xl font-bold text-brand-cream md:text-2xl">
          Categorías
        </h2>
        <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-6 lg:grid-cols-11">
          {categories
            .filter((c) => products.some((p) => p.category === c.slug))
            .map((c) => (
              <Link
                key={c.slug}
                href={`/productos?categoria=${c.slug}`}
                className="group flex min-w-0 flex-col items-center gap-1.5 text-center"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: c.tint }}
                  className="flex aspect-square w-full max-w-20 items-center justify-center rounded-2xl text-3xl transition-transform group-hover:scale-105"
                >
                  {c.emoji}
                </span>
                <span className="text-xs font-semibold leading-tight text-brand-cream/90">
                  {c.name}
                </span>
              </Link>
            ))}
        </div>
      </section>

      {onSale.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-4 py-6 md:py-9">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-brand-cream">
              Ofertas
            </h2>
            <Link
              href="/ofertas"
              className="text-sm font-semibold text-brand-red hover:underline"
            >
              Ver todas →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {onSale.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {best.length >= MIN_BEST_SELLERS && (
        <section className="mx-auto w-full max-w-6xl px-4 py-6 md:py-9">
          <h2 className="font-display text-2xl font-bold text-brand-cream">
            Lo más vendido
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {best.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-4 py-6 md:py-9">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-brand-cream">
              Destacados
            </h2>
            <Link
              href="/productos"
              className="text-sm font-semibold text-brand-yellow hover:underline"
            >
              Ver todo →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section
        id="mayoristas"
        className="mx-auto w-full max-w-6xl px-4 py-6 md:py-9"
      >
        <div className="grid gap-6 rounded-3xl border border-brand-yellow/15 bg-brand-black-soft p-6 md:grid-cols-2 md:p-10">
          <div>
            <span className="rounded-full bg-brand-red/20 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-red">
              Para comercios
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-brand-cream md:text-3xl">
              Precios mayoristas por cantidad
            </h2>
            <p className="mt-2 text-brand-cream/70">
              En los productos marcados con precio mayorista, al llegar a la
              cantidad mínima el precio se actualiza automáticamente en tu
              carrito. Ideal para kioscos, almacenes y locales de comida.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-3">
            <Link
              href="/productos"
              className="rounded-full bg-brand-yellow px-6 py-3 text-center font-display font-bold text-brand-ink transition-transform hover:scale-105"
            >
              Ver catálogo mayorista
            </Link>
            <a
              href={`https://wa.me/${storeInfo.whatsappNumber}?text=${encodeURIComponent(
                "Hola! Quiero hacer un pedido por mayor."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-brand-cream/30 px-6 py-3 text-center font-display font-bold text-brand-cream hover:border-brand-yellow hover:text-brand-yellow"
            >
              Hablar con nosotros
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-6 md:py-9">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-brand-yellow/10 bg-brand-black-soft p-5">
            <p className="text-xl text-brand-yellow">
              <ShopIcon />
            </p>
            <h3 className="mt-2 font-display font-bold text-brand-cream">
              Retiro en el local
            </h3>
            <p className="mt-1 text-sm text-brand-cream/60">
              {stores.map((s) => s.address).join(" · ")}
            </p>
          </div>
          {delivery.enabled && (
            <div className="rounded-2xl border border-brand-yellow/10 bg-brand-black-soft p-5">
              <p className="text-xl text-brand-yellow">
                <DeliveryIcon />
              </p>
              <h3 className="mt-2 font-display font-bold text-brand-cream">
                Envío a domicilio
              </h3>
              <p className="mt-1 text-sm text-brand-cream/60">
                {deliverySummary(delivery)}
              </p>
            </div>
          )}
          <div className="rounded-2xl border border-brand-yellow/10 bg-brand-black-soft p-5">
            <p className="text-xl text-brand-yellow">
              <CardIcon />
            </p>
            <h3 className="mt-2 font-display font-bold text-brand-cream">
              Pagá como quieras
            </h3>
            <p className="mt-1 text-sm text-brand-cream/60">
              Mercado Pago, transferencia o efectivo al retirar.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
