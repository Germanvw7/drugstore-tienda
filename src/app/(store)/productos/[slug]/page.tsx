import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import FavoriteButton from "@/components/FavoriteButton";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import ShareButton from "@/components/ShareButton";
import { categories } from "@/data/categories";
import { stores } from "@/data/stores";
import { shelfPrice, formatCurrency } from "@/lib/price";
import { getActiveProduct, listActiveProducts } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";

const MAX_SIMILAR = 4;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getActiveProduct((await params).slug);
  if (!product) return { title: "Producto no encontrado | Drugstore" };
  const title = `${product.name} | Drugstore`;
  const description = [
    `${formatCurrency(shelfPrice(product).price)} / ${product.unit}.`,
    product.description,
  ]
    .join(" ")
    .trim();
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: product.image ?? "/icons/tienda-512.png",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getActiveProduct((await params).slug);
  if (!product) notFound();

  const category = categories.find((c) => c.slug === product.category);
  const { label } = shelfPrice(product);
  const similar = (await listActiveProducts())
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, MAX_SIMILAR);

  const absolute = (path: string) => new URL(path, siteUrl()).href;
  // Lo que Google muestra en la búsqueda. Dice si hay, nunca cuántos.
  const productData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    image: product.image && absolute(product.image),
    offers: {
      "@type": "Offer",
      url: absolute(`/productos/${product.slug}`),
      priceCurrency: "ARS",
      price: shelfPrice(product).price,
      availability: `https://schema.org/${
        product.soldOutAt.length === stores.length ? "OutOfStock" : "InStock"
      }`,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productData).replace(/</g, "\\u003c"),
        }}
      />
      <nav aria-label="Dónde estás" className="text-sm text-brand-cream/60">
        <Link href="/productos" className="hover:text-brand-cream">
          Productos
        </Link>
        {category && (
          <>
            {" / "}
            <Link
              href={`/productos?categoria=${category.slug}`}
              className="hover:text-brand-cream"
            >
              {category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="relative">
          <ProductImage
            product={product}
            className="aspect-[4/3] rounded-3xl text-9xl md:aspect-square"
          />
          <div className="absolute bottom-3 right-3">
            <FavoriteButton product={product} />
          </div>
          {label && (
            <span className="absolute left-3 top-3 rounded-full bg-brand-red px-3 py-1.5 text-sm font-extrabold text-white shadow">
              {label}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <h1 className="font-display text-3xl font-extrabold leading-tight text-brand-cream">
            {product.name}
          </h1>
          {product.description && (
            <p className="text-brand-cream/80">{product.description}</p>
          )}
          <AddToCart product={product} size="lg" />
          {product.alcohol && (
            <p className="rounded-xl border border-brand-red/40 bg-brand-red/10 px-4 py-3 text-sm text-brand-cream">
              <strong>+18.</strong> Beber con moderación. Prohibida su venta a
              menores de 18 años.
            </p>
          )}
          <ShareButton title={product.name} />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-cream">
            Parecidos
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {similar.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
