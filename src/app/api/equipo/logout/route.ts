import { NextResponse } from "next/server";
import { logoutStaff, STAFF_COOKIE } from "@/lib/staff";

export async function POST() {
  await logoutStaff();
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(STAFF_COOKIE);
  return res;
}
