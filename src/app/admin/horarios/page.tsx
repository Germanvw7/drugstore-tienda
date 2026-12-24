import HoursManager from "@/components/admin/HoursManager";
import { businessDay } from "@/lib/business-day";
import { getSchedules } from "@/lib/store-hours";

export const dynamic = "force-dynamic";

export default async function AdminHorariosPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Horarios
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        Es lo que ven los clientes. Con el local cerrado igual pueden pedir, y
        la página les dice cuándo abre.
      </p>
      <HoursManager schedules={await getSchedules()} today={businessDay()} />
    </div>
  );
}
