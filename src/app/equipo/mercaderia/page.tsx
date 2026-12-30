import LoadForm from "@/components/equipo/LoadForm";
import { formatDateTime } from "@/lib/business-day";
import { listStaffProducts } from "@/lib/products";
import { formatQty } from "@/lib/quantity";
import { requireStaff } from "@/lib/staff";
import { listStaffLoads } from "@/lib/stock";

export const dynamic = "force-dynamic";

export default async function StaffLoadPage() {
  const staff = await requireStaff();
  const [products, loads] = await Promise.all([
    listStaffProducts(),
    listStaffLoads(staff.name, staff.storeId),
  ]);

  return (
    <>
      <h1 className="font-display text-2xl font-extrabold text-brand-cream">
        Cargar mercadería
      </h1>
      <LoadForm products={products} />
      {loads.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold text-brand-yellow">
            Lo último que cargaste
          </h2>
          <ul className="mt-2 divide-y divide-brand-yellow/10 text-sm">
            {loads.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 py-2.5">
                <span className="text-brand-cream">
                  {l.name}
                  {l.note && (
                    <span className="block text-xs text-brand-cream/60">
                      {l.note}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <strong className="text-brand-cream">
                    +{formatQty(l.quantity)}
                  </strong>
                  <span className="block text-xs text-brand-cream/60">
                    {formatDateTime(l.createdAt)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-brand-cream/60">
            ¿Te equivocaste? Avisale al dueño para que lo corrija.
          </p>
        </section>
      )}
    </>
  );
}
