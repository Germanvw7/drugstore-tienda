import { AsyncLocalStorage } from "node:async_hooks";
import path from "node:path";
import {
  Client,
  createClient,
  InStatement,
  InValue,
  ResultSet,
  Transaction,
} from "@libsql/client";
import { migrate } from "@/lib/schema";

/** Valores que se pueden pasar a una consulta: por posición o por nombre. */
type Args = InValue[] | Record<string, InValue>;

export type Statement = { sql: string; args?: Args };

export type Db = {
  all<T>(sql: string, args?: Args): Promise<T[]>;
  get<T>(sql: string, args?: Args): Promise<T | undefined>;
  /** Devuelve cuántas filas cambió. */
  run(sql: string, args?: Args): Promise<number>;
  /**
   * Escribe muchas cosas juntas en un solo viaje a la base, todas o ninguna.
   * Con la base alojada, de a una pueden pasarse del tiempo permitido.
   */
  batch(statements: Statement[]): Promise<number>;
};

type Connection = {
  client: Client;
  ready?: Promise<void>;
  queue: Promise<unknown>;
};

// En desarrollo Next recarga los módulos: la conexión se guarda aparte para no
// abrir una nueva en cada cambio.
const globalForDb = globalThis as { __drugstoreDb?: Connection };

function openClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) {
    return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  if (process.env.VERCEL) {
    // El disco de Vercel no conserva archivos: mejor avisar que perder ventas.
    throw new Error(
      "Falta configurar la base alojada: definí TURSO_DATABASE_URL y TURSO_AUTH_TOKEN en Vercel."
    );
  }
  return createClient({
    url: `file:${path.join(process.cwd(), "data", "orders.db")}`,
  });
}

function connection(): Connection {
  return (globalForDb.__drugstoreDb ??= {
    client: openClient(),
    queue: Promise.resolve(),
  });
}

const currentTransaction = new AsyncLocalStorage<Transaction>();

function toRows<T>(result: ResultSet): T[] {
  return result.rows.map(
    (row) =>
      Object.fromEntries(result.columns.map((name, i) => [name, row[i]])) as T
  );
}

function queries(
  execute: (sql: string, args: Args) => Promise<ResultSet>,
  batch: (statements: InStatement[]) => Promise<ResultSet[]>
): Db {
  return {
    batch: async (statements) => {
      if (statements.length === 0) return 0;
      const results = await batch(
        statements.map(({ sql, args = [] }) => ({ sql, args }))
      );
      return results.reduce((sum, r) => sum + r.rowsAffected, 0);
    },
    all: async <T>(sql: string, args: Args = []) =>
      toRows<T>(await execute(sql, args)),
    get: async <T>(sql: string, args: Args = []) =>
      toRows<T>(await execute(sql, args))[0],
    run: async (sql, args = []) => (await execute(sql, args)).rowsAffected,
  };
}

/** Las escrituras de este proceso van de a una, en orden de llegada. */
function enqueue<T>(conn: Connection, job: () => Promise<T>): Promise<T> {
  const result = conn.queue.then(job);
  conn.queue = result.catch(() => {});
  return result;
}

async function runTransaction<T>(
  conn: Connection,
  fn: (tx: Transaction) => Promise<T>
): Promise<T> {
  const tx = await conn.client.transaction("write");
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } finally {
    // Si no se llegó a confirmar, cerrar deshace todo.
    tx.close();
  }
}

/** Crea o actualiza las tablas una sola vez por proceso. */
async function readyConnection(): Promise<Connection> {
  const conn = connection();
  conn.ready ??= migrate(
    queries(
      (sql, args) => conn.client.execute({ sql, args }),
      (statements) => conn.client.batch(statements, "write")
    ),
    (fn) =>
      runTransaction(conn, (tx) =>
        fn(
          queries(
            (sql, args) => tx.execute({ sql, args }),
            (statements) => tx.batch(statements)
          )
        )
      )
  ).catch((err) => {
    conn.ready = undefined; // se reintenta en el próximo pedido
    throw err;
  });
  await conn.ready;
  return conn;
}

async function execute(
  sql: string,
  args: Args,
  isWrite: boolean
): Promise<ResultSet> {
  const tx = currentTransaction.getStore();
  if (tx) return tx.execute({ sql, args });
  const conn = await readyConnection();
  const job = () => conn.client.execute({ sql, args });
  return isWrite ? enqueue(conn, job) : job();
}

async function executeBatch(statements: InStatement[]): Promise<ResultSet[]> {
  const tx = currentTransaction.getStore();
  if (tx) return tx.batch(statements);
  const conn = await readyConnection();
  return enqueue(conn, () => conn.client.batch(statements, "write"));
}

const reads = queries((sql, args) => execute(sql, args, false), executeBatch);
const writes = queries((sql, args) => execute(sql, args, true), executeBatch);

/** Dentro de `transaction`, todas las consultas usan esa transacción. */
export const db: Db = {
  all: reads.all,
  get: reads.get,
  run: writes.run,
  batch: writes.batch,
};

/**
 * Ejecuta todo o nada. Desde el principio nadie más puede escribir, así que lo
 * que se lee adentro no cambia hasta terminar. Se puede anidar.
 */
export async function transaction<T>(fn: () => Promise<T>): Promise<T> {
  if (currentTransaction.getStore()) return fn();
  const conn = await readyConnection();
  return enqueue(conn, () =>
    runTransaction(conn, (tx) => currentTransaction.run(tx, fn))
  );
}
