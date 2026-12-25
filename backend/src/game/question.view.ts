import type { Category, Question } from '../generated/prisma/client.js';
import { TIME_LIMIT_MS } from './scoring.js';
import { optionOrder } from './selection.js';

export type FullQuestion = Question & { category: Category };
const order = (seed: string, q: Question) => optionOrder(`${seed}:${q.id}`, q.options.length);

// Bản gửi cho người chơi trước khi trả lời: không có đáp án, không có giải thích.
// Câu trí nhớ: memorizeMs là thời gian xem hình còn lại; hết thời gian thì máy chủ không gửi hình nữa.
export const askView = (seed: string, q: FullQuestion, memorizeMs = 0) => ({
  text: q.text, figure: q.memorizeMs && memorizeMs <= 0 ? null : q.figure, memory: !!q.memorizeMs, memorizeMs: Math.max(0, memorizeMs), options: order(seed, q).map(i => q.options[i]!), difficulty: q.difficulty, category: q.category.name, limitMs: TIME_LIMIT_MS[q.difficulty],
});
// Đổi qua lại giữa vị trí hiển thị và vị trí gốc.
export const toOriginal = (seed: string, q: Question, shown: number | null) => (shown === null ? null : order(seed, q)[shown] ?? null);
export const toShown = (seed: string, q: Question, original: number | null) => (original === null ? null : order(seed, q).indexOf(original));
export const revealView = (seed: string, q: Question) => ({ correctChoice: toShown(seed, q, q.answerIndex)!, explanation: q.explanation });

export const reviewView = (q: FullQuestion, a: { choice: number | null; correct: boolean; points: number; timeMs: number }) => ({
  id: q.id, text: q.text, figure: q.figure, options: q.options, answerIndex: q.answerIndex, explanation: q.explanation, difficulty: q.difficulty, category: q.category.name,
  choice: a.choice, correct: a.correct, points: a.points, timeMs: a.timeMs,
});
