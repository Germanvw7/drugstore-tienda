import Link from "next/link";
import WithdrawalList from "@/components/admin/WithdrawalList";
import { listWithdrawals } from "@/lib/withdrawals";

export const dynamic = "force-dynamic";

export default async function WithdrawalsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/admin/pedidos" className="text-sm text-brand-cream/60">
        ← Volver a pedidos
      </Link>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-cream">
        Arrepentimientos
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        Clientes que tocaron el botón de arrepentimiento. Ya tienen su código:
        respondeles dentro de las 24 horas. El pedido no se cancela solo.
      </p>
      <WithdrawalList withdrawals={await listWithdrawals()} />
    </div>
  );
}
