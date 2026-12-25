// Ngày và tuần tính theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè).
const VN = 7 * 3_600_000, DAY = 86_400_000;

export const dayKey = (at: Date) => new Date(at.getTime() + VN).toISOString().slice(0, 10);
export const previousDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - DAY).toISOString().slice(0, 10);
export const nextDayStart = (at: Date) => new Date(Date.parse(`${dayKey(at)}T00:00:00Z`) + DAY - VN);
// Mỗi tháng là một mùa giải.
export const seasonKey = (at: Date) => `S${dayKey(at).slice(0, 7)}`;
export function seasonBounds(key: string): { start: Date; end: Date } {
  const [y, m] = key.slice(1).split('-').map(Number) as [number, number];
  return { start: new Date(Date.UTC(y, m - 1, 1) - VN), end: new Date(Date.UTC(y, m, 1) - VN) };
}
export const previousSeason = (key: string) => seasonKey(new Date(seasonBounds(key).start.getTime() - 1));
export const nextWeekStart = (at: Date) => { const day = new Date(`${dayKey(at)}T00:00:00Z`); return new Date(day.getTime() + (8 - (day.getUTCDay() || 7)) * DAY - VN); };
// Tuần ISO: thứ Hai là ngày đầu tuần.
export function weekKey(at: Date): string {
  const d = new Date(`${dayKey(at)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const week = Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
