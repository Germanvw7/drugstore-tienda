import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { StoreId } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { Staff } from "@/types";

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  length: number
) => Promise<Buffer>;

export const STAFF_COOKIE = "staff_session";
export const STAFF_SESSION_SECONDS = 60 * 60 * 24 * 30;
export const MIN_STAFF_PASSWORD = 6;

const MAX_FAILURES = 5;
const LOCK_MS = 5 * 60 * 1000;

/** Error con un mensaje pensado para mostrarle a la persona. */
export class StaffError extends Error {}

type StaffRow = Staff & {
  passwordHash: string;
  failures: number;
  lockedUntil: string | null;
};

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(password, salt, 32)).toString("hex")}`;
}

async function matches(password: string, saved: string): Promise<boolean> {
  const [salt, hash] = saved.split(":");
  return timingSafeEqual(
    await scrypt(password, salt, 32),
    Buffer.from(hash, "hex")
  );
}

/** En la base queda solo la huella: con una copia no se puede entrar. */
function fingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function listStaff(): Promise<Staff[]> {
  return db.all<Staff>(
    `SELECT id, name, storeId FROM staff ORDER BY storeId, name COLLATE NOCASE`
  );
}

export async function createStaff(
  name: string,
  storeId: StoreId,
  password: string
): Promise<void> {
  const passwordHash = await hashPassword(password);
  await transaction(async () => {
    // Sin distinguir mayúsculas ni acentos: "José" y "jose" son el mismo.
    const nameKey = slugify(name);
    if (await db.get(`SELECT 1 FROM staff WHERE nameKey = ?`, [nameKey])) {
      throw new StaffError("Ya hay un empleado con ese nombre.");
    }
    await db.run(
      `INSERT INTO staff (id, name, nameKey, storeId, passwordHash) VALUES (?, ?, ?, ?, ?)`,
      [nanoid(10), name, nameKey, storeId, passwordHash]
    );
  });
}

/** Cambia la clave y cierra las sesiones abiertas con la anterior. */
export async function setStaffPassword(
  id: string,
  password: string
): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return transaction(async () => {
    const changed = await db.run(
      `UPDATE staff SET passwordHash = ?, failures = 0, lockedUntil = NULL WHERE id = ?`,
      [passwordHash, id]
    );
    await db.run(`DELETE FROM staff_sessions WHERE staffId = ?`, [id]);
    return changed > 0;
  });
}

/** Le quita el acceso en el momento, aunque tenga la sesión abierta. */
export async function deleteStaff(id: string): Promise<void> {
  await transaction(async () => {
    await db.run(`DELETE FROM staff_sessions WHERE staffId = ?`, [id]);
    await db.run(`DELETE FROM staff WHERE id = ?`, [id]);
  });
}

/** Devuelve el código de la sesión nueva. */
export async function loginStaff(
  name: string,
  password: string
): Promise<string> {
  const row = await db.get<StaffRow>(`SELECT * FROM staff WHERE nameKey = ?`, [
    slugify(name),
  ]);
  if (!row) throw new StaffError("Nombre o clave incorrectos.");
  if (row.lockedUntil && row.lockedUntil > new Date().toISOString()) {
    throw new StaffError(
      "Demasiados intentos. Esperá unos minutos y probá de nuevo."
    );
  }

  if (!(await matches(password, row.passwordHash))) {
    await db.run(
      `UPDATE staff SET
         lockedUntil = CASE WHEN failures + 1 >= ? THEN ? ELSE NULL END,
         failures = CASE WHEN failures + 1 >= ? THEN 0 ELSE failures + 1 END
       WHERE id = ?`,
      [
        MAX_FAILURES,
        new Date(Date.now() + LOCK_MS).toISOString(),
        MAX_FAILURES,
        row.id,
      ]
    );
    throw new StaffError("Nombre o clave incorrectos.");
  }

  const token = randomBytes(32).toString("hex");
  await transaction(async () => {
    await db.run(
      `UPDATE staff SET failures = 0, lockedUntil = NULL WHERE id = ?`,
      [row.id]
    );
    await db.run(`DELETE FROM staff_sessions WHERE expiresAt < ?`, [
      new Date().toISOString(),
    ]);
    await db.run(
      `INSERT INTO staff_sessions (tokenHash, staffId, expiresAt) VALUES (?, ?, ?)`,
      [
        fingerprint(token),
        row.id,
        new Date(Date.now() + STAFF_SESSION_SECONDS * 1000).toISOString(),
      ]
    );
  });
  return token;
}

export async function logoutStaff(): Promise<void> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return;
  await db.run(`DELETE FROM staff_sessions WHERE tokenHash = ?`, [
    fingerprint(token),
  ]);
}

/** Identifica la sesión abierta, si sigue siendo válida. */
export async function currentSessionHash(): Promise<string | undefined> {
  if (!(await currentStaff())) return undefined;
  return fingerprint((await cookies()).get(STAFF_COOKIE)!.value);
}

/** Quién tiene la sesión abierta. Toda ruta de /api/equipo empieza por acá. */
export async function currentStaff(): Promise<Staff | undefined> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return undefined;
  return db.get<Staff>(
    `SELECT s.id, s.name, s.storeId FROM staff_sessions t
       JOIN staff s ON s.id = t.staffId
       WHERE t.tokenHash = ? AND t.expiresAt > ?`,
    [fingerprint(token), new Date().toISOString()]
  );
}

/** Para las páginas: sin sesión, manda a la entrada. */
export async function requireStaff(): Promise<Staff> {
  return (await currentStaff()) ?? redirect("/equipo/entrar");
}
