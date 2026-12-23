import AdminOrdersTable from "@/components/admin/AdminOrdersTable";
import { listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminPedidosPage() {
  const orders = await listOrders();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Pedidos
      </h1>
      <p className="mt-1 text-brand-cream/60">
        {orders.length} pedido{orders.length === 1 ? "" : "s"} en total.
      </p>

      <AdminOrdersTable orders={orders} />
    </div>
  );
}
