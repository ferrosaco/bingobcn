/** El 1 de septiembre de 2027 la web sigue en este dominio. Desde el día siguiente, no. */
export const SUNSET_AFTER = "2027-09-01";
export const SUNSET_URL = "https://bingobcn.eu";

export function madridCalendarDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function shouldRedirectToSuccessor(now: Date = new Date()): boolean {
  return madridCalendarDate(now) > SUNSET_AFTER;
}
