/** Business dates (`@db.Date`) travel as "YYYY-MM-DD". */
export type DateKey = `${number}-${number}-${number}`;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: string): value is DateKey {
  if (!DATE_KEY.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function toDateKey(date: Date): DateKey {
  return date.toISOString().slice(0, 10) as DateKey;
}

export function fromDateKey(key: DateKey): Date {
  return new Date(`${key}T00:00:00Z`);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}
