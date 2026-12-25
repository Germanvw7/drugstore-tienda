import { NextRequest, NextResponse } from "next/server";
import { isStoreId, StoreId } from "@/data/stores";
import { parseBarcodes } from "@/lib/barcode";
import { BarcodeError, setBarcodes } from "@/lib/barcodes";
import { transaction } from "@/lib/db";
import { parseQty } from "@/lib/quantity";
import { setCount } from "@/lib/stock";
import { createProduct, listProducts, setCounting } from "@/lib/products";
import { parseProductInput } from "@/lib/validate-product";

export async function GET() {
  return NextResponse.json({ products: await listProducts() });
}

export async function POST(req: NextRequest) {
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

  const counts: { storeId: StoreId; quantity: number }[] = [];
  for (const c of Array.isArray(body.initialStock) ? body.initialStock : []) {
    const quantity = parseQty(c?.quantity, "zero");
    if (!isStoreId(c?.storeId) || quantity === null) {
      return NextResponse.json(
        { error: "Revisá las cantidades de cada local." },
        { status: 400 }
      );
    }
    counts.push({ storeId: c.storeId, quantity });
  }

  try {
    const product = await transaction(async () => {
      const created = await createProduct(input);
      if (barcodes) await setBarcodes(created.id, barcodes);
      if (unitsPerBox) await setCounting(created.id, unitsPerBox);
      for (const c of counts) {
        await setCount(created.id, c.storeId, c.quantity, "Cantidad inicial");
      }
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err instanceof BarcodeError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}
