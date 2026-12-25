import { NextRequest, NextResponse } from "next/server";
import { parseBarcodes } from "@/lib/barcode";
import { BarcodeError, setBarcodes } from "@/lib/barcodes";
import { transaction } from "@/lib/db";
import { parseQty } from "@/lib/quantity";
import {
  deleteProduct,
  getProductById,
  setCounting,
  updateProduct,
} from "@/lib/products";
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

  const barcodes = parseBarcodes(body.barcodes);
  if (barcodes === null) {
    return NextResponse.json(
      { error: "Un código de barras tiene 8, 12, 13 o 14 números." },
      { status: 400 }
    );
  }

  const { unitsPerBox } = body;
  if (
    unitsPerBox !== undefined &&
    unitsPerBox !== null &&
    parseQty(unitsPerBox, "positive") === null
  ) {
    return NextResponse.json(
      { error: "Revisá cuántas unidades trae la caja." },
      { status: 400 }
    );
  }

  try {
    const product = await transaction(async () => {
      if (barcodes) await setBarcodes(id, barcodes);
      if (unitsPerBox !== undefined) await setCounting(id, unitsPerBox);
      return updateProduct(id, input);
    });
    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof BarcodeError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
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
