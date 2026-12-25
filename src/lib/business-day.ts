import { storeInfo } from "@/data/store-info";

// Argentina no usa horario de verano: siempre UTC-3.
const UTC_OFFSET_HOURS = -3;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Una venta de la 1 de la mañana cuenta para la jornada que abrió el día
// anterior, porque el local cierra después de medianoche.
const SHIFT_MS = (UTC_OFFSET_HOURS - storeInfo.dayStartsAtHour) * HOUR_MS;

/** Jornada de una fecha, como "2026-12-23". */
export function businessDay(date: Date = new Date()): string {
  return new Date(date.getTime() + SHIFT_MS).toISOString().slice(0, 10);
}

export function isValidDay(day: string | undefined): day is string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Comienzo y fin (sin incluir) de la jornada, en ISO. */
export function businessDayRange(day: string): [string, string] {
  const start = Date.parse(`${day}T00:00:00Z`) - SHIFT_MS;
  return [
    new Date(start).toISOString(),
    new Date(start + DAY_MS).toISOString(),
  ];
}

/** Fecha y hora en la zona del local, sea cual sea la del servidor. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

/**
 * "hoy a las 21:00" o "vie 25/12 a las 21:00", en la zona de los locales. Va
 * el día del calendario, no la jornada: la 0:30 del viernes a la noche es sáb.
 */
export function formatWanted(iso: string): string {
  const calendarDay = (time: number) =>
    new Date(time + UTC_OFFSET_HOURS * HOUR_MS).toISOString().slice(0, 10);
  const day = calendarDay(Date.parse(iso));
  const time = formatDateTime(iso).slice(-5);
  return `${day === calendarDay(Date.now()) ? "hoy" : formatShortDay(day)} a las ${time}`;
}

/** "mié 23/12" */
export function formatShortDay(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    weekday: "short",
  });
  return `${weekday} ${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;
}

/** Con cuántos días de anticipación se avisa un vencimiento. */
export const SOON_DAYS = 15;

export function daysUntil(day: string): number {
  return Math.round((Date.parse(day) - Date.parse(businessDay())) / DAY_MS);
}

/** Para un vencimiento, según los días que faltan: "Vence en 9 días". */
export function timeLeft(days: number): string {
  if (days < 0) return `Venció hace ${-days} ${days === -1 ? "día" : "días"}`;
  if (days === 0) return "Vence hoy";
  return days === 1 ? "Vence mañana" : `Vence en ${days} días`;
}

/** "miércoles 23 de diciembre" */
export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
