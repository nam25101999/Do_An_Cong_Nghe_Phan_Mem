import type { User } from '../generated/prisma/client.js';
import { metricValue } from '../game/achievements.js';

// Khung avatar mở bằng thành tích thật. “rank” luôn có sẵn và đổi màu theo bậc hạng.
export const FRAMES = [
  { code: 'rank', name: 'Khung hạng', hint: 'Đổi màu theo bậc hạng của bạn', metric: 'level', threshold: 1 },
  { code: 'circuit', name: 'Mạch điện', hint: 'Đạt cấp 5', metric: 'level', threshold: 5 },
  { code: 'flame', name: 'Ngọn lửa', hint: 'Chơi 7 ngày liên tiếp', metric: 'streak', threshold: 7 },
  { code: 'heart', name: 'Bền bỉ', hint: 'Đúng 15 câu trong một ván sinh tồn', metric: 'endless', threshold: 15 },
  { code: 'calendar', name: 'Chuyên cần', hint: 'Hoàn thành 10 thử thách ngày', metric: 'daily', threshold: 10 },
  { code: 'crown', name: 'Vương miện', hint: 'Thắng 20 trận xếp hạng', metric: 'wins', threshold: 20 },
] as const;
export const FRAME_CODES = FRAMES.map(f => f.code);
export const framesFor = (u: User) => FRAMES.map(({ metric, ...f }) => { const value = metricValue(metric, u); return { ...f, progress: Math.min(value, f.threshold), unlocked: value >= f.threshold }; });
