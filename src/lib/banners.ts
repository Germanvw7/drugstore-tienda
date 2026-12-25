import { nanoid } from "nanoid";
import { categories } from "@/data/categories";
import { businessDay, isValidDay } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { Banner, BannerInput } from "@/types";

const MAX_AT_HOME = 6;

/** A qué páginas de la tienda puede llevar un cartel. */
export const bannerLinks = [
  { href: "/ofertas", label: "Ofertas" },
  { href: "/productos", label: "Todos los productos" },
  ...categories.map((c) => ({
    href: `/productos?categoria=${c.slug}`,
    label: c.name,
  })),
  { href: "/locales", label: "Los locales" },
];

type BannerRow = {
  id: string;
  title: string;
  text: string | null;
  link: string | null;
  photoVersion: string | null;
  startsOn: string | null;
  endsOn: string | null;
  active: number;
};

function rowToBanner(row: BannerRow): Banner {
  return {
    id: row.id,
    title: row.title,
    text: row.text ?? undefined,
    link: row.link ?? undefined,
    image: row.photoVersion
      ? `/carteles/${row.id}/${row.photoVersion}`
      : undefined,
    startsOn: row.startsOn ?? undefined,
    endsOn: row.endsOn ?? undefined,
    active: Boolean(row.active),
  };
}

export async function listBanners(): Promise<Banner[]> {
  const rows = await db.all<BannerRow>(
    `SELECT * FROM banners ORDER BY active DESC, createdAt DESC`
  );
  return rows.map(rowToBanner);
}

/** Los que se ven hoy en el inicio, primero el más nuevo. */
export async function listHomeBanners(): Promise<Banner[]> {
  const today = businessDay();
  const rows = await db.all<BannerRow>(
    `SELECT * FROM banners WHERE active = 1
       AND COALESCE(startsOn, '') <= ? AND COALESCE(endsOn, '9999') >= ?
       ORDER BY createdAt DESC LIMIT ?`,
    [today, today, MAX_AT_HOME]
  );
  return rows.map(rowToBanner);
}

export async function createBanner(input: BannerInput): Promise<string> {
  const id = nanoid(10);
  await db.run(
    `INSERT INTO banners (id, title, text, link, startsOn, endsOn, active, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      input.title,
      input.text ?? null,
      input.link ?? null,
      input.startsOn ?? null,
      input.endsOn ?? null,
      new Date().toISOString(),
    ]
  );
  return id;
}

/** Devuelve si el cartel existía. */
export async function updateBanner(
  id: string,
  input: BannerInput
): Promise<boolean> {
  const changed = await db.run(
    `UPDATE banners SET title = ?, text = ?, link = ?, startsOn = ?, endsOn = ?
       WHERE id = ?`,
    [
      input.title,
      input.text ?? null,
      input.link ?? null,
      input.startsOn ?? null,
      input.endsOn ?? null,
      id,
    ]
  );
  return changed > 0;
}

export async function setBannerActive(
  id: string,
  active: boolean
): Promise<boolean> {
  const changed = await db.run(`UPDATE banners SET active = ? WHERE id = ?`, [
    active ? 1 : 0,
    id,
  ]);
  return changed > 0;
}

export async function deleteBanner(id: string) {
  await transaction(async () => {
    await db.run(`DELETE FROM banner_photos WHERE bannerId = ?`, [id]);
    await db.run(`DELETE FROM banners WHERE id = ?`, [id]);
  });
}

export async function saveBannerPhoto(
  id: string,
  data: Uint8Array
): Promise<boolean> {
  const version = nanoid(10);
  return transaction(async () => {
    const changed = await db.run(
      `UPDATE banners SET photoVersion = ? WHERE id = ?`,
      [version, id]
    );
    if (changed === 0) return false;
    await db.run(
      `INSERT INTO banner_photos (bannerId, version, data) VALUES (?, ?, ?)
       ON CONFLICT (bannerId) DO UPDATE SET
         version = excluded.version, data = excluded.data`,
      [id, version, data]
    );
    return true;
  });
}

export async function getBannerPhoto(
  id: string,
  version: string
): Promise<ArrayBuffer | undefined> {
  const row = await db.get<{ data: ArrayBuffer }>(
    `SELECT data FROM banner_photos WHERE bannerId = ? AND version = ?`,
    [id, version]
  );
  return row?.data;
}

/** Lee un cartel que llega por la API; null si algo no sirve. */
export function parseBannerInput(body: unknown): BannerInput | null {
  const { title, text, link, startsOn, endsOn } = (body ?? {}) as Record<
    string,
    unknown
  >;
  const optionalDay = (value: unknown) =>
    value === undefined || (typeof value === "string" && isValidDay(value));
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 60 ||
    (text !== undefined && (typeof text !== "string" || text.length > 140)) ||
    (link !== undefined && !bannerLinks.some((l) => l.href === link)) ||
    !optionalDay(startsOn) ||
    !optionalDay(endsOn) ||
    (startsOn && endsOn && startsOn > endsOn)
  ) {
    return null;
  }
  return {
    title: title.trim(),
    text: (text as string | undefined)?.trim() || undefined,
    link: link as string | undefined,
    startsOn: startsOn as string | undefined,
    endsOn: endsOn as string | undefined,
  };
}
