import type { Metadata } from "next";
import MyOrders from "@/components/MyOrders";
import { listActiveProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Mis pedidos | Drugstore" };

export default async function MisPedidosPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Mis pedidos
      </h1>
      <MyOrders products={await listActiveProducts()} />
    </div>
  );
}
