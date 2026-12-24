import { NextRequest } from "next/server";
import { db } from "@/lib/db";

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
  await db.run(`DELETE FROM rate_limits WHERE resetAt <= ?`, [now]);
  const row = await db.get<{ count: number }>(
    `INSERT INTO rate_limits (key, count, resetAt) VALUES (?, 1, ?)
     ON CONFLICT (key) DO UPDATE SET count = count + 1
     RETURNING count`,
    [key, resetAt]
  );
  return row!.count;
}

export async function clearHits(key: string) {
  await db.run(`DELETE FROM rate_limits WHERE key = ?`, [key]);
}
