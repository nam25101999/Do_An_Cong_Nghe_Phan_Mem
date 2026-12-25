import { createHash } from 'node:crypto';
import type { Difficulty } from '../generated/prisma/client.js';

export interface PoolItem { id: number; difficulty: Difficulty; kind?: string; memory?: boolean }
export type Random = () => number;
export const LEVELS: Difficulty[] = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
const MIX: Difficulty[] = ['EASY', 'EASY', 'EASY', 'MEDIUM', 'MEDIUM', 'MEDIUM', 'HARD', 'HARD', 'HARD', 'EXPERT'];

export function shuffled<T>(list: readonly T[], random: Random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
}
// Dạng câu hỏi, suy từ mấy chữ đầu sau khi bỏ tên riêng, số và ký hiệu: “Số tiếp theo của dãy 2, 4…” và “Số tiếp theo của dãy 3, 9…” là cùng dạng.
export const kindOf = (text: string) => text.replace(/“[^”]*”/g, ' ').split(/\s+/).map(w => w.replace(/[.,:;?!…]+$/, '')).filter(w => /^\p{Ll}+$/u.test(w)).slice(0, 3).join(' ');
// Chọn một câu: đúng độ khó, chưa gặp gần đây, khác dạng với các câu trước; thiếu thì nới dần điều kiện. used: các câu đã có trong ván này.
export function pickOne(pool: readonly PoolItem[], want: Difficulty, used: ReadonlySet<number>, recent: ReadonlySet<number>, random: Random = Math.random, kinds: ReadonlySet<string | undefined> = new Set()): PoolItem | undefined {
  const gap = (q: PoolItem) => Math.abs(LEVELS.indexOf(q.difficulty) - LEVELS.indexOf(want));
  const free = pool.filter(q => !used.has(q.id));
  if (!free.length) return undefined;
  const nearest = Math.min(...free.map(gap)), close = free.filter(q => gap(q) === nearest), fresh = close.filter(q => !recent.has(q.id));
  const known = fresh.length ? fresh : close, varied = known.filter(q => !q.kind || !kinds.has(q.kind)), from = varied.length ? varied : known;
  return from[Math.floor(random() * from.length)];
}
// Không chọn độ khó thì trộn từ dễ đến khó.
export function pickQuestions(pool: readonly PoolItem[], count: number, difficulty?: Difficulty | null, recent: ReadonlySet<number> = new Set(), random: Random = Math.random): number[] {
  const used = new Set<number>(), kinds = new Set<string | undefined>();
  for (let i = 0; i < count; i++) {
    const q = pickOne(pool, difficulty ?? MIX[Math.floor(i * MIX.length / count)]!, used, recent, random, kinds);
    if (!q) break;
    used.add(q.id); kinds.add(q.kind);
  }
  return [...used];
}
// Chế độ sinh tồn khó dần theo số câu đã qua.
export const endlessDifficulty = (index: number): Difficulty => (index < 5 ? 'EASY' : index < 11 ? 'MEDIUM' : index < 19 ? 'HARD' : 'EXPERT');

// Thứ tự hiển thị đáp án: cố định trong một ván nhưng khác nhau giữa các ván, để không học thuộc vị trí được.
export function optionOrder(seed: string, size: number): number[] {
  const bytes = createHash('sha256').update(seed).digest();
  let i = 0;
  return shuffled(Array.from({ length: size }, (_, n) => n), () => bytes[i++ % bytes.length]! / 256);
}
