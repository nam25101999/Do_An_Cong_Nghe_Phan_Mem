import './setup.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACHIEVEMENTS, BANK } from '../prisma/questions.js';
import { Matchmaker } from '../src/arena/matchmaker.js';
import { dayKey, nextDayStart, nextWeekStart, previousDay, previousSeason, seasonBounds, seasonKey, weekKey } from '../src/core/time.js';
import { METRICS } from '../src/game/achievements.js';
import { missionGain, missionsFor } from '../src/game/missions.js';
import { eloDelta, levelOf, scoreAnswer, tierOf, xpForGame, xpForLevel } from '../src/game/scoring.js';
import { botMove } from '../src/arena/bot.js';
import { endlessDifficulty, kindOf, LEVELS, optionOrder, pickQuestions, type PoolItem } from '../src/game/selection.js';
import { softReset } from '../src/seasons/season.service.js';
import { buildBracket, placeOfLoser, seedOrder } from '../src/tournaments/bracket.js';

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
test('nhiệm vụ: cố định theo kỳ, tính đúng tiến độ', () => {
  const at = new Date('2026-12-26T05:00:00Z'), [daily, weekly] = missionsFor(at);
  assert.deepEqual([daily!.period, weekly!.period, daily!.missions.length, weekly!.missions.length], ['2026-12-26', '2026-W52', 3, 3]);
  assert.deepEqual(missionsFor(at), missionsFor(new Date('2026-12-26T16:59:00Z')));
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => missionsFor(new Date(at.getTime() + i * 86_400_000))[0]!.missions.map(m => m.code).join())).size > 10, 'nhiệm vụ phải thay đổi theo ngày');
  const game = { mode: 'RANKED' as const, score: 900, correct: 5, total: 7, maxCombo: 4, at, result: 'WIN' as const }, m = (metric: any) => ({ code: 'x', name: '', metric, target: 9, xp: 1 });
  assert.deepEqual(['games', 'correct', 'score', 'combo', 'win', 'match', 'daily', 'endless'].map(k => missionGain(m(k), game)), [1, 5, 900, 4, 1, 1, 0, 0]);
  assert.equal(missionGain(m('win'), { ...game, mode: 'PRIVATE' }), 0, 'thắng phòng riêng không tính'); assert.equal(missionGain(m('games'), { ...game, correct: 0 }), 0);
});
test('mùa giải theo tháng, giờ Việt Nam', () => {
  assert.equal(seasonKey(new Date('2026-12-31T17:00:00Z')), 'S2027-01'); assert.equal(previousSeason('S2027-01'), 'S2026-12');
  assert.deepEqual(seasonBounds('S2026-12'), { start: new Date('2026-11-30T17:00:00Z'), end: new Date('2026-12-31T17:00:00Z') });
  assert.equal(nextWeekStart(new Date('2026-12-26T05:00:00Z')).toISOString(), '2026-12-27T17:00:00.000Z'); assert.equal(nextWeekStart(new Date('2026-12-27T17:00:00Z')).toISOString(), '2027-01-03T17:00:00.000Z');
  assert.deepEqual([1000, 1400, 800].map(softReset), [1000, 1200, 900]);
});
test('nhánh đấu: đúng hạt giống, lẻ người thì hạt giống cao đi thẳng', () => {
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  for (let n = 2; n <= 16; n++) {
    const players = Array.from({ length: n }, (_, i) => `p${i + 1}`), b = buildBracket(players), rounds = 1 + Math.max(...b.map(m => m.round));
    const first = b.filter(m => m.round === 0); assert.deepEqual(first.flatMap(m => [m.playerAId, m.playerBId]).filter(Boolean).sort(), [...players].sort(), `${n} người`);
    // Chơi thử, hạt giống cao luôn thắng: hạt giống 1 vô địch và gặp hạt giống 2 ở chung kết.
    let played = 0;
    for (const m of b) { if (!m.winnerId) { assert.ok(m.playerAId && m.playerBId, `${n} người, vòng ${m.round}`); m.winnerId = Number(m.playerAId.slice(1)) < Number(m.playerBId.slice(1)) ? m.playerAId : m.playerBId; played++; if (m.round < rounds - 1) Object.assign(b.find(x => x.round === m.round + 1 && x.slot === m.slot >> 1)!, { [m.slot % 2 ? 'playerBId' : 'playerAId']: m.winnerId }); } }
    const final = b.at(-1)!; assert.deepEqual([final.winnerId, [final.playerAId, final.playerBId].sort(), played], ['p1', ['p1', 'p2'], n - 1]);
  }
  assert.deepEqual([placeOfLoser(2, 3), placeOfLoser(1, 3), placeOfLoser(0, 3)], [2, 3, 5]);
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
  const all = BANK.flatMap(c => LEVELS.flatMap(l => { assert.ok(c[l].length >= 12, `${c.slug} ${l}: ${c[l].length}`); return c[l].map(q => [c.slug, ...q] as const); }));
  assert.ok(all.length >= 300, `có ${all.length} câu`);
  assert.equal(new Set(all.map(q => `${q[0]}|${q[1]}`)).size, all.length, 'không có câu trùng');
  for (const [, text, options, explanation, figure] of all) {
    assert.equal(options.length, 4, text); assert.equal(new Set(options).size, 4, text);
    assert.ok(explanation.length > 8 && explanation.length <= 600 && text.length <= 500, text); assert.ok(!/NaN|undefined|null/.test([text, explanation, ...options].join(' ')), text);
    assert.ok(options.every(o => o.trim() && o.length <= 120), text); if (figure) assert.ok(figure.length <= 300, text);
  }
  for (const a of ACHIEVEMENTS) assert.ok(a[4] in METRICS, a[0]);
  assert.equal(new Set(ACHIEVEMENTS.map(a => a[0])).size, ACHIEVEMENTS.length);
});

