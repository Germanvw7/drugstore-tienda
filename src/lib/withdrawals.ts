import { customAlphabet } from "nanoid";
import { db } from "@/lib/db";
import { Withdrawal } from "@/types";

// Sin letras ni números que se confundan al dictarlo.
const newCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 8);

/** Guarda el pedido de arrepentimiento y devuelve su código. */
export async function createWithdrawal(input: {
  orderId: string;
  name: string;
  phone: string;
  note?: string;
}): Promise<string> {
  const code = newCode();
  await db.run(
    `INSERT INTO withdrawals (code, orderId, name, phone, note, createdAt)
       VALUES (?, ?, ?, ?, ?, ?)`,
    [
      code,
      input.orderId,
      input.name,
      input.phone,
      input.note ?? null,
      new Date().toISOString(),
    ]
  );
  return code;
}

/** Primero los que falta responder. */
export async function listWithdrawals(): Promise<Withdrawal[]> {
  const rows = await db.all<
    Omit<Withdrawal, "note" | "doneAt" | "known"> & {
      note: string | null;
      doneAt: string | null;
      known: number;
    }
  >(
    `SELECT w.*, EXISTS (SELECT 1 FROM orders o WHERE o.id = w.orderId) AS known
       FROM withdrawals w ORDER BY w.doneAt IS NOT NULL, w.createdAt DESC
       LIMIT 200`
  );
  return rows.map((r) => ({
    ...r,
    note: r.note ?? undefined,
    doneAt: r.doneAt ?? undefined,
    known: Boolean(r.known),
  }));
}

export async function setWithdrawalDone(code: string, done: boolean) {
  await db.run(`UPDATE withdrawals SET doneAt = ? WHERE code = ?`, [
    done ? new Date().toISOString() : null,
    code,
  ]);
}
