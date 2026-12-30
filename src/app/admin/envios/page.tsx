import DeliveryForm from "@/components/admin/DeliveryForm";
import { getDeliverySettings } from "@/lib/delivery";

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Envíos
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        La página lo suma al total de cada pedido. Los ya hechos no cambian.
      </p>
      <DeliveryForm settings={await getDeliverySettings()} />
    </div>
  );
}
