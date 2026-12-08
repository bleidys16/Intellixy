/**
 * Fechas "de calendario" como texto "YYYY-MM-DD", que no cambian de día según la zona horaria.
 * La fecha de examen llega como medianoche UTC, así que se toma su parte de fecha tal cual (`examDay`):
 * convertirla a hora local la correría un día hacia atrás en América.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** El día local de un instante. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function examDay(iso: string): string {
  return iso.slice(0, 10);
}

/** Medianoche local de ese día. */
export function parseDay(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(key: string, delta: number): string {
  const date = parseDay(key);
  date.setDate(date.getDate() + delta);
  return dayKey(date);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000);
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function format(key: string, options: Intl.DateTimeFormatOptions): string {
  return capitalize(new Intl.DateTimeFormat("es", options).format(parseDay(key)).replace(",", ""));
}

/** "Martes 8 de diciembre" */
export const longDay = (key: string) => format(key, { weekday: "long", day: "numeric", month: "long" });
/** "Diciembre" */
export const monthName = (key: string) => format(key, { month: "long" });
/** "Martes" */
export const weekdayName = (key: string) => format(key, { weekday: "long" });

/** Días seguidos estudiando. Hoy sin estudiar todavía no la rompe. */
export function streak(studied: ReadonlySet<string>, today: string): number {
  let day = studied.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (studied.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}
