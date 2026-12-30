import { redirect } from "next/navigation";
import ProductsPart from "@/components/admin/stock/ProductsPart";
import { categories } from "@/data/categories";

export const dynamic = "force-dynamic";

export default async function AdminStockPage({
  searchParams,
}: {
  searchParams: Promise<{ rubro?: string }>;
}) {
  const { rubro } = await searchParams;
  // Los descartables tienen su propia parte.
  if (rubro === "descartables") redirect("/admin/descartables");
  return (
    <ProductsPart
      section="mercaderia"
      category={categories.find((c) => c.slug === rubro)}
    />
  );
}
