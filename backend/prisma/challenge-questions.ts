import type { Difficulty } from '../src/generated/prisma/client.js';
import { choice, gen, int, numeric, one, permutations, range, sample } from './extra-questions.js';
import type { Row } from './questions.js';

// Câu trí nhớ (xem hình rồi hình bị giấu), giải mật mã, suy luận loại trừ, ma trận hình và toán đố.
// tests/rules.test.ts giải lại từng câu bằng một cách khác để kiểm tra đáp án.
const PICS = ['🍎', '🐟', '🌙', '⭐', '🚗', '🎈', '🌵', '🔔', '🍄', '⚽', '🎁', '🦋', '🔑', '🍋', '🐢', '☂️'] as const;
const show = (row: Row, seconds: number): Row => [row[0], row[1], row[2], row[3], seconds * 1000];
const grid = (cells: readonly string[], cols: number) => range(cells.length / cols).map(r => cells.slice(r * cols, (r + 1) * cols).join(' ')).join(' / ');

const nextPic = () => { const s = sample(PICS, 4), i = int(0, 2); return show(choice(`Trong hàng hình vừa xem, hình nào đứng ngay sau ${s[i]}?`, s[i + 1]!, s.filter((_, k) => k !== i).concat(one(PICS.filter(p => !s.includes(p)))), `Thứ tự trong hàng là ${s.join(', ')}.`, s.join(' ')), 5); };
const missingPic = () => { const s = sample(PICS, 5), shown = s.slice(0, 4), out = s[4]!, ask = sample([...sample(shown, 3), out], 4); return show([`Trong các hình ${ask.slice(0, 3).join(', ')} và ${ask[3]}, hình nào không có trong hàng vừa xem?`, [out, ...ask.filter(x => x !== out)] as Row[1], `Hàng vừa xem gồm ${shown.join(', ')}, không có ${out}.`, shown.join(' ')], 5); };
const cellPic = () => { const s = sample(PICS, 9), r = int(0, 2), c = int(0, 2); return show(choice(`Trong bảng 3 hàng, 3 cột vừa xem, hình ở hàng ${r + 1}, cột ${c + 1} là hình nào?`, s[r * 3 + c]!, s, `Hàng ${r + 1} của bảng là ${s.slice(r * 3, r * 3 + 3).join(', ')}.`, grid(s, 3)), 7); };
const backwards = () => {
  const d = sample(range(9, 1), 5).map(String), back = [...d].reverse(), swap = (i: number) => { const x = [...back]; [x[i], x[i + 1]] = [x[i + 1]!, x[i]!]; return x.join(''); };
  return show([`Dãy số vừa xem bắt đầu bằng ${d[0]}, ${d[1]}. Đọc ngược cả dãy thì được số nào?`, [back.join(''), swap(0), swap(1), swap(2)], `Dãy vừa xem là ${d.join(' ')}, đọc ngược lại là ${back.join(' ')}.`, d.join(' ')], 6);
};
const countPic = () => { const kinds = sample(PICS, 4), cells = range(12).map(() => one(kinds)), x = one(kinds), n = cells.filter(c => c === x).length; return n < 2 || n > 6 ? null : show(numeric(`Trong bảng 12 hình vừa xem có bao nhiêu hình ${x}?`, n, `Đếm lại từng hàng trong bảng thì có ${n} hình ${x}.`, [n - 1, n + 1, n + 2], '', grid(cells, 4)), 7); };
const belowPic = () => { const s = sample(PICS, 9), i = int(0, 5); return show(choice(`Trong bảng 3 hàng, 3 cột vừa xem, hình nào nằm ngay dưới ${s[i]}?`, s[i + 3]!, s.filter((_, k) => k !== i), `${s[i]} ở hàng ${Math.floor(i / 3) + 1}, cột ${i % 3 + 1}; ngay dưới là ${s[i + 3]}.`, grid(s, 3)), 8); };
const pairs = () => { const s = sample(PICS, 5), n = sample(range(18, 2), 5); return { s, n, figure: s.map((p, i) => `${p} ${n[i]}`).join(' / ') }; };
const pairSum = () => { const { s, n, figure } = pairs(), [a, b] = sample(range(5), 2) as [number, number]; return show(numeric(`Mỗi hình vừa xem đi với một số. Tổng hai số của ${s[a]} và ${s[b]} là bao nhiêu?`, n[a]! + n[b]!, `${s[a]} đi với ${n[a]}, ${s[b]} đi với ${n[b]}: ${n[a]} + ${n[b]} = ${n[a]! + n[b]!}.`, [], '', figure), 10); };
const pairMost = () => { const { s, n, figure } = pairs(), three = sample(range(5), 4), best = three.reduce((x, i) => (n[i]! > n[x]! ? i : x)); return show([`Mỗi hình vừa xem đi với một số. Trong ${three.slice(0, 3).map(i => s[i]).join(', ')} và ${s[three[3]!]}, hình nào đi với số lớn nhất?`, [s[best]!, ...three.filter(i => i !== best).map(i => s[i]!)] as Row[1], `Các số lần lượt là ${three.map(i => `${s[i]} ${n[i]}`).join(', ')}, lớn nhất là ${n[best]}.`, figure], 10); };

