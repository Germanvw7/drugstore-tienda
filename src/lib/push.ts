import { generateVAPIDKeys, sendNotification } from "web-push";
import { StoreId, storeAddress } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { deliveryLabel } from "@/lib/order-labels";
import { getOrder } from "@/lib/orders";

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
type VapidKeys = { publicKey: string; privateKey: string };

const SEND_TIMEOUT_MS = 8000;
// Un aviso de hace más de una hora ya no sirve: el pedido está en la lista.
const TTL_SECONDS = 60 * 60;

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
 * Avisa una sola vez a los empleados del local que hay un pedido para armar.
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
  await sendAll(await storeTargets(order.storeId), {
    title: `Pedido nuevo de ${order.customerName.slice(0, 60)}`,
    body: `${count === 1 ? "1 producto" : `${count} productos`} · ${deliveryLabel[order.deliveryMethod]}`,
    url: `/equipo/pedidos/${order.id}`,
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
