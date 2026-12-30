import { NextRequest } from "next/server";
import { db, transaction } from "@/lib/db";

/** La conexión de quien llama, según el servidor que publica la tienda. */
export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "desconocida"
  );
}

/** Suma un intento y dice cuántos van en ese lapso. */
export async function hit(key: string, windowMs: number): Promise<number> {
  const now = new Date().toISOString();
  const resetAt = new Date(Date.now() + windowMs).toISOString();
  return transaction(async () => {
    await db.run(`DELETE FROM rate_limits WHERE resetAt <= ?`, [now]);
    await db.run(
      `INSERT INTO rate_limits (key, count, resetAt) VALUES (?, 1, ?)
       ON CONFLICT (key) DO UPDATE SET count = count + 1`,
      [key, resetAt]
    );
    const row = await db.get<{ count: number }>(
      `SELECT count FROM rate_limits WHERE key = ?`,
      [key]
    );
    return row!.count;
  });
}

export async function clearHits(key: string) {
  await db.run(`DELETE FROM rate_limits WHERE key = ?`, [key]);
}
