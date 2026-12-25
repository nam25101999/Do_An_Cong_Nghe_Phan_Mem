import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACHIEVEMENTS, BANK } from '../prisma/questions.js';
import { Matchmaker } from '../src/arena/matchmaker.js';
import { dayKey, nextDayStart, previousDay, weekKey } from '../src/core/time.js';
import { METRICS } from '../src/game/achievements.js';
import { eloDelta, levelOf, scoreAnswer, tierOf, xpForGame, xpForLevel } from '../src/game/scoring.js';
import { endlessDifficulty, LEVELS, optionOrder, pickQuestions, type PoolItem } from '../src/game/selection.js';

test('chấm điểm: độ khó, tốc độ, chuỗi đúng', () => {
  assert.deepEqual(scoreAnswer({ difficulty: 'EASY', correct: true, timeMs: 0, combo: 0 }), { points: 150, combo: 1 });
  assert.deepEqual(scoreAnswer({ difficulty: 'EASY', correct: true, timeMs: 20_000, combo: 0 }), { points: 100, combo: 1 });
  assert.equal(scoreAnswer({ difficulty: 'EXPERT', correct: true, timeMs: 45_000, combo: 0 }).points, 300);
  assert.equal(scoreAnswer({ difficulty: 'EASY', correct: true, timeMs: 20_000, combo: 5 }).points, 150);
  assert.equal(scoreAnswer({ difficulty: 'EASY', correct: true, timeMs: 20_000, combo: 50 }).points, 150, 'chuỗi đúng có trần');
  assert.deepEqual(scoreAnswer({ difficulty: 'EXPERT', correct: false, timeMs: 0, combo: 9 }), { points: 0, combo: 0 });
  assert.equal(scoreAnswer({ difficulty: 'EASY', correct: true, timeMs: -5000, combo: 0 }).points, 150, 'thời gian âm không được thưởng thêm');
});
test('XP và cấp độ', () => {
  assert.equal(levelOf(0), 1); assert.equal(levelOf(99), 1); assert.equal(levelOf(100), 2);
  for (let l = 1; l < 60; l++) { assert.equal(levelOf(xpForLevel(l)), l); if (l > 1) assert.equal(levelOf(xpForLevel(l) - 1), l - 1); }
  assert.equal(xpForGame({ score: 1000, correct: 5 }), 120);
  assert.equal(xpForGame({ score: 1000, correct: 5, result: 'WIN' }), 170);
  assert.equal(xpForGame({ score: 0, correct: 0, result: 'WIN' }), 0, 'thắng mà không đúng câu nào thì không có XP');
});
test('điểm hạng Elo và bậc hạng', () => {
  assert.equal(eloDelta(1000, 1000, 'WIN'), 16);
  assert.equal(eloDelta(1000, 1000, 'DRAW'), 0);
  assert.ok(eloDelta(1000, 1400, 'WIN') > 25); assert.ok(eloDelta(1400, 1000, 'WIN') < 5);
  for (const [a, b] of [[1000, 1300], [900, 1777]] as const) assert.equal(eloDelta(a, b, 'WIN') + eloDelta(b, a, 'LOSE'), 0, 'tổng điểm hạng không đổi');
  assert.equal(tierOf(0).name, 'Đồng'); assert.equal(tierOf(1099).name, 'Đồng'); assert.equal(tierOf(1100).name, 'Bạc'); assert.equal(tierOf(2500).next, null);
});
test('chọn câu hỏi: không trùng, đúng độ khó, tránh câu vừa gặp', () => {
  const pool: PoolItem[] = Array.from({ length: 80 }, (_, i) => ({ id: i, difficulty: LEVELS[i % 4]! })), level = (id: number) => LEVELS[id % 4]!;
  for (let n = 0; n < 200; n++) {
    const mixed = pickQuestions(pool, 10);
    assert.equal(new Set(mixed).size, 10);
    assert.deepEqual(mixed.map(level), ['EASY', 'EASY', 'EASY', 'MEDIUM', 'MEDIUM', 'MEDIUM', 'HARD', 'HARD', 'HARD', 'EXPERT']);
    const recent = new Set(pool.filter(q => q.difficulty === 'HARD').slice(0, 10).map(q => q.id));
    const hard = pickQuestions(pool, 10, 'HARD', recent);
    assert.ok(hard.every(id => level(id) === 'HARD' && !recent.has(id)));
  }
  assert.equal(new Set(pickQuestions(pool.slice(0, 12), 10, 'EASY')).size, 10, 'thiếu câu thì lấy độ khó gần nhất');
  assert.equal(pickQuestions(pool.slice(0, 3), 10).length, 3);
  assert.deepEqual([0, 5, 11, 19, 99].map(endlessDifficulty), ['EASY', 'MEDIUM', 'HARD', 'EXPERT', 'EXPERT']);
});
test('thứ tự đáp án: cố định trong ván, khác giữa các ván', () => {
  assert.deepEqual(optionOrder('a:1', 4), optionOrder('a:1', 4));
  const first = Array.from({ length: 400 }, (_, i) => optionOrder(`${i}:1`, 4)), counts = [0, 0, 0, 0];
  for (const o of first) { assert.deepEqual([...o].sort(), [0, 1, 2, 3]); counts[o.indexOf(0)]!++; }
  assert.ok(counts.every(c => c > 60), `đáp án phải rải đều các vị trí: ${counts}`);
});
test('ngày và tuần theo giờ Việt Nam', () => {
  assert.equal(dayKey(new Date('2026-12-26T16:59:00Z')), '2026-12-26'); assert.equal(dayKey(new Date('2026-12-26T17:00:00Z')), '2026-12-27');
  assert.equal(previousDay('2027-01-01'), '2026-12-31');
  assert.equal(nextDayStart(new Date('2026-12-26T18:00:00Z')).toISOString(), '2026-12-27T17:00:00.000Z');
  assert.equal(weekKey(new Date('2026-12-27T16:00:00Z')), '2026-W52'); assert.equal(weekKey(new Date('2026-12-27T17:00:00Z')), '2026-W53');
  assert.equal(weekKey(new Date('2027-01-03T05:00:00Z')), '2026-W53'); assert.equal(weekKey(new Date('2027-01-04T05:00:00Z')), '2027-W01');
});
test('ghép trận: ưu tiên điểm gần, nới dần theo thời gian chờ', () => {
  const m = new Matchmaker();
  m.add('a', 1000, 0); m.add('b', 1140, 0); m.add('c', 1020, 0);
  assert.deepEqual(m.takePairs(0).map(p => p.map(x => x.userId)), [['a', 'c']]);
  m.add('d', 1600, 0);
  assert.equal(m.takePairs(5_000).length, 0); assert.equal(m.takePairs(20_000).length, 1); assert.equal(m.size, 0);
  m.add('x', 1000, 0); m.add('x', 1000, 0); assert.equal(m.takePairs(99_999).length, 0, 'không tự ghép với chính mình');
});
test('ngân hàng câu hỏi hợp lệ', () => {
  const all = BANK.flatMap(c => LEVELS.flatMap(l => { assert.equal(c[l].length, 6, `${c.slug} ${l}`); return c[l].map(q => [c.slug, ...q] as const); }));
  assert.equal(all.length, 120);
  assert.equal(new Set(all.map(q => `${q[1]}|${q[4] ?? ''}`)).size, 120, 'không có câu trùng');
  for (const [, text, options, explanation, figure] of all) {
    assert.equal(options.length, 4, text); assert.equal(new Set(options).size, 4, text);
    assert.ok(explanation.length > 8, text); if (figure && !text.includes('sao trong hình') && figure.includes('?') === false) assert.ok(/hình|Hình|chấm/.test(text), text);
  }
  for (const a of ACHIEVEMENTS) assert.ok(a[4] in METRICS, a[0]);
  assert.equal(new Set(ACHIEVEMENTS.map(a => a[0])).size, ACHIEVEMENTS.length);
});
