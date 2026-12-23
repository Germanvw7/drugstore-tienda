import { NextRequest, NextResponse } from "next/server";
import { deleteProduct, getProductById, updateProduct } from "@/lib/products";
import { parseProductInput } from "@/lib/validate-product";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!(await getProductById(id))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const input = parseProductInput(body);
  if (!input) {
    return NextResponse.json(
      {
        error:
          "Datos de producto inválidos. Revisá el nombre y el precio: sin precio no se puede mostrar en la tienda.",
      },
      { status: 400 }
    );
  }

  const product = await updateProduct(id, input);
  return NextResponse.json({ product });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!(await getProductById(id))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  await deleteProduct(id);
  return NextResponse.json({ ok: true });
}
