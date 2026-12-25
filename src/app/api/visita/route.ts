import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, readSessionToken } from "@/lib/admin-auth";
import { clientIp, hit } from "@/lib/rate-limit";
import { STAFF_COOKIE } from "@/lib/staff";
import { countSearch, countStep, isVisitStep } from "@/lib/visits";

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 150;

/** Suma uno a la cuenta del día. No guarda quién fue. */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  // Los dueños y empleados mirando su propia página no son visitas.
  const isOwn =
    req.cookies.has(STAFF_COOKIE) ||
    (await readSessionToken(req.cookies.get(ADMIN_SESSION_COOKIE)?.value)) !==
      null;
  if (isOwn) return done;

  const body = await req.json().catch(() => null);
  const isSearch =
    typeof body?.search === "string" && typeof body.found === "boolean";
  if (!isSearch && !isVisitStep(body?.step)) {
    return NextResponse.json({ error: "Dato inválido." }, { status: 400 });
  }
  if ((await hit(`visita:${clientIp(req)}`, HOUR_MS)) > MAX_PER_HOUR) {
    return done;
  }
  if (isSearch) await countSearch(body.search, body.found);
  else await countStep(body.step);
  return done;
}
