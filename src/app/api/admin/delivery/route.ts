import { NextRequest, NextResponse } from "next/server";
import { parseDeliverySettings, saveDeliverySettings } from "@/lib/delivery";

export async function PATCH(req: NextRequest) {
  const settings = parseDeliverySettings(await req.json().catch(() => null));
  if (!settings) {
    return NextResponse.json(
      { error: "Revisá los precios y que no haya dos barrios iguales." },
      { status: 400 }
    );
  }
  await saveDeliverySettings(settings);
  return NextResponse.json({ ok: true });
}
