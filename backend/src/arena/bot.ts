import type { Difficulty } from '../generated/prisma/client.js';
import type { FullQuestion } from '../game/question.view.js';
import { toShown } from '../game/question.view.js';

export const BOT_LEVELS = ['EASY', 'NORMAL', 'HARD'] as const;
export type BotLevel = typeof BOT_LEVELS[number];
// Tỉ lệ trả lời đúng của máy theo độ khó câu hỏi, và khoảng thời gian suy nghĩ tính theo phần thời gian cho phép.
const SKILL: Record<BotLevel, { right: Record<Difficulty, number>; think: [number, number] }> = {
  EASY: { right: { EASY: 0.65, MEDIUM: 0.45, HARD: 0.3, EXPERT: 0.2 }, think: [0.4, 0.8] },
  NORMAL: { right: { EASY: 0.85, MEDIUM: 0.68, HARD: 0.5, EXPERT: 0.35 }, think: [0.3, 0.65] },
  HARD: { right: { EASY: 0.95, MEDIUM: 0.87, HARD: 0.75, EXPERT: 0.6 }, think: [0.18, 0.45] },
};
export function botMove(level: BotLevel, seed: string, q: FullQuestion, limitMs: number, random = Math.random) {
  const { right, think: [from, to] } = SKILL[level], wrong = q.options.map((_, i) => i).filter(i => i !== q.answerIndex);
  const original = random() < right[q.difficulty] ? q.answerIndex : wrong[Math.floor(random() * wrong.length)]!;
  return { choice: toShown(seed, q, original)!, afterMs: Math.round(limitMs * (from + random() * (to - from))) };
}
