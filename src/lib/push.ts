import { generateVAPIDKeys, sendNotification } from "web-push";
import { StoreId, storeAddress } from "@/data/stores";
import { formatWanted } from "@/lib/business-day";
import { listExpirationAlerts, soonLimit } from "@/lib/expirations";
import { db, transaction } from "@/lib/db";
import { deliveryLabel } from "@/lib/order-labels";
import { getOrder } from "@/lib/orders";
import { currentOwner } from "@/lib/owners";
import { hashPassword, matchesPassword } from "@/lib/password";
import { formatCurrency, netTotal } from "@/lib/price";
import { screenFor } from "@/lib/sections";
import { listStockAlerts } from "@/lib/stock";

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
type VapidKeys = { publicKey: string; privateKey: string };

const SEND_TIMEOUT_MS = 8000;
// Un aviso de hace más de una hora ya no sirve: el pedido está en la lista.
const TTL_SECONDS = 60 * 60;
// Se renueva cada vez que el dueño abre el panel en ese celular.
const OWNER_DEVICE_MS = 60 * 24 * 60 * 60 * 1000;

/** Servicios de Chrome, Firefox, Safari y Edge. A otra dirección no se manda. */
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w-]+\.notify\.windows\.com)$/;

export function parsePushTarget(value: unknown): PushTarget | null {
  const sub = value as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  } | null;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (
    typeof endpoint !== "string" ||
    endpoint.length > 1000 ||
    !URL.canParse(endpoint) ||
    typeof p256dh !== "string" ||
    typeof auth !== "string" ||
    Buffer.from(p256dh, "base64url").length !== 65 ||
    Buffer.from(auth, "base64url").length < 16
  ) {
    return null;
  }
  const url = new URL(endpoint);
  return url.protocol === "https:" &&
    url.port === "" &&
    PUSH_HOSTS.test(url.hostname)
    ? { endpoint, p256dh, auth }
    : null;
}

/** Se crean solas la primera vez: no hay que configurar nada. */
export async function vapidKeys(): Promise<VapidKeys> {
  const read = () =>
    db.get<VapidKeys>(
      `SELECT publicKey, privateKey FROM push_keys WHERE id = 1`
    );
  const saved = await read();
  if (saved) return saved;
  const created = generateVAPIDKeys();
  await db.run(
    `INSERT INTO push_keys (id, publicKey, privateKey) VALUES (1, ?, ?)
     ON CONFLICT (id) DO NOTHING`,
    [created.publicKey, created.privateKey]
  );
  return (await read())!;
}

/** Queda atado a la sesión: al cerrarse, ese celular deja de recibir avisos. */
export async function savePushTarget(target: PushTarget, sessionHash: string) {
  await db.run(
    `INSERT INTO push_subscriptions (endpoint, p256dh, auth, sessionHash)
       VALUES (?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh,
       auth = excluded.auth, sessionHash = excluded.sessionHash`,
    [target.endpoint, target.p256dh, target.auth, sessionHash]
  );
}

export async function deletePushTargets(sessionHash: string) {
  await db.run(`DELETE FROM push_subscriptions WHERE sessionHash = ?`, [
    sessionHash,
  ]);
}

export async function saveOwnerDevice(target: PushTarget) {
  await db.run(
    `INSERT INTO owner_devices (endpoint, p256dh, auth, passwordHash, expiresAt, ownerId)
       VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh,
       auth = excluded.auth, passwordHash = excluded.passwordHash,
       expiresAt = excluded.expiresAt, ownerId = excluded.ownerId`,
    [
      target.endpoint,
      target.p256dh,
      target.auth,
      await hashPassword(process.env.ADMIN_PASSWORD ?? ""),
      new Date(Date.now() + OWNER_DEVICE_MS).toISOString(),
      (await currentOwner())?.id ?? null,
    ]
  );
}

export async function deleteOwnerDevice(endpoint: string) {
  await db.run(`DELETE FROM owner_devices WHERE endpoint = ?`, [endpoint]);
}

