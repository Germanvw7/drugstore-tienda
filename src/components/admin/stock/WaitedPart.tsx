import { headers } from "next/headers";
import StockTabs from "@/components/admin/StockTabs";
import WaitedProducts from "@/components/admin/WaitedProducts";
import { listWaitedProducts } from "@/lib/stock-requests";
import { StockSection } from "@/types";

export default async function WaitedPart({
  section,
}: {
  section: StockSection;
}) {
  const products = (await listWaitedProducts()).filter(
    (p) => p.section === section
  );
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {section === "descartables"
          ? "Descartables que piden y no hay"
          : "Lo que piden y no hay"}
      </h1>
      <StockTabs section={section} />
      <p className="mt-4 text-sm text-brand-cream/60">
        Clientes que dejaron su teléfono en un producto agotado. Los mensajes
        los mandás vos. Cada pedido se borra solo a los 90 días.
      </p>
      <WaitedProducts products={products} origin={`${protocol}://${host}`} />
    </div>
  );
}
