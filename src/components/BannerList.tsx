import Link from "next/link";
import { Banner } from "@/types";

function BannerCard({ banner }: { banner: Banner }) {
  return (
    <>
      {banner.image && (
        // Ya viene achicada del panel: no hace falta next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={banner.image}
          alt=""
          className="w-2/5 shrink-0 object-cover"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col justify-center p-4 text-brand-ink">
        <span className="line-clamp-3 break-words font-display text-xl font-extrabold leading-tight">
          {banner.title}
        </span>
        {banner.text && (
          <span className="mt-1 line-clamp-3 text-sm">{banner.text}</span>
        )}
        {banner.link && (
          <span aria-hidden="true" className="mt-1 block text-sm font-bold">
            Ver más →
          </span>
        )}
      </span>
    </>
  );
}

/** Carteles que los dueños cambian desde el panel. */
export default function BannerList({ banners }: { banners: Banner[] }) {
  if (banners.length === 0) return null;
  const cardClass = "flex h-44 overflow-hidden rounded-3xl bg-[#f7c600]";
  return (
    <section
      aria-label="Novedades"
      className="mx-auto w-full max-w-6xl px-4 pt-6"
    >
      <ul className="scrollbar-thin flex snap-x snap-mandatory gap-3 overflow-x-auto">
        {banners.map((banner) => (
          <li
            key={banner.id}
            className={`shrink-0 snap-start ${
              banners.length === 1 ? "w-full md:max-w-xl" : "w-[88%] md:w-[48%]"
            }`}
          >
            {banner.link ? (
              <Link href={banner.link} className={cardClass}>
                <BannerCard banner={banner} />
              </Link>
            ) : (
              <div className={cardClass}>
                <BannerCard banner={banner} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
