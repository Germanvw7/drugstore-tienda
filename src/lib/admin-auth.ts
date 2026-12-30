export const ADMIN_SESSION_COOKIE = "admin_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

// Firma con Web Crypto (en vez de node:crypto) para que también funcione en
// el runtime Edge del middleware, no solo en las rutas API (Node.js).

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret) {
    throw new Error(
      "Falta configurar ADMIN_PASSWORD (y opcionalmente ADMIN_SESSION_SECRET) en el entorno."
    );
  }
  return secret;
}

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected) && password === expected;
}

/** `subject` dice de quién es; vacío es la clave principal. */
export async function createSessionToken(subject = ""): Promise<string> {
  const exp = Date.now() + SESSION_DURATION_MS;
  const payload = subject ? `${exp}:${subject}` : String(exp);
  const key = await getKey();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return `${payload}.${toHex(signature)}`;
}

/** De quién es la sesión, o null si no vale. */
export async function readSessionToken(
  token: string | undefined | null
): Promise<string | null> {
  if (!token) return null;
  const [payload, signatureHex] = token.split(".");
  if (!payload || !signatureHex) return null;

  const signatureBytes = fromHex(signatureHex);
  if (!signatureBytes) return null;

  try {
    const key = await getKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes as BufferSource,
      new TextEncoder().encode(payload)
    );
    if (!valid) return null;
  } catch {
    return null;
  }

  const [exp, ...subject] = payload.split(":");
  return Date.now() < Number(exp) ? subject.join(":") : null;
}