// Ma trận hình: mỗi hàng, mỗi cột có đủ ba hình và đủ ba số lượng, nên ô còn thiếu chỉ có một đáp án.
const SHAPES = ['●', '■', '▲', '◆', '★'] as const;
const latin = () => {
  const s = sample(SHAPES, 3), n = sample([1, 2, 3], 3), at = (r: number, c: number) => s[(r + c) % 3]!.repeat(n[(r + 2 * c) % 3]!), r = int(0, 2), c = int(0, 2), answer = at(r, c);
  const all = s.flatMap(x => [1, 2, 3].map(k => x.repeat(k)));
  return choice(`Mỗi hàng và mỗi cột có đủ ba loại hình ${s.join(', ')}, và đủ ba số lượng 1, 2, 3. Ô ở hàng ${r + 1}, cột ${c + 1} là gì?`, answer, all, `Hàng ${r + 1} còn thiếu hình ${answer[0]} và còn thiếu số lượng ${answer.length}, nên ô đó là ${answer}.`,
    range(3).map(y => range(3).map(x => (y === r && x === c ? '?' : at(y, x))).join(' ')).join(' / '));
};

// Mật mã ba chữ số khác nhau: thêm gợi ý ngẫu nhiên đến khi chỉ còn một đáp án.
const CODES = range(1000).map(n => String(n).padStart(3, '0')).filter(c => new Set(c).size === 3);
export const marks = (guess: string, code: string) => { const right = range(3).filter(i => guess[i] === code[i]).length; return [right, range(3).filter(i => code.includes(guess[i]!)).length - right] as const; };
const say = ([right, near]: readonly [number, number]) => (right + near === 0 ? 'không có chữ số nào đúng' : [right && `${right} chữ số đúng cả vị trí`, near && `${near} chữ số đúng nhưng sai vị trí`].filter(Boolean).join(', '));
const code = (clues: number) => () => {
  const secret = one(CODES), used: string[] = []; let left = CODES;
  while (used.length < clues && left.length > 1) { const g = one(CODES), m = marks(g, secret); if (m[0] + m[1] === 3) continue; const next = left.filter(c => String(marks(g, c)) === String(m)); if (next.length < left.length) { used.push(g); left = next; } }
  if (left.length !== 1 || used.length !== clues) return null;
  const near = CODES.filter(c => c !== secret && used.filter(g => String(marks(g, c)) === String(marks(g, secret))).length >= clues - 1);
  return near.length < 3 ? null : choice(`Mật mã gồm ba chữ số khác nhau. ${used.map(g => `${g}: ${say(marks(g, secret))}`).join('. ')}. Mật mã là số nào?`, secret, [secret, ...sample(near, 3)], `Thử lần lượt mọi số có ba chữ số khác nhau, chỉ ${secret} khớp với tất cả các gợi ý.`);
};

