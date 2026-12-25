import StaffManager from "@/components/admin/StaffManager";
import OwnerManager from "@/components/admin/OwnerManager";
import { listOwners } from "@/lib/owners";
import { listStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Empleados
      </h1>
      <p className="mt-1 text-brand-cream/60">
        Arman los pedidos y cargan la mercadería que llega a su local. No ven
        cuánto stock hay, ni las ventas, ni los encargos.
      </p>
      <StaffManager staff={await listStaff()} />

      <h2 className="mt-12 font-display text-2xl font-extrabold text-brand-cream">
        Dueños
      </h2>
      <p className="mt-1 text-brand-cream/60">
        Una clave para cada uno, con acceso a todo el panel. En el historial de
        stock queda quién hizo cada cambio. La clave principal sigue sirviendo:
        guárdenla para emergencias.
      </p>
      <OwnerManager owners={await listOwners()} />
    </div>
  );
}
