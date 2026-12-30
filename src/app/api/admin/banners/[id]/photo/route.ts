import { NextRequest, NextResponse } from "next/server";
import { saveBannerPhoto } from "@/lib/banners";
import { readPhoto } from "@/lib/product-photos";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const data = await readPhoto(req);
  if (data instanceof Response) return data;
  if (!(await saveBannerPhoto((await params).id, data))) {
    return NextResponse.json(
      { error: "Ese cartel ya no existe." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
