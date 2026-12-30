import { stores } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { listStoreProducts } from "@/lib/products";

// Sin claves, sesiones ni avisos del celular: no sirven en otra base. Tampoco
// las fotos, que harían el archivo muy pesado.
const BACKUP_TABLES = [
  "products",
  "product_stock",
  "stock_movements",
  "sales",
  "orders",
  "purchases",
  "suppliers",
  "supplier_products",
  "offers",
  "offer_products",
  "coupons",
  "settings",
  "barcodes",
  "visits",
  "withdrawals",
  "banners",
  "store_hours",
  "cash_closings",
  "expirations",
  "stock_requests",
];

export async function fullBackup(): Promise<string> {
  const tables: Record<string, unknown[]> = {};
  // Todas del mismo momento, aunque se esté vendiendo.
  await transaction(async () => {
    for (const table of BACKUP_TABLES) {
      tables[table] = await db.all(`SELECT * FROM ${table}`);
    }
  });
  return JSON.stringify({ createdAt: new Date().toISOString(), tables });
}

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  // En una planilla argentina el decimal es con coma.
  if (typeof value === "number") return String(value).replace(".", ",");
  // Un nombre que empieza con = se tomaría como una fórmula.
  const text = /^[=+\-@\t]/.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

/** Productos con precios y stock, para abrir con Excel o Google. */
export async function productSheet(): Promise<string> {
  const byStore = await Promise.all(stores.map((s) => listStoreProducts(s.id)));
  const rows = byStore[0].map((p, i) => [
    p.name,
    p.category,
    p.unit,
    p.retailPrice,
    p.wholesalePrice,
    p.wholesaleMinQty,
    p.cost,
    ...byStore.map((products) => products[i].stock),
  ]);
  const header = [
    "Producto",
    "Categoría",
    "Unidad",
    "Precio",
    "Mayorista",
    "Mayorista desde",
    "Costo",
    ...stores.map((s) => `Stock ${s.address}`),
  ];
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(";"));
  // La marca del principio hace que Excel lea bien los acentos.
  return `\uFEFF${lines.join("\r\n")}`;
}
