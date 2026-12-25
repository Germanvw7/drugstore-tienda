import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";
import { businessDay } from "@/lib/business-day";
import { slugify } from "@/lib/slug";
import { isStoreId, StoreId } from "@/data/stores";
import { sectionOf } from "@/lib/sections";
import {
  AdminProduct,
  Product,
  ProductInput,
  StaffProduct,
  StoreProduct,
} from "@/types";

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
  alcohol: number;
  soldOutAt: string | null;
  promo: Product["promo"] | null;
  promoUntil: string | null;
  alertName: string | null;
  photoVersion: string | null;
  unitsPerBox: number | null;
  countByBox: number;
  cost: number | null;
  barcodes: string | null;
  createdAt: string;
  updatedAt: string;
};

const BARCODES = `(
  SELECT GROUP_CONCAT(code) FROM barcodes WHERE productId = products.id
)`;

// Suma a cada producto en qué locales está agotado y su oferta de hoy.
function selectProducts(): string {
  const today = `'${businessDay()}'`;
  const offer = (column: string) => `(
    SELECT ${column} FROM offer_products op
    JOIN offers o ON o.id = op.offerId AND o.active = 1
      AND COALESCE(o.startsOn, ${today}) <= ${today}
      AND COALESCE(o.endsOn, ${today}) >= ${today}
    WHERE op.productId = products.id
  )`;
  return `
    SELECT products.*, (
      SELECT GROUP_CONCAT(storeId) FROM product_stock
      WHERE productId = products.id AND stock <= 0
    ) AS soldOutAt,
    ${BARCODES} AS barcodes,
    ${offer("COALESCE(o.percent, o.kind)")} AS promo,
    ${offer("o.endsOn")} AS promoUntil
    FROM products`;
}

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    unit: row.unit,
    image: row.photoVersion
      ? `/fotos/${row.id}/${row.photoVersion}`
      : undefined,
    retailPrice: row.retailPrice,
    wholesalePrice: row.wholesalePrice ?? undefined,
    wholesaleMinQty: row.wholesaleMinQty ?? undefined,
    featured: Boolean(row.featured),
    onSale: Boolean(row.onSale),
    originalPrice: row.originalPrice ?? undefined,
    promo: row.promo ?? undefined,
    promoUntil: row.promoUntil ?? undefined,
    active: Boolean(row.active),
    alcohol: Boolean(row.alcohol),
    soldOutAt: (row.soldOutAt ?? "").split(",").filter(isStoreId),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToAdminProduct(row: ProductRow): AdminProduct {
  return {
    ...rowToProduct(row),
    section: sectionOf(row.category),
    unitsPerBox: row.unitsPerBox ?? undefined,
    countByBox: Boolean(row.countByBox),
    cost: row.cost ?? undefined,
    barcodes: row.barcodes?.split(",") ?? [],
    alertName: row.alertName ?? undefined,
  };
}

/** Forma la dirección del producto. No cambia más, así los enlaces siguen. */
async function uniqueSlug(base: string): Promise<string> {
  let candidate = slugify(base);
  let i = 2;
  while (true) {
    const existing = (await db.get(`SELECT id FROM products WHERE slug = ?`, [
      candidate,
    ])) as { id: string } | undefined;
    if (!existing) return candidate;
    candidate = `${slugify(base)}-${i}`;
    i += 1;
  }
}

export async function listProducts(): Promise<Product[]> {
  const rows = (await db.all(
    `${selectProducts()} ORDER BY createdAt DESC`
  )) as ProductRow[];
  return rows.map(rowToProduct);
}

/** Con los datos internos: solo para el panel. */
export async function listAdminProducts(): Promise<AdminProduct[]> {
  const rows = await db.all<ProductRow>(
    `${selectProducts()} ORDER BY name COLLATE NOCASE`
  );
  return rows.map(rowToAdminProduct);
}

export async function listActiveProducts(): Promise<Product[]> {
  const rows = (await db.all(
    `${selectProducts()} WHERE active = 1 ORDER BY createdAt DESC`
  )) as ProductRow[];
  return rows.map(rowToProduct);
}

/** Para que un empleado elija qué llegó: sin precios ni cantidades. */
export async function listStaffProducts(): Promise<StaffProduct[]> {
  const rows = await db.all<
    Omit<StaffProduct, "barcodes"> & { barcodes: string | null }
  >(
    `SELECT id, name, unit, unitsPerBox, ${BARCODES} AS barcodes
       FROM products ORDER BY name COLLATE NOCASE`
  );
  return rows.map((r) => ({ ...r, barcodes: r.barcodes?.split(",") ?? [] }));
}