// Suy luận loại trừ: ai nuôi con gì. Chỉ giữ bộ gợi ý cho đúng một cách ghép.
const NAMES = ['An', 'Bình', 'Chi', 'Dũng'] as const, PETS = ['mèo', 'chó', 'cá', 'thỏ', 'vẹt', 'rùa'] as const;
const owners = (n: 3 | 4) => () => {
  const who = NAMES.slice(0, n), pets = sample(PETS, n), real = one(permutations(pets)); let left = permutations(pets); const clues: string[] = [];
  for (let tries = 0; left.length > 1 && tries < 40; tries++) {
    const i = int(0, n - 1), x = one(pets.filter(p => p !== real[i])), next = left.filter(p => p[i] !== x);
    if (next.length < left.length) { clues.push(`${who[i]} không nuôi ${x}`); left = next; }
  }
  if (left.length !== 1 || clues.length > n + 2) return null;
  const i = int(0, n - 1);
  return [`${who.slice(0, -1).join(', ')} và ${who.at(-1)} mỗi người nuôi một con khác nhau: ${pets.join(', ')}. ${clues.join('. ')}. Ai nuôi ${real[i]}?`, (n === 4 ? [who[i], ...who.filter(w => w !== who[i])] : [who[i], ...who.filter(w => w !== who[i]), 'Không xác định được']) as unknown as Row[1], `Chỉ có một cách ghép thỏa mãn mọi gợi ý: ${who.map((w, k) => `${w} nuôi ${real[k]}`).join(', ')}.`] as Row;
};
const ages = () => { const child = int(4, 14), years = int(2, 10), times = int(2, 4), mother = times * (child + years) - years; return mother - child < 20 || mother > 55 ? null : numeric(`Mẹ hơn con ${mother - child} tuổi. Sau ${years} năm nữa, tuổi mẹ gấp ${times} lần tuổi con. Hiện nay con bao nhiêu tuổi?`, child, `Khi đó con ${mother - child} : ${times - 1} = ${child + years} tuổi, nên hiện nay con ${child + years} − ${years} = ${child} tuổi.`, [child + years, child + 1, child - 1]); };
const together = () => { const a = int(3, 20), b = int(a + 1, 30), t = (a * b) / (a + b); return !Number.isInteger(t) ? null : numeric(`Một người làm xong việc trong ${a} giờ, người kia làm xong trong ${b} giờ. Cả hai cùng làm thì mất bao nhiêu giờ?`, t, `Mỗi giờ cả hai làm được 1/${a} + 1/${b} = 1/${t} công việc, nên cần ${t} giờ.`, [Math.round((a + b) / 2), t + 1, a - 1 === t ? t + 2 : a - 1]); };

export const CHALLENGE: Record<string, Partial<Record<Difficulty, Row[]>>> = {
  'tri-nho': {
    EASY: [...gen('tn-ke-tiep', 14, nextPic), ...gen('tn-vang-mat', 12, missingPic)],
    MEDIUM: [...gen('tn-o', 9, cellPic), ...gen('tn-nguoc', 16, backwards)],
    HARD: [...gen('tn-dem', 12, countPic), ...gen('tn-duoi', 13, belowPic)],
    EXPERT: [...gen('tn-tong', 13, pairSum), ...gen('tn-lon-nhat', 12, pairMost)],
  },
  logic: { MEDIUM: gen('lo-nuoi-3', 12, owners(3)), HARD: [...gen('lo-nuoi-4', 12, owners(4)), ...gen('lo-ma-5', 10, code(5))], EXPERT: gen('lo-ma-4', 14, code(4)) },
  'thi-giac': { MEDIUM: gen('tg-ma-tran', 14, latin) },
  toan: { HARD: [...gen('to-tuoi', 10, ages), ...gen('to-chung-viec', 10, together)] },
};
