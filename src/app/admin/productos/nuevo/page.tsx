import ProductForm from "@/components/admin/ProductForm";

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Nuevo producto
      </h1>
      <div className="mt-6">
        <ProductForm />
      </div>
    </div>
  );
}
