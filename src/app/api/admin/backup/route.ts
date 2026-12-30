import { NextRequest } from "next/server";
import { fullBackup, productSheet } from "@/lib/backup";
import { businessDay } from "@/lib/business-day";

/** Archivo para bajar: todo, o la planilla de productos. */
export async function GET(req: NextRequest) {
  const sheet = req.nextUrl.searchParams.get("planilla") === "productos";
  const name = sheet
    ? `productos-${businessDay()}.csv`
    : `copia-drugstore-${businessDay()}.json`;
  return new Response(sheet ? await productSheet() : await fullBackup(), {
    headers: {
      "Content-Type": sheet ? "text/csv; charset=utf-8" : "application/json",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
