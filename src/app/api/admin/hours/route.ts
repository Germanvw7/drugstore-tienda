import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { businessDay, isValidDay } from "@/lib/business-day";
import { parseDayHours } from "@/lib/hours";
import { clearDay, saveDay, saveWeek } from "@/lib/store-hours";
import { DayHours } from "@/types";

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

const BAD_HOURS =
  "Revisá los horarios: se abre desde las 6 y se cierra a más tardar a las 6 de la madrugada.";

/** Horario de todas las semanas (`week`) o de una sola fecha (`day`). */
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const storeIds: unknown = body?.storeIds;
  if (
    !Array.isArray(storeIds) ||
    storeIds.length === 0 ||
    !storeIds.every(isStoreId)
  ) {
    return badRequest("Elegí el local.");
  }

  if (Array.isArray(body.week)) {
    const week: (DayHours | undefined)[] = body.week.map(parseDayHours);
    if (week.length !== 7 || week.includes(undefined)) {
      return badRequest(BAD_HOURS);
    }
    await saveWeek(storeIds, week as DayHours[]);
    return NextResponse.json({ ok: true });
  }

  const { day } = body;
  if (!isValidDay(day) || day < businessDay()) {
    return badRequest("Elegí un día de hoy en adelante.");
  }
  if (body.usual === true) {
    await clearDay(storeIds, day);
    return NextResponse.json({ ok: true });
  }
  const hours = parseDayHours(body.hours);
  if (hours === undefined) return badRequest(BAD_HOURS);
  await saveDay(storeIds, day, hours);
  return NextResponse.json({ ok: true });
}
