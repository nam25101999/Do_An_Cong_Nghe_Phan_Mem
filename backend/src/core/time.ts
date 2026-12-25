// Ngày và tuần tính theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè).
const VN = 7 * 3_600_000, DAY = 86_400_000;

export const dayKey = (at: Date) => new Date(at.getTime() + VN).toISOString().slice(0, 10);
export const previousDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - DAY).toISOString().slice(0, 10);
export const nextDayStart = (at: Date) => new Date(Date.parse(`${dayKey(at)}T00:00:00Z`) + DAY - VN);
// Tuần ISO: thứ Hai là ngày đầu tuần.
export function weekKey(at: Date): string {
  const d = new Date(`${dayKey(at)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const week = Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
