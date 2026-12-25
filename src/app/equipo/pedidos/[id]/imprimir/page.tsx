import { notFound } from "next/navigation";
import PrintableOrder from "@/components/PrintableOrder";
import { getStaffOrder } from "@/lib/preparation";
import { requireStaff } from "@/lib/staff";

export default async function StaffPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireStaff();
  const order = await getStaffOrder((await params).id, staff.storeId);
  if (!order) notFound();
  return (
    <PrintableOrder
      order={order}
      storeId={staff.storeId}
      backHref={`/equipo/pedidos/${order.id}`}
    />
  );
}
