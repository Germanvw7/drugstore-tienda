import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { seedProducts } from "@/data/seed-products";
import { Product, ProductInput } from "@/types";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  retailPrice: number;
  wholesalePrice: number | null;
  wholesaleMinQty: number | null;
  featured: number;
  onSale: number;
  originalPrice: number | null;
  active: number;
  createdAt: string;
  updatedAt: string;
};

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    unit: row.unit,
    retailPrice: row.retailPrice,
    wholesalePrice: row.wholesalePrice ?? undefined,
    wholesaleMinQty: row.wholesaleMinQty ?? undefined,
    featured: Boolean(row.featured),
    onSale: Boolean(row.onSale),
    originalPrice: row.originalPrice ?? undefined,
    active: Boolean(row.active),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function uniqueSlug(base: string, ignoreId?: string): string {
  let candidate = slugify(base);
  let i = 2;
  while (true) {
    const existing = db
      .prepare(`SELECT id FROM products WHERE slug = ?`)
      .get(candidate) as { id: string } | undefined;
    if (!existing || existing.id === ignoreId) return candidate;
    candidate = `${slugify(base)}-${i}`;
    i += 1;
  }
}

function seedIfEmpty() {
  const { count } = db
    .prepare(`SELECT COUNT(*) as count FROM products`)
    .get() as { count: number };
  if (count > 0) return;

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO products (
      id, slug, name, category, description, unit, retailPrice,
      wholesalePrice, wholesaleMinQty, featured, onSale, originalPrice,
      active, createdAt, updatedAt
    ) VALUES (@id, @slug, @name, @category, @description, @unit, @retailPrice,
      @wholesalePrice, @wholesaleMinQty, @featured, @onSale, @originalPrice,
      @active, @createdAt, @updatedAt)`
  );

  const insertAll = db.transaction(() => {
    for (const p of seedProducts) {
      insert.run({
        id: nanoid(10),
        slug: p.slug,
        name: p.name,
        category: p.category,
        description: p.description,
        unit: p.unit,
        retailPrice: p.retailPrice,
        wholesalePrice: p.wholesalePrice ?? null,
        wholesaleMinQty: p.wholesaleMinQty ?? null,
        featured: p.featured ? 1 : 0,
        onSale: p.onSale ? 1 : 0,
        originalPrice: p.originalPrice ?? null,
        active: 1,
        createdAt: now,
        updatedAt: now,
      });
    }
  });
  insertAll();
}

seedIfEmpty();

export function listProducts(): Product[] {
  const rows = db
    .prepare(`SELECT * FROM products ORDER BY createdAt DESC`)
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

export function listActiveProducts(): Product[] {
  const rows = db
    .prepare(`SELECT * FROM products WHERE active = 1 ORDER BY createdAt DESC`)
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

export function listOnSaleProducts(): Product[] {
  const rows = db
    .prepare(
      `SELECT * FROM products WHERE active = 1 AND onSale = 1 ORDER BY createdAt DESC`
    )
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

export function getProductById(id: string): Product | undefined {
  const row = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as
    | ProductRow
    | undefined;
  return row ? rowToProduct(row) : undefined;
}

export function createProduct(input: ProductInput): Product {
  const now = new Date().toISOString();
  const id = nanoid(10);
  const slug = uniqueSlug(input.name);

  db.prepare(
    `INSERT INTO products (
      id, slug, name, category, description, unit, retailPrice,
      wholesalePrice, wholesaleMinQty, featured, onSale, originalPrice,
      active, createdAt, updatedAt
    ) VALUES (@id, @slug, @name, @category, @description, @unit, @retailPrice,
      @wholesalePrice, @wholesaleMinQty, @featured, @onSale, @originalPrice,
      @active, @createdAt, @updatedAt)`
  ).run({
    id,
    slug,
    name: input.name,
    category: input.category,
    description: input.description,
    unit: input.unit,
    retailPrice: input.retailPrice,
    wholesalePrice: input.wholesalePrice ?? null,
    wholesaleMinQty: input.wholesaleMinQty ?? null,
    featured: input.featured ? 1 : 0,
    onSale: input.onSale ? 1 : 0,
    originalPrice: input.originalPrice ?? null,
    active: input.active ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  });

  return getProductById(id) as Product;
}

export function updateProduct(id: string, input: ProductInput): Product {
  const existing = getProductById(id);
  if (!existing) throw new Error("Producto no encontrado");

  const slug =
    existing.name === input.name ? existing.slug : uniqueSlug(input.name, id);

  db.prepare(
    `UPDATE products SET
      slug = @slug, name = @name, category = @category, description = @description,
      unit = @unit, retailPrice = @retailPrice, wholesalePrice = @wholesalePrice,
      wholesaleMinQty = @wholesaleMinQty, featured = @featured, onSale = @onSale,
      originalPrice = @originalPrice, active = @active, updatedAt = @updatedAt
    WHERE id = @id`
  ).run({
    id,
    slug,
    name: input.name,
    category: input.category,
    description: input.description,
    unit: input.unit,
    retailPrice: input.retailPrice,
    wholesalePrice: input.wholesalePrice ?? null,
    wholesaleMinQty: input.wholesaleMinQty ?? null,
    featured: input.featured ? 1 : 0,
    onSale: input.onSale ? 1 : 0,
    originalPrice: input.originalPrice ?? null,
    active: input.active ? 1 : 0,
    updatedAt: new Date().toISOString(),
  });

  return getProductById(id) as Product;
}

export function deleteProduct(id: string): void {
  db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
}
