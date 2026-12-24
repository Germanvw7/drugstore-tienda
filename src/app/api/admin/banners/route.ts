import { NextRequest, NextResponse } from "next/server";
import { createBanner, parseBannerInput } from "@/lib/banners";

export async function POST(req: NextRequest) {
  const input = parseBannerInput(await req.json().catch(() => null));
  if (!input) {
    return NextResponse.json(
      { error: "Revisá el título, el texto y las fechas." },
      { status: 400 }
    );
  }
  return NextResponse.json({ id: await createBanner(input) }, { status: 201 });
}
