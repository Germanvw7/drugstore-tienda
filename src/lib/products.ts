import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { seedProducts } from "@/data/seed-products";
import { isStoreId, StoreId } from "@/data/stores";
import { sectionOf } from "@/lib/sections";
import { AdminProduct, Product, ProductInput, StoreProduct } from "@/types";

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
  soldOutAt: string | null;
  alertName: string | null;
  createdAt: string;
  updatedAt: string;
};

// Suma a cada producto en qué locales está agotado.
const SELECT_PRODUCTS = `
  SELECT products.*, (
    SELECT GROUP_CONCAT(storeId) FROM product_stock
    WHERE productId = products.id AND stock <= 0
  ) AS soldOutAt
  FROM products`;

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
    soldOutAt: (row.soldOutAt ?? "").split(",").filter(isStoreId),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToAdminProduct(row: ProductRow): AdminProduct {
  return {
    ...rowToProduct(row),
    section: sectionOf(row.category),
    alertName: row.alertName ?? undefined,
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

// Sube cuando se agregan productos al catálogo de arranque: así una base que
// ya existía los recibe una sola vez, y no vuelven si después se eliminan.
const CATALOG_VERSION = 1;

function seedCatalog() {
  const { count } = db
    .prepare(`SELECT COUNT(*) as count FROM products`)
    .get() as { count: number };
  const version = db.pragma("user_version", { simple: true }) as number;
  if (count > 0 && version >= CATALOG_VERSION) return;

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO products (
      id, slug, name, category, description, unit, retailPrice,
      wholesalePrice, wholesaleMinQty, featured, onSale, originalPrice,
      active, alertName, createdAt, updatedAt
    ) VALUES (@id, @slug, @name, @category, @description, @unit, @retailPrice,
      @wholesalePrice, @wholesaleMinQty, @featured, @onSale, @originalPrice,
      @active, @alertName, @createdAt, @updatedAt)
    ON CONFLICT (slug) DO NOTHING`
  );

  const products =
    count === 0
      ? seedProducts
      : seedProducts.filter((p) => (p.since ?? 0) > version);
  for (const p of products) {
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
      active: p.retailPrice > 0 ? 1 : 0,
      alertName: p.alertName ?? null,
      createdAt: now,
      updatedAt: now,
    });
  }

  db.pragma(`user_version = ${CATALOG_VERSION}`);
}

db.transaction(seedCatalog).immediate();

export function listProducts(): Product[] {
  const rows = db
    .prepare(`${SELECT_PRODUCTS} ORDER BY createdAt DESC`)
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

export function listActiveProducts(): Product[] {
  const rows = db
    .prepare(`${SELECT_PRODUCTS} WHERE active = 1 ORDER BY createdAt DESC`)
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

export function listOnSaleProducts(): Product[] {
  const rows = db
    .prepare(
      `${SELECT_PRODUCTS} WHERE active = 1 AND onSale = 1 ORDER BY createdAt DESC`
    )
    .all() as ProductRow[];
  return rows.map(rowToProduct);
}

/** Con las cantidades de un local: solo para el panel. */
export function listStoreProducts(storeId: StoreId): StoreProduct[] {
  const rows = db
    .prepare(`${SELECT_PRODUCTS} ORDER BY name COLLATE NOCASE`)
    .all() as ProductRow[];
  const stock = db
    .prepare(
      `SELECT productId, stock, minStock FROM product_stock WHERE storeId = ?`
    )
    .all(storeId) as {
    productId: string;
    stock: number | null;
    minStock: number | null;
  }[];
  const byProduct = new Map(stock.map((s) => [s.productId, s]));
  return rows.map((row) => ({
    ...rowToAdminProduct(row),
    stock: byProduct.get(row.id)?.stock ?? null,
    minStock: byProduct.get(row.id)?.minStock ?? null,
  }));
}

export function getAdminProduct(id: string): AdminProduct | undefined {
  const row = db.prepare(`${SELECT_PRODUCTS} WHERE id = ?`).get(id) as
    | ProductRow
    | undefined;
  return row ? rowToAdminProduct(row) : undefined;
}

export function getProductById(id: string): Product | undefined {
  const row = db.prepare(`${SELECT_PRODUCTS} WHERE id = ?`).get(id) as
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
      originalPrice = @originalPrice, active = @active, updatedAt = @updatedAt,
      -- Si cambia el nombre, el plural del aviso de stock deja de corresponder.
      alertName = CASE WHEN name = @name THEN alertName ELSE NULL END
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
  db.transaction(() => {
    db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
    db.prepare(`DELETE FROM product_stock WHERE productId = ?`).run(id);
  }).immediate();
}
