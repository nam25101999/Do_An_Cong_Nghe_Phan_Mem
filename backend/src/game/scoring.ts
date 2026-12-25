import type { Difficulty, MatchResult } from '../generated/prisma/client.js';

export const TIME_LIMIT_MS: Record<Difficulty, number> = { EASY: 20_000, MEDIUM: 25_000, HARD: 35_000, EXPERT: 45_000 };
const BASE: Record<Difficulty, number> = { EASY: 100, MEDIUM: 150, HARD: 200, EXPERT: 300 };

// Điểm = điểm gốc theo độ khó + thưởng tốc độ (tối đa 50%), rồi nhân chuỗi đúng (mỗi câu liên tiếp +10%, tối đa +50%).
export function scoreAnswer(a: { difficulty: Difficulty; correct: boolean; timeMs: number; combo: number }): { points: number; combo: number } {
  if (!a.correct) return { points: 0, combo: 0 };
  const limit = TIME_LIMIT_MS[a.difficulty], left = Math.min(1, Math.max(0, 1 - a.timeMs / limit));
  const boost = 1 + Math.min(a.combo, 5) * 0.1;
  return { points: Math.round(BASE[a.difficulty] * (1 + left * 0.5) * boost), combo: a.combo + 1 };
}

export const xpForLevel = (level: number) => 100 * (level - 1) ** 2;
export const levelOf = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
export function xpForGame(g: { score: number; correct: number; result?: MatchResult }) {
  if (!g.correct) return 0;
  return Math.round(g.score / 10) + 20 + (g.result === 'WIN' ? 50 : g.result === 'DRAW' ? 20 : 0);
}

const TIERS = [[0, 'Đồng'], [1100, 'Bạc'], [1250, 'Vàng'], [1400, 'Bạch Kim'], [1600, 'Kim Cương'], [1800, 'Cao Thủ']] as const;
export function tierOf(rating: number) {
  const i = TIERS.findLastIndex(([min]) => rating >= min), next = TIERS[i + 1];
  return { name: TIERS[Math.max(0, i)]![1], min: TIERS[Math.max(0, i)]![0], next: next ? { name: next[1], at: next[0] } : null };
}
// Elo, hệ số 32. Trả về mức thay đổi của người chơi A; người chơi B thay đổi ngược lại.
export function eloDelta(a: number, b: number, resultOfA: MatchResult) {
  const expected = 1 / (1 + 10 ** ((b - a) / 400)), actual = resultOfA === 'WIN' ? 1 : resultOfA === 'DRAW' ? 0.5 : 0;
  return Math.round(32 * (actual - expected));
}
