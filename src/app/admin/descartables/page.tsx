import ProductsPart from "@/components/admin/stock/ProductsPart";
import { categories } from "@/data/categories";

export const dynamic = "force-dynamic";

export default function DescartablesPage() {
  return (
    <ProductsPart
      section="descartables"
      category={categories.find((c) => c.slug === "descartables")}
    />
  );
}
