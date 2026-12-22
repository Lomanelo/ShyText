export const MINIMUM_AGE = 18;

/** A birthday is a calendar date, not an instant. Don't let Date roll Feb 30 into March. */
export function ageFromBirthDate(iso: string, today = new Date()): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [year, month, day] = iso.split('-').map(Number);
  if (year < 1900 || month < 1 || month > 12 || day < 1) return undefined;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > lastDay) return undefined;

  const currentMonth = today.getMonth() + 1;
  const beforeBirthday = currentMonth < month || (currentMonth === month && today.getDate() < day);
  const age = today.getFullYear() - year - (beforeBirthday ? 1 : 0);
  return age >= MINIMUM_AGE ? age : undefined;
}
