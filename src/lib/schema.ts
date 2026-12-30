import { nanoid } from "nanoid";
import { seedProducts } from "@/data/seed-products";
import type { Db, Statement } from "@/lib/db";

// Hay que subirla con cada cambio de tablas o de catálogo: mientras coincida
// con la guardada en la base, no se vuelve a revisar nada.
const SCHEMA_VERSION = 20;

const TABLES = [
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    createdAt TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    customerEmail TEXT,
    deliveryMethod TEXT NOT NULL,
    address TEXT,
    notes TEXT,
    paymentMethod TEXT NOT NULL,
    paymentStatus TEXT NOT NULL,
    itemsJson TEXT NOT NULL,
    subtotal REAL NOT NULL,
    deliveryFee REAL NOT NULL,
    total REAL NOT NULL,
    mpPreferenceId TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'unidad',
    retailPrice REAL NOT NULL,
    wholesalePrice REAL,
    wholesaleMinQty INTEGER,
    featured INTEGER NOT NULL DEFAULT 0,
    onSale INTEGER NOT NULL DEFAULT 0,
    originalPrice REAL,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS product_stock (
    productId TEXT NOT NULL,
    storeId TEXT NOT NULL,
    stock REAL,
    minStock REAL,
    PRIMARY KEY (productId, storeId)
  )`,
  `CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId TEXT NOT NULL,
    storeId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    type TEXT NOT NULL,
    delta REAL NOT NULL,
    stockAfter REAL NOT NULL,
    note TEXT,
    refId TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements (productId, storeId, id)`,
  `CREATE INDEX IF NOT EXISTS idx_movements_ref ON stock_movements (refId)`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    createdAt TEXT NOT NULL,
    storeId TEXT NOT NULL,
    supplier TEXT NOT NULL,
    note TEXT,
    status TEXT NOT NULL,
    closedAt TEXT,
    itemsJson TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    storeId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    itemsJson TEXT NOT NULL,
    total REAL NOT NULL,
    voidedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS product_photos (
    productId TEXT PRIMARY KEY,
    version TEXT NOT NULL,
    data BLOB NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    nameKey TEXT NOT NULL UNIQUE,
    storeId TEXT NOT NULL,
    passwordHash TEXT NOT NULL,
    failures INTEGER NOT NULL DEFAULT 0,
    lockedUntil TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS staff_sessions (
    tokenHash TEXT PRIMARY KEY,
    staffId TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_keys (
    id INTEGER PRIMARY KEY,
    publicKey TEXT NOT NULL,
    privateKey TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    sessionHash TEXT NOT NULL
  )`,
  // Celulares de los dueños. La clave va con hash: si la cambian, no sirven más.
  `CREATE TABLE IF NOT EXISTS owner_devices (
    endpoint TEXT PRIMARY KEY,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    passwordHash TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    resetAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    percent REAL,
    active INTEGER NOT NULL,
    createdAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS owners (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    nameKey TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS barcodes (
    code TEXT PRIMARY KEY,
    productId TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_barcodes_product ON barcodes (productId)`,
  // Solo cuentas por día: no guarda quién fue.
  `CREATE TABLE IF NOT EXISTS visits (
    day TEXT NOT NULL,
    kind TEXT NOT NULL,
    key TEXT NOT NULL DEFAULT '',
    count INTEGER NOT NULL,
    PRIMARY KEY (day, kind, key)
  )`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS withdrawals (
    code TEXT PRIMARY KEY,
    orderId TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    note TEXT,
    createdAt TEXT NOT NULL,
    doneAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    percent REAL,
    amount REAL,
    minTotal REAL NOT NULL,
    firstOnly INTEGER NOT NULL,
    maxUses INTEGER,
    endsOn TEXT,
    active INTEGER NOT NULL,
    createdAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS banners (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    text TEXT,
    link TEXT,
    photoVersion TEXT,
    startsOn TEXT,
    endsOn TEXT,
    active INTEGER NOT NULL,
    createdAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS banner_photos (
    bannerId TEXT PRIMARY KEY,
    version TEXT NOT NULL,
    data BLOB NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS offer_products (
    offerId TEXT NOT NULL,
    productId TEXT NOT NULL,
    PRIMARY KEY (productId, offerId)
  )`,
  `CREATE TABLE IF NOT EXISTS store_hours (
    storeId TEXT NOT NULL,
    day TEXT NOT NULL,
    open TEXT,
    close TEXT,
    PRIMARY KEY (storeId, day)
  )`,
  `CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT,
    note TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS supplier_products (
    supplierId TEXT NOT NULL,
    productId TEXT NOT NULL,
    PRIMARY KEY (supplierId, productId)
  )`,
  `CREATE TABLE IF NOT EXISTS expirations (
    id TEXT PRIMARY KEY,
    productId TEXT NOT NULL,
    storeId TEXT NOT NULL,
    day TEXT NOT NULL,
    quantity REAL
  )`,
  `CREATE TABLE IF NOT EXISTS stock_requests (
    id TEXT PRIMARY KEY,
    productId TEXT NOT NULL,
    storeId TEXT,
    phone TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cash_closings (
    storeId TEXT NOT NULL,
    day TEXT NOT NULL,
    opening REAL NOT NULL,
    withdrawn REAL NOT NULL,
    counted REAL NOT NULL,
    expected REAL NOT NULL,
    note TEXT,
    closedAt TEXT NOT NULL,
    PRIMARY KEY (storeId, day)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sales_created ON sales (storeId, createdAt)`,
];

/** Columnas que se agregaron después de la primera versión de la app. */
const ADDED_COLUMNS: [table: string, column: string, type: string][] = [
  ["orders", "status", "TEXT NOT NULL DEFAULT 'nuevo'"],
  ["orders", "substitutionPolicy", "TEXT NOT NULL DEFAULT 'consultar'"],
  ["orders", "mpPaymentId", "TEXT"],
  ["orders", "refundsJson", "TEXT NOT NULL DEFAULT '[]'"],
  ["orders", "refundedAmount", "REAL NOT NULL DEFAULT 0"],
  ["products", "onSale", "INTEGER NOT NULL DEFAULT 0"],
  ["orders", "storeId", "TEXT"],
  ["products", "originalPrice", "REAL"],
  ["products", "alertName", "TEXT"],
  ["products", "photoVersion", "TEXT"],
  ["products", "unitsPerBox", "REAL"],
  ["orders", "preparationJson", "TEXT NOT NULL DEFAULT '{}'"],
  ["orders", "preparedBy", "TEXT"],
  ["orders", "deliveredBy", "TEXT"],
  ["orders", "notifiedAt", "TEXT"],
  ["orders", "cashWith", "REAL"],
  ["stock_movements", "staffName", "TEXT"],
  ["orders", "missingAmount", "REAL NOT NULL DEFAULT 0"],
  ["orders", "expiredAt", "TEXT"],
  ["products", "alcohol", "INTEGER NOT NULL DEFAULT 0"],
  ["sales", "paymentMethod", "TEXT"],
  ["orders", "collectedAt", "TEXT"],
  ["offers", "startsOn", "TEXT"],
  ["products", "cost", "REAL"],
  ["orders", "costsJson", "TEXT"],
  ["offers", "endsOn", "TEXT"],
  ["product_stock", "alertedAt", "TEXT"],
  ["orders", "couponCode", "TEXT"],
  ["orders", "discount", "REAL"],
  ["orders", "wantedAt", "TEXT"],
  ["owner_devices", "ownerId", "TEXT"],
  ["products", "countByBox", "INTEGER NOT NULL DEFAULT 0"],
  ["expirations", "alertedAt", "TEXT"],
];

async function savedVersion(db: Db): Promise<number> {
  const table = await db.get(
    `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'meta'`
  );
  if (!table) return 0;
  const row = await db.get<{ value: number }>(
    `SELECT value FROM meta WHERE key = 'schema'`
  );
  return row?.value ?? 0;
}

/** Lo que hace falta para sumar las columnas que no están. */
async function missingColumns(db: Db): Promise<Statement[]> {
  const rows = await db.all<{ name: string }>(
    `SELECT t.name || '.' || c.name AS name
       FROM sqlite_master t, pragma_table_info(t.name) c WHERE t.type = 'table'`
  );
  const existing = new Set(rows.map((r) => r.name));
  const statements: Statement[] = [];
  for (const [table, column, type] of ADDED_COLUMNS) {
    if (existing.has(`${table}.${column}`)) continue;
    statements.push({
      sql: `ALTER TABLE ${table} ADD COLUMN ${column} ${type}`,
    });
    if (column === "alertName") {
      for (const p of seedProducts) {
        if (!p.alertName) continue;
        statements.push({
          sql: `UPDATE products SET alertName = ? WHERE slug = ?`,
          args: [p.alertName, p.slug],
        });
      }
    }
    if (column === "collectedAt") {
      // De los pedidos viejos no se sabe cuándo se cobraron.
      statements.push({
        sql: `UPDATE orders SET collectedAt = createdAt WHERE paymentStatus = 'paid'
           OR (paymentMethod = 'efectivo' AND status = 'entregado')`,
      });
    }
    if (column === "alcohol") {
      for (const p of seedProducts.filter((p) => p.alcohol)) {
        statements.push({
          sql: `UPDATE products SET alcohol = 1 WHERE slug = ?`,
          args: [p.slug],
        });
      }
    }
  }
  return statements;
}

/**
 * Carga el catálogo de arranque en una base vacía. A una que ya tenía
 * productos solo le agrega los de versiones nuevas, una única vez: si después
 * se eliminan, no vuelven.
 */
function seedCatalog(isEmpty: boolean, version: number): Statement[] {
  const now = new Date().toISOString();
  return seedProducts
    .filter((p) => isEmpty || (p.since ?? 0) > version)
    .map((p) => ({
      sql: `INSERT INTO products (
      id, slug, name, category, description, unit, retailPrice,
      wholesalePrice, wholesaleMinQty, featured, onSale, originalPrice,
      active, alcohol, alertName, createdAt, updatedAt
    ) VALUES (@id, @slug, @name, @category, @description, @unit, @retailPrice,
      @wholesalePrice, @wholesaleMinQty, @featured, @onSale, @originalPrice,
      @active, @alcohol, @alertName, @createdAt, @updatedAt)
    ON CONFLICT (slug) DO NOTHING`,
      args: {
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
        alcohol: p.alcohol ? 1 : 0,
        alertName: p.alertName ?? null,
        createdAt: now,
        updatedAt: now,
      },
    }));
}

// Sobre columnas agregadas: se crean después de sumarlas.
const LATE_INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (createdAt)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_collected ON orders (storeId, collectedAt)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_coupon ON orders (couponCode)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status, createdAt)`,
];

/** Deja la base al día. Si dos procesos arrancan juntos, el segundo espera. */
export async function migrate(
  db: Db,
  transaction: (fn: (tx: Db) => Promise<void>) => Promise<void>
) {
  if ((await savedVersion(db)) >= SCHEMA_VERSION) return;
  await transaction(async (tx) => {
    const version = await savedVersion(tx);
    if (version >= SCHEMA_VERSION) return;
    // Todo en pocos viajes: la base alojada corta una transacción larga.
    await tx.batch(TABLES.map((sql) => ({ sql })));
    const isEmpty = !(await tx.get(`SELECT 1 FROM products LIMIT 1`));
    const statements: Statement[] = [
      ...(await missingColumns(tx)),
      ...LATE_INDEXES.map((sql) => ({ sql })),
      ...seedCatalog(isEmpty, version),
    ];
    if (version < 13) {
      // Los proveedores eran solo un nombre escrito en cada encargo.
      statements.push({
        sql: `INSERT OR IGNORE INTO suppliers (id, name)
           SELECT id, supplier FROM purchases ORDER BY createdAt DESC`,
      });
    }
    statements.push({
      sql: `INSERT INTO meta (key, value) VALUES ('schema', ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
      args: [SCHEMA_VERSION],
    });
    await tx.batch(statements);
  });
}
