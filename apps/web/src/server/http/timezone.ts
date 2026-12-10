/** La zona que manda el cliente (ej. "America/Bogota"); si no es válida, UTC. */
export function validTimeZone(value: string | null): string {
  if (!value || !/^[A-Za-z0-9_+\-/]{1,64}$/.test(value)) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}
