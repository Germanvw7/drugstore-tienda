import { createHash } from "node:crypto";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  checkAdminPassword,
  createSessionToken,
  readSessionToken,
} from "@/lib/admin-auth";
import { db, transaction } from "@/lib/db";
import { hashPassword, matchesPassword } from "@/lib/password";
import { slugify } from "@/lib/slug";
import { nameTaken } from "@/lib/staff";
import { Owner } from "@/types";

export const MIN_OWNER_PASSWORD = 8;

type OwnerRow = Owner & { passwordHash: string };

/** Error con un mensaje pensado para mostrarle a la persona. */
export class OwnerError extends Error {}

/** Va en la sesión: si le cambian la clave, las sesiones viejas no sirven. */
function passwordMark(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

export async function listOwners(): Promise<Owner[]> {
  return db.all<Owner>(
    `SELECT id, name FROM owners ORDER BY name COLLATE NOCASE`
  );
}

async function findByPassword(password: string): Promise<OwnerRow | undefined> {
  const rows = await db.all<OwnerRow>(`SELECT * FROM owners`);
  const matches = await Promise.all(
    rows.map((r) => matchesPassword(password, r.passwordHash))
  );
  return rows.find((_, i) => matches[i]);
}

/** Se entra solo con la clave, así que no puede haber dos iguales. */
async function assertFree(password: string, ownId?: string) {
  const used = await findByPassword(password);
  if (checkAdminPassword(password) || (used && used.id !== ownId)) {
    throw new OwnerError("Esa clave no se puede usar. Elegí otra.");
  }
}

export async function createOwner(name: string, password: string) {
  await assertFree(password);
  const passwordHash = await hashPassword(password);
  await transaction(async () => {
    const nameKey = slugify(name);
    if (await nameTaken(nameKey)) {
      throw new OwnerError("Ya hay alguien con ese nombre.");
    }
    await db.run(
      `INSERT INTO owners (id, name, nameKey, passwordHash) VALUES (?, ?, ?, ?)`,
      [nanoid(10), name, nameKey, passwordHash]
    );
  });
}

/** Cierra sus sesiones y deja de avisar en sus celulares. */
export async function setOwnerPassword(
  id: string,
  password: string
): Promise<boolean> {
  await assertFree(password, id);
  const passwordHash = await hashPassword(password);
  return transaction(async () => {
    await db.run(`DELETE FROM owner_devices WHERE ownerId = ?`, [id]);
    const changed = await db.run(
      `UPDATE owners SET passwordHash = ? WHERE id = ?`,
      [passwordHash, id]
    );
    return changed > 0;
  });
}

export async function deleteOwner(id: string) {
  await transaction(async () => {
    await db.run(`DELETE FROM owner_devices WHERE ownerId = ?`, [id]);
    await db.run(`DELETE FROM owners WHERE id = ?`, [id]);
  });
}

/** Devuelve la sesión nueva, o null si la clave no es de nadie. */
export async function loginOwner(password: string): Promise<string | null> {
  if (checkAdminPassword(password)) return createSessionToken();
  const owner = await findByPassword(password);
  return owner
    ? createSessionToken(`${owner.id}:${passwordMark(owner.passwordHash)}`)
    : null;
}

/**
 * De quién es una sesión del panel, o null si no vale. Con la clave principal
 * no se sabe quién es: vuelve sin nombre.
 */
export async function sessionOwner(
  token: string | undefined
): Promise<Partial<Owner> | null> {
  const subject = await readSessionToken(token);
  if (subject === null) return null;
  if (subject === "") return {};
  const [id, mark] = subject.split(":");
  const row = await db.get<OwnerRow>(`SELECT * FROM owners WHERE id = ?`, [id]);
  return row && passwordMark(row.passwordHash) === mark
    ? { id: row.id, name: row.name }
    : null;
}

export async function currentOwner(): Promise<Partial<Owner> | null> {
  return sessionOwner((await cookies()).get(ADMIN_SESSION_COOKIE)?.value);
}