/** Con las cantidades de un local: solo para el panel. */
export async function listStoreProducts(
  storeId: StoreId
): Promise<StoreProduct[]> {
  const rows = (await db.all(
    `${selectProducts()} ORDER BY name COLLATE NOCASE`
  )) as ProductRow[];
  const stock = (await db.all(
    `SELECT productId, stock, minStock FROM product_stock WHERE storeId = ?`,
    [storeId]
  )) as {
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

export async function getAdminProduct(
  id: string
): Promise<AdminProduct | undefined> {
  const row = (await db.get(`${selectProducts()} WHERE id = ?`, [id])) as
    | ProductRow
    | undefined;
  return row ? rowToAdminProduct(row) : undefined;
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const row = (await db.get(`${selectProducts()} WHERE id = ?`, [id])) as
    | ProductRow
    | undefined;
  return row ? rowToProduct(row) : undefined;
}

/** Un producto a la vista en la tienda, por su dirección. */
export async function getActiveProduct(
  slug: string
): Promise<Product | undefined> {
  const row = await db.get<ProductRow>(
    `${selectProducts()} WHERE slug = ? AND active = 1`,
    [slug]
  );
  return row ? rowToProduct(row) : undefined;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const now = new Date().toISOString();
  const id = nanoid(10);
  const slug = await uniqueSlug(input.name);

  await db.run(
    `INSERT INTO products (
      id, slug, name, category, description, unit, retailPrice,
      wholesalePrice, wholesaleMinQty, featured, onSale, originalPrice,
      active, alcohol, createdAt, updatedAt
    ) VALUES (@id, @slug, @name, @category, @description, @unit, @retailPrice,
      @wholesalePrice, @wholesaleMinQty, @featured, @onSale, @originalPrice,
      @active, @alcohol, @createdAt, @updatedAt)`,
    {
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
      alcohol: input.alcohol ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    }
  );

  return (await getProductById(id)) as Product;
}

export async function updateProduct(
  id: string,
  input: ProductInput
): Promise<Product> {
  const existing = await getProductById(id);
  if (!existing) throw new Error("Producto no encontrado");

  await db.run(
    `UPDATE products SET
      name = @name, category = @category, description = @description,
      unit = @unit, retailPrice = @retailPrice, wholesalePrice = @wholesalePrice,
      wholesaleMinQty = @wholesaleMinQty, featured = @featured, onSale = @onSale,
      originalPrice = @originalPrice, active = @active, alcohol = @alcohol, updatedAt = @updatedAt,
      -- Si cambia el nombre, el plural del aviso de stock deja de corresponder.
      alertName = CASE WHEN name = @name THEN alertName ELSE NULL END
    WHERE id = @id`,
    {
      id,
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
      alcohol: input.alcohol ? 1 : 0,
      updatedAt: new Date().toISOString(),
    }
  );

  return (await getProductById(id)) as Product;
}

/** Si su stock se muestra en cajas de tantas unidades, o por unidad (null). */
export async function setCounting(id: string, unitsPerBox: number | null) {
  await db.run(
    `UPDATE products SET countByBox = ?, unitsPerBox = COALESCE(?, unitsPerBox)
       WHERE id = ?`,
    [unitsPerBox === null ? 0 : 1, unitsPerBox, id]
  );
}

export type PriceChange = {
  id: string;
  retailPrice?: number;
  wholesalePrice?: number;
  cost?: number | null; // null lo borra
};

/**
 * Guarda precios y costos nuevos. El que no tenía precio pasa a verse en la
 * tienda.
 */
export async function updatePrices(changes: PriceChange[]): Promise<number> {
  return transaction(async () => {
    let updated = 0;
    for (const change of changes) {
      updated += await db.run(
        `UPDATE products SET
          active = CASE WHEN retailPrice <= 0 AND @retailPrice > 0
            THEN 1 ELSE active END,
          retailPrice = COALESCE(@retailPrice, retailPrice),
          wholesalePrice = COALESCE(@wholesalePrice, wholesalePrice),
          cost = CASE WHEN @hasCost THEN @cost ELSE cost END,
          updatedAt = @updatedAt
        WHERE id = @id`,
        {
          id: change.id,
          retailPrice: change.retailPrice ?? null,
          wholesalePrice: change.wholesalePrice ?? null,
          hasCost: change.cost === undefined ? 0 : 1,
          cost: change.cost ?? null,
          updatedAt: new Date().toISOString(),
        }
      );
    }
    return updated;
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await transaction(async () => {
    await db.run(`DELETE FROM products WHERE id = ?`, [id]);
    await db.run(`DELETE FROM product_stock WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM offer_products WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM product_photos WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM supplier_products WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM stock_requests WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM expirations WHERE productId = ?`, [id]);
    await db.run(`DELETE FROM barcodes WHERE productId = ?`, [id]);
  });
}
