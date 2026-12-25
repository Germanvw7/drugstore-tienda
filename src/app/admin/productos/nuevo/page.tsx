import ProductForm from "@/components/admin/ProductForm";
import { categories } from "@/data/categories";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ rubro?: string }>;
}) {
  const { rubro } = await searchParams;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Nuevo producto
      </h1>
      <div className="mt-6">
        <ProductForm
          defaultCategory={categories.find((c) => c.slug === rubro)?.slug}
        />
      </div>
    </div>
  );
}
