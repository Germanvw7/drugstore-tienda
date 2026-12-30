import { stores, StoreId } from "@/data/stores";
import { addDays, businessDay } from "@/lib/business-day";
import { DayHours, Schedule, Schedules } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];
/** Posiciones de `week`, empezando por el lunes para mostrarlas. */
export const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

export function weekdayName(weekday: number): string {
  return WEEKDAYS[weekday];
}

/** Horario de una fecha: el puntual si lo hay, si no el de todas las semanas. */
export function hoursOn(schedule: Schedule, day: string): DayHours {
  if (day in schedule.days) return schedule.days[day];
  return schedule.week[new Date(`${day}T00:00:00Z`).getUTCDay()];
}

function at(day: string, time: string): number {
  return Date.parse(`${day}T${time}:00-03:00`);
}

/** Cuándo abre y cierra. Un cierre "menor" es de la madrugada siguiente. */
function span(day: string, hours: NonNullable<DayHours>) {
  const start = at(day, hours.open);
  const end = at(day, hours.close);
  return { start, end: end <= start ? end + DAY_MS : end };
}

/** Fecha del calendario en la zona de los locales. */
function calendarDay(now: number): string {
  return new Date(now - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export type StoreStatus = { open: boolean; text: string };

/** Si un local está abierto ahora y hasta cuándo, o cuándo vuelve a abrir. */
export function storeStatus(
  schedule: Schedule,
  now: number = Date.now()
): StoreStatus {
  const today = calendarDay(now);
  // El día anterior puede seguir abierto después de medianoche.
  for (const day of [addDays(today, -1), today]) {
    const hours = hoursOn(schedule, day);
    if (!hours) continue;
    const { start, end } = span(day, hours);
    if (now >= start && now < end) {
      return { open: true, text: `Abierto hasta las ${hours.close}` };
    }
  }
  for (let i = 0; i <= 7; i++) {
    const day = addDays(today, i);
    const hours = hoursOn(schedule, day);
    if (!hours || at(day, hours.open) <= now) continue;
    const when =
      i === 0
        ? "hoy"
        : i === 1
          ? "mañana"
          : `el ${weekdayName(new Date(`${day}T00:00:00Z`).getUTCDay())}`;
    return { open: false, text: `Cerrado, abre ${when} a las ${hours.open}` };
  }
  return { open: false, text: "Cerrado" };
}

const SLOT_MS = 30 * 60 * 1000;

/**
 * Horas que se pueden elegir para un pedido, hoy y mañana, cada media hora.
 * Media hora es lo mínimo para armarlo, desde ahora o desde que abre.
 */
export function timeSlots(
  schedule: Schedule,
  now: number = Date.now()
): { day: string; times: string[] }[] {
  const today = businessDay(new Date(now));
  return [today, addDays(today, 1)].flatMap((day) => {
    const hours = hoursOn(schedule, day);
    if (!hours) return [];
    const { start, end } = span(day, hours);
    const times: string[] = [];
    const first = Math.ceil(Math.max(start, now) / SLOT_MS + 1) * SLOT_MS;
    for (let t = first; t < end; t += SLOT_MS) {
      times.push(new Date(t).toISOString());
    }
    return times.length > 0 ? [{ day, times }] : [];
  });
}

export function formatHours(hours: DayHours): string {
  return hours ? `${hours.open} a ${hours.close} hs` : "Cerrado";
}

export function sameHours(a: DayHours, b: DayHours): boolean {
  return a?.open === b?.open && a?.close === b?.close;
}

/** Junta los días seguidos con el mismo horario: "Lunes a jueves". */
export function weekSummary(
  week: DayHours[]
): { days: string; hours: string }[] {
  const groups: number[][] = [];
  for (const weekday of MONDAY_FIRST) {
    const last = groups.at(-1);
    if (last && sameHours(week[last[0]], week[weekday])) last.push(weekday);
    else groups.push([weekday]);
  }
  return groups.map((group) => {
    const first = weekdayName(group[0]);
    const last = weekdayName(group.at(-1)!);
    const days =
      group.length === 1
        ? first
        : `${first} ${group.length === 2 ? "y" : "a"} ${last}`;
    return {
      days: days[0].toUpperCase() + days.slice(1),
      hours: formatHours(week[group[0]]),
    };
  });
}

/** Los locales agrupados por horario: uno solo si todos coinciden. */
export function groupStores(
  schedules: Schedules
): { storeIds: StoreId[]; schedule: Schedule }[] {
  const groups = new Map<string, StoreId[]>();
  for (const { id } of stores) {
    const { week, days } = schedules[id];
    const key = JSON.stringify([
      week.map(formatHours),
      Object.keys(days)
        .sort()
        .map((day) => [day, formatHours(days[day])]),
    ]);
    groups.set(key, [...(groups.get(key) ?? []), id]);
  }
  return [...groups.values()].map((storeIds) => ({
    storeIds,
    schedule: schedules[storeIds[0]],
  }));
}

/**
 * Lee el horario de un día que llega por la API; undefined si no sirve. Entre
 * las 6 y las 6 porque ahí cambia la jornada: así dos días no se pisan.
 */
export function parseDayHours(value: unknown): DayHours | undefined {
  if (value === null) return null;
  const { open, close } = (value ?? {}) as Record<string, unknown>;
  const isTime = (t: unknown): t is string =>
    typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  if (!isTime(open) || !isTime(close) || open < "06:00") return undefined;
  return close > open || close <= "06:00" ? { open, close } : undefined;
}
