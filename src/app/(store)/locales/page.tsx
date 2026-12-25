import type { Metadata } from "next";
import StoreStatusLabel from "@/components/StoreStatusLabel";
import WhatsAppLink from "@/components/WhatsAppLink";
import { storeInfo } from "@/data/store-info";
import { stores } from "@/data/stores";
import { addDays, businessDay, formatDay } from "@/lib/business-day";
import { formatHours, weekSummary } from "@/lib/hours";
import { getSchedules } from "@/lib/store-hours";

export const metadata: Metadata = {
  title: `Nuestros locales | ${storeInfo.name}`,
  description: `Dirección, horario y teléfono de ${stores.map((s) => s.address).join(" y de ")}.`,
};

export default async function LocalesPage() {
  const schedules = await getSchedules();
  const today = businessDay();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Nuestros locales
      </h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {stores.map((store) => {
          const { week, days } = schedules[store.id];
          const special = Object.entries(days).filter(
            ([day]) => day >= today && day <= addDays(today, 7)
          );
          return (
            <section
              key={store.id}
              className="flex flex-col gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-brand-cream">
                  {store.address}
                </h2>
                <StoreStatusLabel storeId={store.id} />
              </div>
              <dl className="grid gap-2 text-sm">
                {weekSummary(week).map((s) => (
                  <div key={s.days} className="flex justify-between gap-3">
                    <dt className="text-brand-cream">{s.days}</dt>
                    <dd className="text-brand-cream/70">{s.hours}</dd>
                  </div>
                ))}
                {special.map(([day, hours]) => (
                  <div
                    key={day}
                    className="flex justify-between gap-3 text-brand-yellow"
                  >
                    <dt className="first-letter:uppercase">{formatDay(day)}</dt>
                    <dd>{formatHours(hours)}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto flex flex-col gap-3">
                <a
                  href={`tel:${storeInfo.phone}`}
                  className="block rounded-full border border-brand-yellow/40 px-4 py-3 text-center font-semibold text-brand-yellow"
                >
                  Llamar al {storeInfo.phone}
                </a>
                <WhatsAppLink
                  href={`https://wa.me/${storeInfo.whatsappNumber}`}
                >
                  Escribir por WhatsApp
                </WhatsAppLink>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
