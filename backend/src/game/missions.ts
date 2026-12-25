import { createHash } from 'node:crypto';
import { dayKey, weekKey } from '../core/time.js';
import type { FinishedGame } from './progress.service.js';
import { shuffled } from './selection.js';

type Metric = 'games' | 'correct' | 'score' | 'combo' | 'win' | 'match' | 'daily' | 'endless';
// best: tính thành tích tốt nhất trong một ván thay vì cộng dồn.
export interface Mission { code: string; name: string; metric: Metric; target: number; xp: number; best?: boolean }

const DAILY: Mission[] = [
  { code: 'd-games-3', name: 'Hoàn thành 3 ván bất kỳ', metric: 'games', target: 3, xp: 40 },
  { code: 'd-correct-15', name: 'Trả lời đúng 15 câu', metric: 'correct', target: 15, xp: 50 },
  { code: 'd-correct-30', name: 'Trả lời đúng 30 câu', metric: 'correct', target: 30, xp: 80 },
  { code: 'd-score-2500', name: 'Kiếm 2.500 điểm', metric: 'score', target: 2500, xp: 60 },
  { code: 'd-combo-5', name: 'Đúng 5 câu liền trong một ván', metric: 'combo', target: 5, xp: 50, best: true },
  { code: 'd-daily', name: 'Hoàn thành thử thách ngày', metric: 'daily', target: 1, xp: 50 },
  { code: 'd-match', name: 'Đấu xong 1 trận 1v1', metric: 'match', target: 1, xp: 50 },
  { code: 'd-endless-8', name: 'Đúng 8 câu trong một ván sinh tồn', metric: 'endless', target: 8, xp: 60, best: true },
];
const WEEKLY: Mission[] = [
  { code: 'w-games-20', name: 'Hoàn thành 20 ván bất kỳ', metric: 'games', target: 20, xp: 250 },
  { code: 'w-correct-120', name: 'Trả lời đúng 120 câu', metric: 'correct', target: 120, xp: 300 },
  { code: 'w-daily-5', name: 'Hoàn thành 5 thử thách ngày', metric: 'daily', target: 5, xp: 300 },
  { code: 'w-win-5', name: 'Thắng 5 trận đấu hạng', metric: 'win', target: 5, xp: 350 },
  { code: 'w-score-20000', name: 'Kiếm 20.000 điểm', metric: 'score', target: 20_000, xp: 300 },
];
// Mỗi kỳ có 3 nhiệm vụ, giống nhau cho mọi người và chọn cố định theo ngày hoặc tuần.
function pick(pool: Mission[], period: string) {
  const bytes = createHash('sha256').update(period).digest();
  let i = 0;
  return shuffled(pool, () => bytes[i++]! / 256).slice(0, 3);
}
export function missionsFor(at: Date) {
  return [{ scope: 'DAILY' as const, period: dayKey(at), missions: pick(DAILY, dayKey(at)) }, { scope: 'WEEKLY' as const, period: weekKey(at), missions: pick(WEEKLY, weekKey(at)) }];
}
export function missionGain(m: Mission, g: FinishedGame): number {
  const match = g.mode === 'RANKED' || g.mode === 'PRIVATE' || g.mode === 'TOURNAMENT';
  switch (m.metric) {
    case 'games': return g.correct > 0 ? 1 : 0; // ván không đúng câu nào thì không tính, tránh bấm bừa
    case 'correct': return g.correct;
    case 'score': return g.score;
    case 'combo': return g.maxCombo;
    case 'win': return g.mode === 'RANKED' && g.result === 'WIN' ? 1 : 0;
    case 'match': return match && g.correct > 0 ? 1 : 0;
    case 'daily': return g.mode === 'DAILY' && g.correct > 0 ? 1 : 0;
    case 'endless': return g.mode === 'ENDLESS' ? g.correct : 0;
  }
}
