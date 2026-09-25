import { NextRequest, NextResponse } from "next/server";
import { createProduct, listProducts } from "@/lib/products";
import { parseProductInput } from "@/lib/validate-product";

export async function GET() {
  return NextResponse.json({ products: listProducts() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const input = parseProductInput(body);
  if (!input) {
    return NextResponse.json(
      { error: "Datos de producto inválidos." },
      { status: 400 }
    );
  }
  const product = createProduct(input);
  return NextResponse.json({ product }, { status: 201 });
}
