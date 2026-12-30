// Pasa una copia bajada del panel a una base. Reemplaza lo que haya en ella.
// Primero hay que abrir la tienda una vez con esa base, para que cree las tablas.
//
//   TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... \
//     node scripts/restaurar-copia.mjs copia-drugstore-2026-12-24.json
import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const [file] = process.argv.slice(2);
const url = process.env.TURSO_DATABASE_URL;
if (!file || !url) {
  console.error("Falta el archivo de la copia o TURSO_DATABASE_URL.");
  process.exit(1);
}

const { tables } = JSON.parse(await readFile(file, "utf8"));
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const statements = Object.entries(tables).flatMap(([table, rows]) => [
  `DELETE FROM ${table}`,
  ...rows.map((row) => {
    const columns = Object.keys(row);
    return {
      sql: `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      args: Object.values(row),
    };
  }),
]);
// Todo junto: si algo falla, la base queda como estaba.
await client.batch(statements, "write");
for (const [table, rows] of Object.entries(tables)) {
  console.log(`${table}: ${rows.length}`);
}
