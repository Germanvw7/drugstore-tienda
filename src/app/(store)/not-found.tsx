import Link from "next/link";

export default function StoreNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold text-brand-cream">
        No encontramos esa página
      </h1>
      <p className="mt-2 text-brand-cream/60">
        Puede que el producto ya no esté a la venta o que el enlace esté mal.
      </p>
      <Link
        href="/productos"
        className="mt-6 inline-block rounded-full bg-brand-yellow px-6 py-3 font-display font-bold text-brand-ink"
      >
        Ver productos
      </Link>
    </div>
  );
}
