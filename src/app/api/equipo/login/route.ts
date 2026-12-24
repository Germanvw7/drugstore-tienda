import { NextRequest, NextResponse } from "next/server";
import {
  loginStaff,
  STAFF_COOKIE,
  STAFF_SESSION_SECONDS,
  StaffError,
} from "@/lib/staff";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (typeof body?.name !== "string" || typeof body?.password !== "string") {
    return NextResponse.json(
      { error: "Ingresá tu nombre y tu clave." },
      { status: 400 }
    );
  }
  try {
    const token = await loginStaff(
      body.name.slice(0, 80),
      body.password.slice(0, 200)
    );
    const res = NextResponse.json({ ok: true });
    res.cookies.set(STAFF_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: STAFF_SESSION_SECONDS,
    });
    return res;
  } catch (err) {
    if (err instanceof StaffError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    throw err;
  }
}
