import { notFound } from "next/navigation";
import PrintableOrder from "@/components/PrintableOrder";
import { getOrder } from "@/lib/orders";
import { toStaffOrder } from "@/lib/preparation";

export default async function AdminPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const order = await getOrder((await params).id);
  if (!order) notFound();
  return (
    <PrintableOrder
      order={toStaffOrder(order)}
      storeId={order.storeId}
      backHref={`/admin/pedidos/${order.id}`}
    />
  );
}
