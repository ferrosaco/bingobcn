export function relativeTime(iso: string, now = Date.now()): string {
  const elapsed = Math.max(0, now - new Date(iso).getTime());
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;

  const units: { size: number; one: string; many: string }[] = [
    { size: year, one: "año", many: "años" },
    { size: month, one: "mes", many: "meses" },
    { size: day, one: "día", many: "días" },
    { size: hour, one: "hora", many: "horas" },
    { size: minute, one: "minuto", many: "minutos" },
  ];

  if (elapsed < minute) return "Hace 1 minuto";
  for (const unit of units) {
    if (elapsed >= unit.size) {
      const count = Math.floor(elapsed / unit.size);
      return `Hace ${count} ${count === 1 ? unit.one : unit.many}`;
    }
  }
  return "Hace 1 minuto";
}