/** Los celulares de los dueños que se activaron con la clave de ahora. */
async function ownerTargets(): Promise<PushTarget[]> {
  const devices = await db.all<PushTarget & { passwordHash: string }>(
    `SELECT endpoint, p256dh, auth, passwordHash FROM owner_devices
       WHERE expiresAt > ?`,
    [new Date().toISOString()]
  );
  const password = process.env.ADMIN_PASSWORD ?? "";
  const valid = await Promise.all(
    devices.map((d) => matchesPassword(password, d.passwordHash))
  );
  return devices.filter((_, i) => valid[i]);
}

/** El sitio que manda el aviso: los servicios de push lo exigen. */
function subject(): string {
  const base = process.env.NEXT_PUBLIC_BASE_URL;
  if (base?.startsWith("https://")) return base;
  return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "drugstore.example"}`;
}

type Message = { title: string; body: string; url: string };

/** Devuelve a cuántos celulares llegó. Un aviso que falla no frena el resto. */
async function sendAll(targets: PushTarget[], message: Message) {
  if (targets.length === 0) return 0;
  const keys = await vapidKeys();
  const results = await Promise.all(
    targets.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await sendNotification(
          { endpoint, keys: { p256dh, auth } },
          JSON.stringify(message),
          {
            vapidDetails: { subject: subject(), ...keys },
            TTL: TTL_SECONDS,
            urgency: "high",
            timeout: SEND_TIMEOUT_MS,
          }
        );
        return true;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          // El celular desactivó los avisos o desinstaló el navegador.
          await db.run(`DELETE FROM push_subscriptions WHERE endpoint = ?`, [
            endpoint,
          ]);
          await deleteOwnerDevice(endpoint);
        } else {
          console.error("No se pudo mandar un aviso", status ?? err);
        }
        return false;
      }
    })
  );
  return results.filter(Boolean).length;
}

async function storeTargets(storeId: StoreId): Promise<PushTarget[]> {
  return db.all<PushTarget>(
    `SELECT p.endpoint, p.p256dh, p.auth FROM push_subscriptions p
       JOIN staff_sessions t ON t.tokenHash = p.sessionHash
       JOIN staff s ON s.id = t.staffId
       WHERE s.storeId = ? AND t.expiresAt > ?`,
    [storeId, new Date().toISOString()]
  );
}

/**
 * Avisa una sola vez a los dueños y a los empleados del local que hay un
 * pedido para armar.
 * Los de Mercado Pago avisan recién cuando está confirmado el pago.
 */
export async function notifyOrder(orderId: string) {
  const order = await transaction(async () => {
    const found = await getOrder(orderId);
    if (
      !found?.storeId ||
      found.status !== "nuevo" ||
      (found.paymentMethod === "mercadopago" && found.paymentStatus !== "paid")
    ) {
      return null;
    }
    const first = await db.run(
      `UPDATE orders SET notifiedAt = ? WHERE id = ? AND notifiedAt IS NULL`,
      [new Date().toISOString(), orderId]
    );
    return first > 0 ? { ...found, storeId: found.storeId } : null;
  });
  if (!order) return;

  const count = order.items.length;
  const title = `Pedido nuevo de ${order.customerName.slice(0, 60)}`;
  const when = order.wantedAt ? ` · Para ${formatWanted(order.wantedAt)}` : "";
  const body = `${count === 1 ? "1 producto" : `${count} productos`} · ${deliveryLabel[order.deliveryMethod]}${when}`;
  await Promise.all([
    sendAll(await storeTargets(order.storeId), {
      title,
      body,
      url: `/equipo/pedidos/${order.id}`,
    }),
    sendAll(await ownerTargets(), {
      title,
      body: `${formatCurrency(netTotal(order))} · ${body} · ${storeAddress(order.storeId)}`,
      url: `/admin/pedidos/${order.id}`,
    }),
  ]);
}

/**
 * Avisa a los dueños qué quedó por debajo de su mínimo. De cada producto avisa
 * una vez, y de nuevo recién si se repuso y volvió a bajar.
 */
export async function notifyLowStock() {
  const targets = await ownerTargets();
  if (targets.length === 0) return;
  const alerts = await transaction(async () => {
    await db.run(
      `UPDATE product_stock SET alertedAt = NULL WHERE alertedAt IS NOT NULL
         AND (stock IS NULL OR minStock IS NULL OR stock >= minStock)`
    );
    const pending = await db.all<{ productId: string; storeId: StoreId }>(
      `SELECT productId, storeId FROM product_stock
         WHERE stock < minStock AND alertedAt IS NULL`
    );
    if (pending.length === 0) return [];
    await db.run(
      `UPDATE product_stock SET alertedAt = ?
         WHERE stock < minStock AND alertedAt IS NULL`,
      [new Date().toISOString()]
    );
    const isPending = new Set(pending.map((p) => p.productId + p.storeId));
    return (await listStockAlerts()).filter((a) =>
      isPending.has(a.productId + a.storeId)
    );
  });
  if (alerts.length === 0) return;

  const [first] = alerts;
  await sendAll(
    targets,
    alerts.length === 1
      ? {
          title: first.message,
          body: storeAddress(first.storeId),
          url: `/admin/stock/${first.productId}?local=${first.storeId}`,
        }
      : {
          title: `${alerts.length} productos para reponer`,
          body: alerts
            .slice(0, 3)
            .map((a) => a.message)
            .join(". "),
          url: screenFor(alerts, "products"),
        }
  );
}

const EXPIRATIONS_EVERY_MS = 10 * 60 * 1000;
let lastExpirationCheck = 0;

/**
 * Avisa una vez de cada vencimiento que se acerca. No hay un reloj aparte: se
 * revisa cuando alguien usa la tienda o el panel.
 */
export async function notifyExpirations() {
  if (Date.now() - lastExpirationCheck < EXPIRATIONS_EVERY_MS) return;
  lastExpirationCheck = Date.now();
  const targets = await ownerTargets();
  if (targets.length === 0) return;
  const alerts = await transaction(async () => {
    const pending = await db.all<{ id: string }>(
      `SELECT id FROM expirations WHERE alertedAt IS NULL AND day <= ?`,
      [soonLimit()]
    );
    if (pending.length === 0) return [];
    await db.run(
      `UPDATE expirations SET alertedAt = ? WHERE alertedAt IS NULL AND day <= ?`,
      [new Date().toISOString(), soonLimit()]
    );
    const ids = new Set(pending.map((p) => p.id));
    return (await listExpirationAlerts()).filter((a) => ids.has(a.id));
  });
  if (alerts.length === 0) return;
  const [first] = alerts;
  await sendAll(targets, {
    title:
      alerts.length === 1
        ? first.message
        : `${alerts.length} productos por vencer`,
    body:
      alerts.length === 1
        ? storeAddress(first.storeId)
        : alerts
            .slice(0, 3)
            .map((a) => a.message)
            .join(". "),
    url: screenFor(alerts, "expirations"),
  });
}

export async function notifyWithdrawal(name: string) {
  await sendAll(await ownerTargets(), {
    title: `${name.slice(0, 60)} se arrepintió de una compra`,
    body: "Tocá para ver el pedido y responderle.",
    url: "/admin/pedidos/arrepentimientos",
  });
}

export async function sendOwnerTest(endpoint: string) {
  const targets = (await ownerTargets()).filter((t) => t.endpoint === endpoint);
  return sendAll(targets, {
    title: "Los avisos funcionan",
    body: "Así te van a llegar los pedidos y lo que haya que reponer.",
    url: "/admin",
  });
}

export async function sendTest(sessionHash: string, storeId: StoreId) {
  const targets = await db.all<PushTarget>(
    `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE sessionHash = ?`,
    [sessionHash]
  );
  return sendAll(targets, {
    title: "Los avisos funcionan",
    body: `Así te van a llegar los pedidos de ${storeAddress(storeId)}.`,
    url: "/equipo/pedidos",
  });
}