test('một ván không dồn nhiều câu cùng dạng', () => {
  assert.equal(kindOf('Số tiếp theo của dãy 2, 4, 6, … là số nào?'), kindOf('Số tiếp theo của dãy 91, 80, … là số nào?'));
  assert.equal(kindOf('Khoa đứng thứ 6 tính từ đầu hàng'), kindOf('Chi đứng thứ 13 tính từ đầu hàng'));
  assert.notEqual(kindOf('Thủ đô của Canada là thành phố nào?'), kindOf('Ai viết Chiến tranh và hòa bình?'));
  for (const c of BANK) for (const level of LEVELS) {
    const pool = c[level].map(([text], id) => ({ id, difficulty: level, kind: kindOf(text) })), types = new Set(pool.map(q => q.kind)).size;
    for (let n = 0; n < 20; n++) { const ids = pickQuestions(pool, 10, level); assert.equal(new Set(ids.map(id => pool[id]!.kind)).size, Math.min(10, types), `${c.slug} ${level}`); }
  }
});
test('máy luyện tập: chọn đáp án hợp lệ, mức khó đúng nhiều hơn mức dễ', () => {
  const q = { id: 1, options: ['a', 'b', 'c', 'd'], answerIndex: 2, difficulty: 'MEDIUM' } as any, rate = (level: 'EASY' | 'HARD') => {
    let right = 0;
    for (let i = 0; i < 2000; i++) {
      const m = botMove(level, `phong${i}`, q, 25_000), order = optionOrder(`phong${i}:1`, 4);
      assert.ok(m.choice >= 0 && m.choice < 4 && m.afterMs > 1000 && m.afterMs < 25_000); right += Number(order[m.choice] === 2);
    }
    return right / 2000;
  };
  assert.ok(Math.abs(rate('EASY') - 0.45) < 0.06); assert.ok(Math.abs(rate('HARD') - 0.87) < 0.06);
});
// Giải lại từng câu trí nhớ, mật mã, loại trừ và ma trận chỉ từ những gì người chơi thấy, không dùng lại mã sinh câu hỏi.
const rowsOf = (slug: string) => { const c = BANK.find(x => x.slug === slug)!; return LEVELS.flatMap(l => c[l].map(([text, [answer], , figure, ms]) => ({ text, answer, cells: (figure ?? '').split(' / ').map(r => r.split(' ')), ms }))); };
test('câu trí nhớ: hình khớp với đáp án và có thời gian ghi nhớ', () => {
  const rows = rowsOf('tri-nho'); assert.ok(rows.length >= 100);
  for (const { text, answer, cells, ms } of rows) {
    assert.ok(ms! >= 4000 && ms! <= 12_000, text);
    const flat = cells.flat(), find = (re: RegExp) => text.match(re)!.slice(1), value = new Map(cells.map(([k, v]) => [k, Number(v)]));
    const got = text.includes('đứng ngay sau') ? flat[flat.indexOf(find(/ngay sau (.+)\?/)[0]!) + 1]
      : text.includes('không có trong hàng') ? find(/các hình (.+), hình nào/)[0]!.split(/, | và /).filter(x => !flat.includes(x)).join()
      : text.includes('cột') && text.includes('hàng 3 là') || /hình ở hàng \d/.test(text) ? cells[Number(find(/ở hàng (\d)/)[0]) - 1]![Number(find(/cột (\d) là/)[0]) - 1]
      : text.includes('Đọc ngược') ? flat.toReversed().join('')
      : text.includes('bao nhiêu hình') ? String(flat.filter(x => x === find(/bao nhiêu hình (.+)\?/)[0]).length)
      : text.includes('ngay dưới') ? cells.flatMap((r, y) => r.map((x, c) => (x === find(/ngay dưới (.+)\?/)[0] ? cells[y + 1]![c]! : ''))).join('')
      : text.includes('Tổng hai số') ? String(find(/của (.+) và (.+) là/).reduce((s, x) => s + value.get(x)!, 0))
      : find(/Trong (.+), hình nào/)[0]!.split(/, | và /).reduce((a, b) => (value.get(b)! > value.get(a)! ? b : a));
    assert.equal(got, answer, text);
  }
});
test('mật mã, loại trừ và ma trận hình chỉ có một đáp án', () => {
  let codes = 0, pets = 0, squares = 0;
  for (const { text, answer } of rowsOf('logic')) {
    if (text.startsWith('Mật mã')) {
      codes++;
      const clues = [...text.matchAll(/(\d{3}): ([^.]+)\./g)].map(([, g, s]) => ({ g: g!, right: Number(s!.match(/(\d) chữ số đúng cả/)?.[1] ?? 0), near: Number(s!.match(/(\d) chữ số đúng nhưng/)?.[1] ?? 0) }));
      const fits: string[] = [];
      for (let n = 0; n < 1000; n++) { const c = String(n).padStart(3, '0'); if (new Set(c).size === 3 && clues.every(({ g, right, near }) => { let r = 0, w = 0; for (let i = 0; i < 3; i++) if (g[i] === c[i]) r++; else if (c.includes(g[i]!)) w++; return r === right && w === near; })) fits.push(c); }
      assert.deepEqual(fits, [answer], text);
    } else if (text.includes('mỗi người nuôi một con')) {
      pets++;
      const [, names, list] = text.match(/^(.+) mỗi người nuôi một con khác nhau: ([^.]+)\./)!, who = names!.split(/, | và /), kinds = list!.split(', '), ban = [...text.matchAll(/([A-ZĐ]\p{L}*) không nuôi (\p{L}+)/gu)].map(m => `${m[1]}-${m[2]}`), target = text.match(/Ai nuôi (.+)\?/)![1]!;
      const found = new Set<string>(); let ways = 0;
      const place = (i: number, left: string[], owner: string) => { if (i === who.length) { ways++; found.add(owner); return; } for (const k of left) if (!ban.includes(`${who[i]}-${k}`)) place(i + 1, left.filter(x => x !== k), k === target ? who[i]! : owner); };
      place(0, kinds, ''); assert.equal(ways, 1, text); assert.deepEqual([...found], [answer], text);
    }
  }
  for (const { text, answer, cells } of rowsOf('thi-giac')) if (text.startsWith('Mỗi hàng và mỗi cột có đủ ba loại')) {
    squares++;
    const full = cells.map(r => r.map(x => (x === '?' ? answer : x))), lines = [...full, ...[0, 1, 2].map(c => full.map(r => r[c]!))];
    for (const l of lines) { assert.equal(new Set(l.map(x => x[0])).size, 3, text); assert.equal(new Set(l.map(x => x.length)).size, 3, text); }
  }
  assert.ok(codes >= 20 && pets >= 20 && squares >= 10, `${codes} ${pets} ${squares}`);
});
