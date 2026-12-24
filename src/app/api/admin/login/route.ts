import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  checkAdminPassword,
  createSessionToken,
} from "@/lib/admin-auth";
import { clearHits, clientIp, hit } from "@/lib/rate-limit";

const MAX_FAILURES = 5;
const LOCK_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      {
        error:
          "El panel no está configurado. Definí ADMIN_PASSWORD en el archivo .env.local del servidor.",
      },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => null);
  const password = body?.password;

  // Por conexión, para que otro no pueda dejar afuera a los dueños.
  const key = `panel:${clientIp(req)}`;
  if ((await hit(key, LOCK_MS)) > MAX_FAILURES) {
    return NextResponse.json(
      { error: "Demasiados intentos. Esperá unos minutos y probá de nuevo." },
      { status: 429 }
    );
  }

  if (typeof password !== "string" || !checkAdminPassword(password)) {
    return NextResponse.json(
      { error: "Contraseña incorrecta." },
      { status: 401 }
    );
  }

  await clearHits(key);
  const token = await createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
