import Database from "better-sqlite3";
import path from "path";
import { seedProducts } from "@/data/seed-products";

const dbPath = path.join(process.cwd(), "data", "orders.db");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const globalForDb = globalThis as any;

export const db: Database.Database =
  globalForDb.__drugstoreDb ?? new Database(dbPath);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__drugstoreDb = db;
}

db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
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
  );

  CREATE TABLE IF NOT EXISTS products (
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
  );
`);

db.exec(`
  -- Sin fila, o con stock NULL = "sin contar" en ese local. No es cero.
  CREATE TABLE IF NOT EXISTS product_stock (
    productId TEXT NOT NULL,
    storeId TEXT NOT NULL,
    stock REAL,
    minStock REAL,
    PRIMARY KEY (productId, storeId)
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId TEXT NOT NULL,
    storeId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    type TEXT NOT NULL,
    delta REAL NOT NULL,
    stockAfter REAL NOT NULL,
    note TEXT,
    refId TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements (productId, storeId, id);
  CREATE INDEX IF NOT EXISTS idx_movements_ref ON stock_movements (refId);

  CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    createdAt TEXT NOT NULL,
    storeId TEXT NOT NULL,
    supplier TEXT NOT NULL,
    note TEXT,
    status TEXT NOT NULL,
    closedAt TEXT,
    itemsJson TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    storeId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    itemsJson TEXT NOT NULL,
    total REAL NOT NULL,
    voidedAt TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_sales_created ON sales (storeId, createdAt);
`);

// Migraciones livianas: agregan columnas nuevas si la base venía de una
// versión anterior de la app. Devuelve true si la columna no existía.
function addColumnIfMissing(table: string, name: string, ddl: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];
  if (columns.some((c) => c.name === name)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  return true;
}

// En una transacción inmediata: `next build` abre la base desde varios
// procesos a la vez y dos podrían querer agregar la misma columna.
db.transaction(() => {
  addColumnIfMissing(
    "orders",
    "status",
    `status TEXT NOT NULL DEFAULT 'nuevo'`
  );
  addColumnIfMissing(
    "orders",
    "substitutionPolicy",
    `substitutionPolicy TEXT NOT NULL DEFAULT 'consultar'`
  );
  addColumnIfMissing("orders", "mpPaymentId", `mpPaymentId TEXT`);
  addColumnIfMissing(
    "orders",
    "refundsJson",
    `refundsJson TEXT NOT NULL DEFAULT '[]'`
  );
  addColumnIfMissing(
    "orders",
    "refundedAmount",
    `refundedAmount REAL NOT NULL DEFAULT 0`
  );
  addColumnIfMissing("products", "onSale", `onSale INTEGER NOT NULL DEFAULT 0`);
  addColumnIfMissing("orders", "storeId", `storeId TEXT`);
  addColumnIfMissing("products", "originalPrice", `originalPrice REAL`);

  if (addColumnIfMissing("products", "alertName", `alertName TEXT`)) {
    const setAlertName = db.prepare(
      `UPDATE products SET alertName = ? WHERE slug = ?`
    );
    for (const p of seedProducts) {
      if (p.alertName) setAlertName.run(p.alertName, p.slug);
    }
  }
}).immediate();
