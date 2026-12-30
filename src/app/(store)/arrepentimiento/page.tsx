import type { Metadata } from "next";
import WithdrawalForm from "@/components/WithdrawalForm";
import { storeInfo } from "@/data/store-info";

export const metadata: Metadata = {
  title: `Botón de arrepentimiento | ${storeInfo.name}`,
};

export default async function WithdrawalPage({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>;
}) {
  const { pedido } = await searchParams;
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Botón de arrepentimiento
      </h1>
      <p className="mt-2 text-brand-cream/80">
        Si compraste en esta página, podés arrepentirte dentro de los 10 días
        corridos desde que recibiste el pedido. No hace falta explicar por qué.
      </p>
      <p className="mt-2 text-sm text-brand-cream/60">
        No vale para productos perecederos, ni para lo que ya usaste o
        consumiste, ni para compras para revender.
      </p>
      <WithdrawalForm
        orderId={typeof pedido === "string" ? pedido.slice(0, 40) : ""}
      />
    </div>
  );
}
