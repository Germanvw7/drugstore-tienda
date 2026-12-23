import Link from "next/link";
import { stores } from "@/data/stores";
import { storeInfo } from "@/data/store-info";
import { categories } from "@/data/categories";

export default function Footer() {
  return (
    <footer
      id="contacto"
      className="border-t border-brand-yellow/15 bg-brand-black-soft"
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <h3 className="font-display text-lg font-bold text-brand-yellow">
            {storeInfo.name}
          </h3>
          <p className="mt-1 text-sm text-brand-cream/70">
            {storeInfo.tagline}
          </p>
          <ul className="mt-3 text-sm text-brand-cream/70">
            {stores.map((s) => (
              <li key={s.id}>📍 {s.address}</li>
            ))}
          </ul>
          <p className="text-sm text-brand-cream/70">📞 {storeInfo.phone}</p>
          <a
            href={storeInfo.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm text-brand-yellow hover:underline"
          >
            Seguinos en Instagram
          </a>
        </div>

        <div>
          <h4 className="font-display font-bold text-brand-cream">Horarios</h4>
          <ul className="mt-2 space-y-1 text-sm text-brand-cream/70">
            {storeInfo.schedule.map((s) => (
              <li key={s.days}>
                <span className="text-brand-cream/90">{s.days}:</span> {s.hours}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-brand-cream">
            Categorías
          </h4>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link
              href="/ofertas"
              className="rounded-full bg-brand-black px-3 py-1 text-xs font-semibold text-brand-red hover:underline"
            >
              🔥 Ofertas
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/productos?categoria=${c.slug}`}
                className="rounded-full bg-brand-black px-3 py-1 text-xs text-brand-cream/70 hover:text-brand-yellow"
              >
                {c.emoji} {c.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-brand-yellow/10 px-4 py-4 text-center text-xs text-brand-cream/40">
        © {new Date().getFullYear()} {storeInfo.name}. Todos los derechos
        reservados.
      </div>
    </footer>
  );
}
