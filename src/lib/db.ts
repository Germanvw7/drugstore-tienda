import Database from "better-sqlite3";
import path from "path";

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

// Migraciones livianas: agregan columnas nuevas si la base venía de una
// versión anterior de la app.
function addColumnIfMissing(table: string, name: string, ddl: string) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];
  if (!columns.some((c) => c.name === name)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

addColumnIfMissing("orders", "status", `status TEXT NOT NULL DEFAULT 'nuevo'`);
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
addColumnIfMissing(
  "products",
  "onSale",
  `onSale INTEGER NOT NULL DEFAULT 0`
);
addColumnIfMissing("products", "originalPrice", `originalPrice REAL`);
