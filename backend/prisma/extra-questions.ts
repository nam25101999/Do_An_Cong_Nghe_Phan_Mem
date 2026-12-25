import type { Difficulty } from '../src/generated/prisma/client.js';
import { KNOWLEDGE } from './knowledge-questions.js';
import type { Row } from './questions.js';

// Các dạng câu hỏi sinh tự động. Đáp án do chương trình tính, nhiều dạng còn thử hết mọi khả năng để chắc chắn chỉ có một đáp án.
// Mỗi dạng có hạt giống riêng theo tên: thêm dạng mới không làm đổi các câu cũ.
let seed = 0;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
export const one = <T>(list: readonly T[]): T => list[int(0, list.length - 1)]!;
export const sample = <T>(list: readonly T[], n: number): T[] => { const rest = [...list]; return Array.from({ length: n }, () => rest.splice(int(0, rest.length - 1), 1)[0]!); };
export const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
const vn = (n: number) => String(n).replace('-', '−').replace('.', ',');
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const frac = (a: number, b: number) => { const g = gcd(a, b); return a / g === b / g ? '1' : `${a / g}/${b / g}`; };
export const permutations = <T>(l: T[]): T[][] => (l.length < 2 ? [l] : l.flatMap((x, i) => permutations([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p])));

type Make = () => Row | null; // null: bộ số không đẹp, bốc lại
export function gen(key: string, count: number, make: Make): Row[] {
  seed = [...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const rows = new Map<string, Row>();
  for (let i = 0; rows.size < count && i < 4000; i++) { const r = make(); if (r && !rows.has(r[0])) rows.set(r[0], r); }
  if (rows.size < count) throw new Error(`Dạng ${key} chỉ sinh được ${rows.size}/${count} câu`);
  return [...rows.values()];
}
export function numeric(text: string, answer: number, explanation: string, near: number[] = [], unit = '', figure?: string): Row {
  if (!Number.isInteger(answer)) throw new Error(`Đáp án phải là số nguyên: ${text}`);
  const wrong = new Set<number>(), ok = (n: number) => Number.isInteger(n) && n !== answer && (n >= 0 || answer < 0);
  for (const n of near) if (ok(n) && wrong.size < 3) wrong.add(n);
  const step = answer >= 200 && answer % 10 === 0 ? 10 : 1;
  while (wrong.size < 3) { const n = answer + step * one([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]); if (ok(n)) wrong.add(n); }
  return [text, [answer, ...wrong].map(n => vn(n) + unit) as Row[1], explanation, figure];
}
export function choice(text: string, answer: string, all: readonly string[], explanation: string, figure?: string): Row {
  return [text, [answer, ...sample([...new Set(all)].filter(x => x !== answer), 3)] as Row[1], explanation, figure];
}
const next = (l: number[], from = 'Số') => `${from} tiếp theo của dãy ${l.map(vn).join(', ')}, … là số nào?`;

const DAYS = ['chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'], cap = (s: string) => s[0]!.toUpperCase() + s.slice(1), DAY_OPTIONS = DAYS.map(cap);
const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nga', 'Phúc', 'Quân', 'Sơn', 'Thảo', 'Uyên', 'Vy'];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', shift = (w: string, k: number) => [...w].map(c => ABC[(ABC.indexOf(c) + k + 26) % 26]).join('');
const SHAPE = { 'hình tròn': '●', 'hình vuông': '■', 'tam giác': '▲', 'hình thoi': '◆', 'ngôi sao': '★' } as const, SHAPES = Object.entries(SHAPE), ICONS = Object.values(SHAPE) as string[];
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
const GROUPS: [string, string[]][] = [
  ['loài thú', ['chó', 'mèo', 'trâu', 'hổ', 'voi', 'khỉ']], ['trái cây', ['táo', 'lê', 'chuối', 'xoài', 'nho', 'ổi']], ['đồ dùng học tập', ['bút', 'thước', 'tẩy', 'vở', 'compa']], ['phương tiện đi lại', ['xe đạp', 'ô tô', 'tàu hỏa', 'xe máy', 'máy bay']],
  ['nhạc cụ', ['đàn bầu', 'sáo', 'trống', 'guitar', 'violin']], ['màu sắc', ['đỏ', 'vàng', 'tím', 'xanh', 'nâu']], ['nghề nghiệp', ['bác sĩ', 'giáo viên', 'kỹ sư', 'nông dân', 'phi công']], ['bộ phận cơ thể', ['tay', 'chân', 'mũi', 'tai', 'mắt']],
  ['đồ nội thất', ['bàn', 'ghế', 'tủ', 'giường', 'kệ sách']], ['môn thể thao', ['bóng đá', 'cầu lông', 'bơi lội', 'bóng rổ', 'điền kinh']], ['đồ mặc', ['áo', 'quần', 'váy', 'áo khoác']], ['hiện tượng thời tiết', ['mưa', 'gió', 'nắng', 'tuyết', 'sương mù']],
];
// [quan hệ, các cặp]
const PAIRS: [string, [string, string][]][] = [
  ['từ và từ trái nghĩa', [['ngày', 'đêm'], ['to', 'nhỏ'], ['nhanh', 'chậm'], ['mở', 'đóng'], ['vui', 'buồn'], ['trẻ', 'già'], ['dài', 'ngắn'], ['mạnh', 'yếu']]],
  ['nước và thủ đô', [['Pháp', 'Paris'], ['Nhật Bản', 'Tokyo'], ['Ý', 'Rome'], ['Lào', 'Viêng Chăn'], ['Nga', 'Moskva'], ['Đức', 'Berlin'], ['Hàn Quốc', 'Seoul']]],
  ['nghề và dụng cụ', [['thợ mộc', 'cưa'], ['họa sĩ', 'cọ vẽ'], ['nông dân', 'cuốc'], ['thợ may', 'kim chỉ'], ['bác sĩ', 'ống nghe'], ['thợ ảnh', 'máy ảnh']]],
  ['cơ quan và giác quan', [['mắt', 'nhìn'], ['tai', 'nghe'], ['mũi', 'ngửi'], ['lưỡi', 'nếm']]],
  ['con vật và nơi ở', [['chim', 'tổ'], ['ong', 'tổ ong'], ['cá', 'nước'], ['nhện', 'mạng nhện'], ['trâu', 'chuồng']]],
];

// Câu đố người nói thật, người nói dối: dựng lời nói ngẫu nhiên rồi thử mọi khả năng, chỉ giữ câu có đúng một lời giải.
function knights(n: number): Row | null {
  const p = sample(NAMES, n), said = range(n).map(i => ({ who: one(range(n).filter(j => j !== i)), other: one(range(n).filter(j => j !== i)), kind: int(0, n === 2 ? 1 : 2) }));
  const claim = (s: typeof said[number], i: number, t: boolean[]) => (s.kind === 0 ? !t[s.who]! : s.kind === 1 ? t[s.who] === t[i] : t[s.who] === t[s.other]);
  if (said.some(s => s.kind === 2 && s.who === s.other)) return null;
  const fits = range(2 ** n).map(m => range(n).map(i => !!(m >> i & 1))).filter(t => said.every((s, i) => claim(s, i, t) === t[i]));
  if (fits.length !== 1) return null;
  const t = fits[0]!, group = (x: boolean[]) => { const l = p.filter((_, i) => x[i]); return l.length === n ? (n === 2 ? 'Cả hai' : 'Cả ba') : !l.length ? 'Không ai' : l.join(' và '); };
  const words = said.map((s, i) => `${p[i]} nói: “${s.kind === 0 ? `${p[s.who]} nói dối` : s.kind === 1 ? `Tôi và ${p[s.who]} cùng loại` : `${p[s.who]} và ${p[s.other]} cùng loại`}”.`).join(' ');
  const all = range(2 ** n).map(m => group(range(n).map(i => !!(m >> i & 1))));
  const liars = p.filter((_, i) => !t[i]);
  return choice(`Mỗi người hoặc luôn nói thật, hoặc luôn nói dối. ${words} Ai nói thật?`, group(t), all, `Thử lần lượt mọi khả năng, chỉ có một trường hợp không mâu thuẫn: ${liars.length === n ? 'không ai nói thật' : liars.length ? `${liars.join(' và ')} nói dối, ${group(t)} nói thật` : 'mọi người đều nói thật'}.`);
}
// Câu đố xếp thứ tự: thêm gợi ý cho đến khi chỉ còn một cách xếp.
function ranking(n: number): Row | null {
  const p = sample(NAMES, n), real = sample(p, n), at = (l: string[], x: string) => l.indexOf(x) + 1;
  let left = permutations(p); const clues: string[] = [];
  for (let i = 0; left.length > 1 && i < 30; i++) {
    const [a, b] = sample(p, 2) as [string, string], d = at(real, a) - at(real, b);
    const [text, ok] = one<[string, (l: string[]) => boolean]>([
      [d < 0 ? `${a} về trước ${b}` : `${a} về sau ${b}`, l => Math.sign(at(l, a) - at(l, b)) === Math.sign(d)],
      [d === -1 ? `${a} về ngay trước ${b}` : `${a} không về ngay trước ${b}`, l => (at(l, a) - at(l, b) === -1) === (d === -1)],
      [at(real, a) === 1 ? `${a} về nhất` : at(real, a) === n ? `${a} về cuối` : `${a} không về nhất cũng không về cuối`, l => at(real, a) === 1 ? at(l, a) === 1 : at(real, a) === n ? at(l, a) === n : at(l, a) > 1 && at(l, a) < n],
    ]);
    const rest = left.filter(ok);
    if (rest.length < left.length) { left = rest; clues.push(text); }
  }
  if (left.length !== 1 || clues.length > n || clues.length < 3) return null;
  const place = int(2, n - 1);
  return choice(`${n === 4 ? 'Bốn' : 'Năm'} người chạy thi, không ai về cùng lúc. ${clues.join('. ')}. Ai về thứ ${place}?`, real[place - 1]!, p, `Chỉ có một thứ tự thỏa mọi gợi ý: ${real.join(', ')}.`);
}
const clock = (m: number) => { const t = ((m % 1440) + 1440) % 1440; return `${Math.floor(t / 60)} giờ${t % 60 ? ` ${t % 60} phút` : ''}`; };
const painted = (n: number) => [(n - 2) ** 3, 6 * (n - 2) ** 2, 12 * (n - 2), 8] as const;
const paintedWhy = (n: number, faces: number) => faces === 0 ? `Bỏ lớp ngoài còn khối ${n - 2} × ${n - 2} × ${n - 2} bên trong.` : faces === 1 ? `Mỗi mặt có ${n - 2} × ${n - 2} khối nằm giữa, có 6 mặt.` : `Mỗi cạnh có ${n - 2} khối không nằm ở góc, có 12 cạnh.`;

const G: Record<string, Record<Difficulty, Row[]>> = {
  iq: {
    EASY: [
      ...gen('iq-giam', 7, () => { const d = int(3, 9), a = int(5 * d, 99), s = range(4).map(i => a - i * d), n = a - 4 * d; return numeric(next(s), n, `Mỗi số nhỏ hơn số trước ${d} đơn vị: ${s[3]} − ${d} = ${n}.`, [n + 1, s[3]! + d, n - d]); }),
      ...gen('iq-chu', 7, () => { const k = int(1, 4), a = int(0, 25 - 4 * k), s = range(5).map(i => ABC[a + i * k]!); return choice(`Theo bảng chữ cái tiếng Anh, chữ nào đứng sau dãy ${s.slice(0, 4).join(', ')}, …?`, s[4]!, range(5, -2).map(i => ABC[a + 4 * k + i]).filter((c): c is string => !!c), `Mỗi chữ cách chữ trước ${k} vị trí trong bảng chữ cái, sau ${s[3]} là ${s[4]}.`); }),
      ...gen('iq-khac-loai', 12, () => { const [[g, w], [h, x]] = sample(GROUPS, 2) as [typeof GROUPS[number], typeof GROUPS[number]], same = sample(w, 3), odd = one(x), all = sample([...same, odd], 4); return [`Từ nào khác loại: ${all.join(', ')}?`, [cap(odd), ...same.map(cap)] as Row[1], `${cap(same.join(', '))} đều là ${g}, còn “${odd}” thuộc nhóm ${h}.`]; }),
      ...gen('iq-cap', 12, () => { const [name, list] = one(PAIRS), [a, b] = sample(list, 2) as [[string, string], [string, string]]; return choice(`“${a[0]}” với “${a[1]}” cũng như “${b[0]}” với từ nào?`, cap(b[1]), list.map(p => cap(p[1])).filter(x => x !== cap(a[1]) || list.length < 5), `Quan hệ là ${name}: ${b[0]} – ${b[1]}.`); }),
    ],
    MEDIUM: [
      ...gen('iq-cong-tru', 9, () => { const u = int(4, 12), d = int(1, u - 2), s = [int(3, 30)]; for (let i = 0; i < 6; i++) s.push(s[i]! + (i % 2 ? -d : u)); return numeric(next(s.slice(0, 6)), s[6]!, `Quy luật xen kẽ cộng ${u} rồi trừ ${d}: ${s[5]} − ${d} = ${s[6]}.`, [s[5]! + u, s[6]! + 1, s[4]!]); }),
      ...gen('iq-thieu', 9, () => { const a = int(2, 25), d = int(4, 13), k = int(1, 3), s = range(5).map(i => a + i * d); return numeric(`Số nào còn thiếu trong dãy ${s.map((x, i) => (i === k ? '?' : x)).join(', ')}?`, s[k]!, `Dãy tăng đều ${d} đơn vị: ${s[k - 1]} + ${d} = ${s[k]}.`, [s[k]! + 1, s[k]! - 2, s[k - 1]! + 1]); }),
      ...gen('iq-ma', 9, () => { const [w, v] = sample(['MEO', 'CAM', 'BAN', 'TAY', 'HOA', 'NAM', 'SEN', 'TOM', 'GIO', 'LUA', 'RAU', 'KEM', 'DEN', 'MAY'], 2) as [string, string], k = one([1, 2, 3, -1, -2]), dir = k > 0 ? `đứng sau nó ${k}` : `đứng trước nó ${-k}`; return [`Nếu ${w} được mã hóa thành ${shift(w, k)} thì ${v} được mã hóa thành gì?`, [shift(v, k), shift(v, k + 1), shift(v, -k), shift(v, k - 1 || 5)] as Row[1], `Mỗi chữ được thay bằng chữ ${dir} vị trí trong bảng chữ cái tiếng Anh: ${v} thành ${shift(v, k)}.`]; }),
      ...gen('iq-bang', 9, () => { const op = one(['+', '−', '×'] as const), f = (a: number, b: number) => (op === '+' ? a + b : op === '−' ? a - b : a * b), rows = range(3).map(() => { const b = int(2, 8), a = int(b + 1, 12); return [a, b, f(a, b)] as const; }), [x, y, z] = rows[2]!; return numeric(`Trong bảng, hàng nào cũng theo một quy luật. Hàng cuối có ${x} và ${y}, số thay cho dấu hỏi là số nào?`, z, `Số thứ ba bằng số thứ nhất ${op} số thứ hai: ${x} ${op} ${y} = ${z}.`, [x + y, x * y, x - y].filter(n => n !== z), '', `${rows[0]!.join(' ')} / ${rows[1]!.join(' ')} / ${x} ${y} ?`); }),
    ],
    HARD: [
      ...gen('iq-fibo', 9, () => { const s = [int(1, 9), int(2, 12)]; for (let i = 0; i < 5; i++) s.push(s[i]! + s[i + 1]!); return s[0] === 1 && s[1] === 2 ? null : numeric(next(s.slice(0, 6)), s[6]!, `Mỗi số bằng tổng hai số liền trước: ${s[4]} + ${s[5]} = ${s[6]}.`, [s[5]! * 2, s[6]! + s[0]!, s[6]! - 2]); }),
      ...gen('iq-binh-phuong', 9, () => { const a = int(1, 5), c = one([-3, -2, -1, 1, 2, 3, 5]), s = range(6, a).map(n => n * n + c); if (s[0]! < 0) return null; const n = a + 5, sign = c > 0 ? '+' : '−'; return numeric(next(s.slice(0, 5)), s[5]!, `Mỗi số là một số chính phương ${c > 0 ? 'cộng' : 'trừ'} ${Math.abs(c)}: ${n}² ${sign} ${Math.abs(c)} = ${s[5]}.`, [n * n, s[5]! + 2, s[5]! - 2]); }),
      ...gen('iq-xen', 9, () => { const a = int(1, 9), b = int(30, 60), d = int(2, 6), e = int(3, 8), s = range(4).flatMap(i => [a + i * d, b - i * e]); return numeric(next(s.slice(0, 6)), s[6]!, `Hai dãy xen kẽ nhau: ${a}, ${a + d}, ${a + 2 * d} tăng ${d} và ${b}, ${b - e}, ${b - 2 * e} giảm ${e}. Số cần tìm là ${a + 2 * d} + ${d} = ${s[6]}.`, [s[7]!, s[6]! + e, s[6]! - 1]); }),
      ...gen('iq-tong-chu', 9, () => { const w = one(['CAM', 'BAN', 'MEO', 'HOA', 'SEN', 'TAY', 'GAO', 'BANH', 'CHIM', 'NHA', 'CAY', 'MUA', 'NUI', 'BIEN', 'SAO']), v = [...w].map(c => ABC.indexOf(c) + 1), t = sum(v); return numeric(`Cho A = 1, B = 2, C = 3, …, Z = 26 theo bảng chữ cái tiếng Anh. Tổng giá trị các chữ trong từ ${w} là bao nhiêu?`, t, `${[...w].map((c, i) => `${c} = ${v[i]}`).join(', ')}. Tổng là ${v.join(' + ')} = ${t}.`, [t + 1, t - 1, t + 3]); }),
    ],
    EXPERT: [
      ...gen('iq-lap-phuong', 9, () => { const a = int(1, 3), c = one([-1, 1, 2, 3, 4, 5, -2]), s = range(5, a).map(n => n ** 3 + c); if (s[0]! < 0) return null; const n = a + 4; return numeric(next(s.slice(0, 4)), s[4]!, `Mỗi số là một số lập phương ${c > 0 ? 'cộng' : 'trừ'} ${Math.abs(c)}: ${n}³ ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${s[4]}.`, [n ** 3, s[4]! + 6, s[4]! - 10]); }),
      ...gen('iq-nhan-cong-dan', 7, () => { const s = [int(2, 9)]; for (let i = 1; i <= 5; i++) s.push(s[i - 1]! * 2 + i); return s[0] === 6 ? null : numeric(next(s.slice(0, 5)), s[5]!, `Nhân 2 rồi cộng lần lượt 1, 2, 3, 4, 5: ${s[4]} × 2 + 5 = ${s[5]}.`, [s[4]! * 2, s[4]! * 2 + 4, s[5]! + 2]); }),
      ...gen('iq-chu-so', 9, () => { const s = [int(11, 89)]; for (let i = 0; i < 5; i++) s.push(s[i]! + sum([...String(s[i])].map(Number))); return numeric(next(s.slice(0, 5)), s[5]!, `Mỗi số bằng số trước cộng tổng các chữ số của nó: ${s[4]} + ${[...String(s[4])].join(' + ')} = ${s[5]}.`, [s[4]! + s[4]! - s[3]!, s[5]! + 1, s[5]! - 2]); }),
      ...gen('iq-phep-toan', 9, () => { const [name, f, show] = one<[string, (a: number, b: number) => number, (a: number, b: number) => string]>([['a × b + a', (a, b) => a * b + a, (a, b) => `${a} × ${b} + ${a}`], ['a × b − b', (a, b) => a * b - b, (a, b) => `${a} × ${b} − ${b}`], ['2 × a + b', (a, b) => 2 * a + b, (a, b) => `2 × ${a} + ${b}`], ['a × a + b', (a, b) => a * a + b, (a, b) => `${a} × ${a} + ${b}`]]), [a, b, c] = [int(2, 5), int(2, 6), int(2, 5)], x = f(a, b), y = f(x, c); return numeric(`Quy ước a ★ b = ${name}. Tính (${a} ★ ${b}) ★ ${c}.`, y, `${a} ★ ${b} = ${show(a, b)} = ${x}. Sau đó ${x} ★ ${c} = ${show(x, c)} = ${y}.`, [f(a, f(b, c)), y + c, y - a]); }),
    ],
  },
  logic: {
    EASY: [
      ...gen('lo-hang', 9, () => { const a = int(3, 15), b = int(3, 15); return numeric(`${one(NAMES)} đứng thứ ${a} tính từ đầu hàng và thứ ${b} tính từ cuối hàng. Hàng có bao nhiêu người?`, a + b - 1, `Bạn ấy được đếm hai lần nên phải trừ 1: ${a} + ${b} − 1 = ${a + b - 1}.`, [a + b, a + b - 2, a + b + 1], ' người'); }),
      ...gen('lo-hom-qua', 9, () => { const d = int(0, 6), [a, x] = one([['Hôm qua', -1], ['Ngày mai', 1], ['Hôm kia', -2], ['Ngày kia', 2]] as const), [b, y] = one([['ngày mai', 1], ['hôm qua', -1], ['ngày kia', 2]] as const); if (cap(b) === a) return null; const ans = DAYS[(d - x + y + 14) % 7]!; return choice(`${a} là ${DAYS[d]}. Vậy ${b} là thứ mấy?`, cap(ans), DAY_OPTIONS, `Hôm nay là ${DAYS[(d - x + 7) % 7]}, nên ${b} là ${ans}.`); }),
      ...gen('lo-tam-doan', 9, () => { const [all, who, does, not] = one([['học sinh lớp 5A', 'là học sinh lớp 5A', 'biết bơi', 'không biết bơi'], ['chú chó trong trại', 'là một chú chó trong trại', 'đã tiêm phòng', 'chưa tiêm phòng'], ['thành viên câu lạc bộ cờ', 'là thành viên câu lạc bộ cờ', 'có thẻ xanh', 'không có thẻ xanh'], ['nhân viên cửa hàng', 'là nhân viên cửa hàng', 'mặc đồng phục', 'không mặc đồng phục']] as const), n = one(NAMES); return rnd() < 0.5 ? [`Mọi ${all} đều ${does}. ${n} ${who}. Điều nào chắc chắn đúng?`, [`${n} ${does}`, `${n} ${not}`, `Chỉ ${n} ${does}`, 'Không kết luận được'], `Điều đúng với mọi ${all} thì đúng với ${n}.`] : [`Mọi ${all} đều ${does}. ${n} ${not}. Điều nào chắc chắn đúng?`, [`${n} không ${who}`, `${n} ${who}`, `${n} ${does}`, 'Không kết luận được'], `Nếu ${n} ${who} thì ${n} đã ${does}. Điều đó không xảy ra.`]; }),
      ...gen('lo-chan-le', 9, () => { const [a, b] = sample(NAMES, 2), x = int(6, 14), y = int(2, 5), z = int(1, 2); return numeric(`${a} hơn ${b} ${y} tuổi. Năm nay ${b} ${x} tuổi. ${z === 1 ? 'Năm sau' : 'Hai năm nữa'} ${a} bao nhiêu tuổi?`, x + y + z, `Năm nay ${a} ${x} + ${y} = ${x + y} tuổi, cộng thêm ${z} được ${x + y + z}.`, [x + y, x - y + z, x + z], ' tuổi'); }),
    ],
    MEDIUM: [
      ...gen('lo-gio', 9, () => { const a = int(7, 20) * 60 + int(1, 11) * 5, d = int(1, 3) * 60 + int(1, 11) * 5, e = a + d; return choice(`Buổi chiếu bắt đầu lúc ${clock(a)} và kéo dài ${clock(d)}. Buổi chiếu kết thúc lúc nào?`, cap(clock(e)), [e - 60, e + 60, e + 10, e - 10].map(m => cap(clock(m))), `${clock(a)} cộng ${Math.floor(d / 60)} giờ rồi cộng ${d % 60} phút là ${clock(e)}.`); }),
      ...gen('lo-huong', 9, () => { const D = ['Bắc', 'Đông', 'Nam', 'Tây'], s = int(0, 3), t = range(int(3, 4)).map(() => one([1, 3, 2])), e = (s + sum(t)) % 4; return choice(`Bạn đang quay mặt về hướng ${D[s]}, lần lượt ${t.map(x => (x === 1 ? 'quay phải' : x === 3 ? 'quay trái' : 'quay ra sau')).join(', ')}. Bây giờ bạn quay mặt về hướng nào?`, D[e]!, D, `Lần lượt qua các hướng ${t.reduce<number[]>((l, x) => [...l, (l.at(-1)! + x) % 4], [s]).map(i => D[i]).join(', ')}.`); }),
      ...gen('lo-thu-tu-4', 9, () => ranking(4)),
      ...gen('lo-cay', 9, () => { const n = int(5, 20), d = int(2, 8), end = rnd() < 0.5; return numeric(`${end ? `Trồng cây dọc một đoạn đường thẳng dài ${(n - 1) * d} m` : `Trồng cây quanh một hồ tròn chu vi ${n * d} m`}, cứ ${d} m một cây${end ? ', cả hai đầu đều có cây' : ''}. Cần bao nhiêu cây?`, n, end ? `Có ${(n - 1) * d} : ${d} = ${n - 1} khoảng, số cây nhiều hơn số khoảng 1.` : `Đường tròn khép kín nên số cây bằng số khoảng: ${n * d} : ${d} = ${n}.`, [n - 1, n + 1, n + 2], ' cây'); }),
    ],
    HARD: [
      ...gen('lo-that-doi-2', 5, () => knights(2)),
      ...gen('lo-thu-tu-5', 12, () => ranking(5)),
      ...gen('lo-tap-hop', 9, () => { const both = int(3, 9), a = both + int(4, 12), b = both + int(4, 12), none = int(2, 7), n = a + b - both + none, [x, y] = one([['Toán', 'Văn'], ['bóng đá', 'cầu lông'], ['trà', 'cà phê'], ['hát', 'vẽ']]); return numeric(`Trong ${n} người có ${a} người thích ${x}, ${b} người thích ${y}, ${both} người thích cả hai. Bao nhiêu người không thích thứ nào trong hai thứ đó?`, none, `Số người thích ít nhất một thứ là ${a} + ${b} − ${both} = ${a + b - both}. Còn lại ${n} − ${a + b - both} = ${none}.`, [none + both, both, none + 1], ' người'); }),
      ...gen('lo-can', 9, () => { const n = int(4, 80), k = range(6).find(i => 3 ** i >= n)!; return numeric(`Có ${n} đồng xu trông giống hệt nhau, trong đó đúng một đồng nhẹ hơn. Dùng cân đĩa, cần ít nhất bao nhiêu lần cân để chắc chắn tìm ra?`, k, `Mỗi lần cân chia được làm ba nhóm. ${3 ** (k - 1)} < ${n} ≤ ${3 ** k} nên cần ${k} lần.`, [k + 1, k - 1, k + 2], ' lần'); }),
    ],
    EXPERT: [
      ...gen('lo-that-doi-3', 12, () => knights(3)),
      ...gen('lo-lay-que', 9, () => { const k = int(4, 7), n = int(15, 60), r = n % (k + 1); return r ? numeric(`Hai người lần lượt lấy từ 1 đến ${k} que trong ${n} que, ai lấy que cuối cùng thì thắng. Người đi trước nên lấy mấy que ở lượt đầu để chắc thắng?`, r, `Để lại cho đối thủ một bội của ${k + 1}. ${n} chia ${k + 1} dư ${r} nên lấy ${r} que, sau đó luôn lấy bù cho đủ ${k + 1}.`, range(k, 1).filter(x => x !== r), ' que') : null; }),
      ...gen('lo-vong-tron', 7, () => { const n = int(5, 14); let c = range(n, 1), i = 0; const out: number[] = []; while (c.length > 1) { i = (i + 1) % c.length; out.push(c[i]!); c = c.filter((_, j) => j !== i); i %= c.length; } const a = c[0]!; return numeric(`${n} người đứng vòng tròn, đánh số từ 1 đến ${n}. Bắt đầu từ người số 1, cứ bỏ qua một người thì loại người kế tiếp, cho đến khi còn một người. Người còn lại mang số mấy?`, a, `Các số bị loại lần lượt là ${out.join(', ')}, còn lại số ${a}.`, [n, 1, a + 2, a + 1, a - 1, a - 2].filter(x => x !== a && x <= n && x > 0)); }),
      ...gen('lo-dirichlet', 8, () => { const [what, m] = one([['cùng tháng sinh', 12], ['sinh cùng một thứ trong tuần', 7], ['cùng mùa sinh', 4], ['cùng cung hoàng đạo', 12]] as const), k = int(3, 6), a = m * (k - 1) + 1; return numeric(`Cần ít nhất bao nhiêu người để chắc chắn có ${k} người ${what}?`, a, `Xui nhất là mỗi nhóm trong ${m} nhóm có ${k - 1} người, tức ${m * (k - 1)} người. Thêm một người là chắc chắn.`, [a - 1, m * k, m + k], ' người'); }),
    ],
  },
  toan: {
    EASY: [
      ...gen('to-tru', 9, () => { const a = int(52, 99), b = int(14, 48); return numeric(`${a} − ${b} bằng bao nhiêu?`, a - b, `${a} − ${b} = ${a - b}. Thử lại: ${a - b} + ${b} = ${a}.`, [a - b + 10, a - b - 10, a - b + 2]); }),
      ...gen('to-chia', 9, () => { const a = int(6, 15), b = int(3, 9); return numeric(`${a * b} : ${b} bằng bao nhiêu?`, a, `${b} × ${a} = ${a * b} nên ${a * b} : ${b} = ${a}.`, [a + 1, a - 1, a + 2]); }),
      ...gen('to-tien', 9, () => { const n = int(2, 6), p = int(3, 9), pay = Math.ceil((n * p + 1) / 10) * 10, what = one(['quyển vở', 'cây bút', 'hộp sữa', 'gói bánh']); return numeric(`Mua ${n} ${what} giá ${p} nghìn đồng một ${what.split(' ')[0]}, đưa ${pay} nghìn đồng. Được trả lại bao nhiêu?`, pay - n * p, `Tiền hàng là ${n} × ${p} = ${n * p} nghìn, trả lại ${pay} − ${n * p} = ${pay - n * p} nghìn.`, [n * p, pay - p, pay - n * p + 1], ' nghìn đồng'); }),
      ...gen('to-chu-vi', 9, () => { const a = int(4, 25), [n, k] = one([['Hình vuông', 4], ['Tam giác đều', 3], ['Lục giác đều', 6]] as const); return numeric(`${n} có cạnh ${a} cm thì chu vi bằng bao nhiêu?`, a * k, `${n} có ${k} cạnh bằng nhau: ${a} × ${k} = ${a * k} cm.`, [a * (k + 1), a * (k - 1), a * a], ' cm'); }),
    ],
    MEDIUM: [
      ...gen('to-tb', 7, () => { const l = range(4).map(() => int(5, 30)), t = sum(l); return t % 4 ? null : numeric(`Trung bình cộng của ${l.slice(0, 3).join(', ')} và ${l[3]} là bao nhiêu?`, t / 4, `(${l.join(' + ')}) : 4 = ${t} : 4 = ${t / 4}.`, [t / 4 + 1, t / 4 - 1, t]); }),
      ...gen('to-hcn', 7, () => { const b = int(3, 12), a = b + int(2, 9), area = rnd() < 0.5; return numeric(`Hình chữ nhật có chu vi ${2 * (a + b)} cm và chiều dài ${a} cm. ${area ? 'Diện tích bằng bao nhiêu?' : 'Chiều rộng bằng bao nhiêu?'}`, area ? a * b : b, `Chiều rộng là ${a + b} − ${a} = ${b} cm${area ? `, diện tích là ${a} × ${b} = ${a * b} cm²` : ''}.`, area ? [a * (a + 2 * b), 2 * (a + b), a * b + a] : [2 * (a + b) - a, b + 1, a + b], area ? ' cm²' : ' cm'); }),
      ...gen('to-phan-so', 7, () => { const [p, q] = one([[2, 3], [3, 4], [2, 5], [3, 5], [5, 6], [3, 8], [4, 7]] as const), k = int(4, 15); return numeric(`${p}/${q} của ${q * k} là bao nhiêu?`, p * k, `${q * k} : ${q} × ${p} = ${k} × ${p} = ${p * k}.`, [k, (q - p) * k, p * k + q]); }),
      ...gen('to-toc-do', 7, () => { const v = int(6, 16) * 5, h = one([1.5, 2, 2.5, 3, 4]); return v * h % 1 ? null : numeric(`Xe chạy ${v} km/h trong ${vn(h)} giờ thì đi được bao nhiêu km?`, v * h, `Quãng đường = ${v} × ${vn(h)} = ${vn(v * h)} km.`, [v * Math.ceil(h + 1), v * h - 10, v * h + 5], ' km'); }),
      ...gen('to-tong-hieu', 8, () => { const b = int(5, 40), d = int(2, 20), a = b + d; return numeric(`Hai số có tổng ${a + b} và hiệu ${d}. Số lớn là số nào?`, a, `Số lớn = (${a + b} + ${d}) : 2 = ${a}.`, [b, a + 1, a + b - d]); }),
    ],
    HARD: [
      ...gen('to-ucln', 7, () => { const g = int(6, 24), [m, n] = one([[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [5, 7], [4, 9]] as const); return numeric(`Ước chung lớn nhất của ${g * m} và ${g * n} là bao nhiêu?`, g, `${g * m} = ${g} × ${m}, ${g * n} = ${g} × ${n}, mà ${m} và ${n} nguyên tố cùng nhau.`, [g / 2, g * 2, g * m * n]); }),
      ...gen('to-bi', 7, () => { const a = int(2, 7), b = int(2, 7), c = int(2, 6), t = a + b + c; return choice(`Hộp có ${a} bi đỏ, ${b} bi xanh, ${c} bi vàng. Lấy ngẫu nhiên một viên, xác suất được bi đỏ là bao nhiêu?`, frac(a, t), [frac(a, b + c), frac(b + c, t), frac(1, a + 1), frac(a + 1, t + 2), frac(1, t)], `Có ${a} viên đỏ trong ${t} viên: ${a}/${t}${frac(a, t) === `${a}/${t}` ? '' : ` = ${frac(a, t)}`}.`); }),
      ...gen('to-pytago', 7, () => { const [a, b, c] = one([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const), k = int(1, 4), leg = rnd() < 0.5; return leg ? numeric(`Tam giác vuông có cạnh huyền ${c * k} cm và một cạnh góc vuông ${a * k} cm. Cạnh góc vuông còn lại dài bao nhiêu?`, b * k, `√(${c * k}² − ${a * k}²) = √${(b * k) ** 2} = ${b * k} cm.`, [(c - a) * k, b * k + 1, b * k + 2], ' cm') : numeric(`Tam giác vuông có hai cạnh góc vuông ${a * k} cm và ${b * k} cm. Cạnh huyền dài bao nhiêu?`, c * k, `√(${a * k}² + ${b * k}²) = √${(c * k) ** 2} = ${c * k} cm.`, [(a + b) * k, c * k + 1, c * k - 1], ' cm'); }),
      ...gen('to-uoc', 7, () => { const n = one([24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 56, 60, 64, 72, 80, 84, 90, 96, 100]), d = range(n, 1).filter(x => n % x === 0); return numeric(`Số ${n} có bao nhiêu ước số nguyên dương?`, d.length, `Các ước là ${d.join(', ')}: tất cả ${d.length} số.`, [d.length - 1, d.length - 2, d.length + 2]); }),
      ...gen('to-gia', 8, () => { const p = int(2, 9) * 100, d = one([10, 20, 25, 30, 40]), now = p * (100 - d) / 100; return numeric(`Sau khi giảm ${d}%, chiếc áo có giá ${now} nghìn đồng. Giá ban đầu là bao nhiêu?`, p, `${now} nghìn là ${100 - d}% giá ban đầu: ${now} : ${100 - d} × 100 = ${p} nghìn.`, [now + d, Math.round(now * (100 + d) / 100), p + 50], ' nghìn đồng'); }),
    ],
    EXPERT: [
      ...gen('to-tan-cung', 7, () => { const a = one([2, 3, 7, 8]), n = int(20, 199), c = [1, 2, 3, 4].map(k => a ** k % 10), r = c[(n - 1) % 4]!; return numeric(`Chữ số tận cùng của ${a} mũ ${n} là chữ số nào?`, r, `Chữ số tận cùng lặp theo chu kỳ ${c.join(', ')}. ${n} chia 4 dư ${n % 4} nên chữ số cần tìm là ${r}.`, c.filter(x => x !== r)); }),
      ...gen('to-chia-het', 7, () => { const [a, b] = one([[2, 3], [3, 4], [2, 5], [4, 5], [3, 7], [5, 7], [2, 7]] as const), n = one([50, 60, 80, 100, 120, 150]), x = Math.floor(n / a), y = Math.floor(n / b), z = Math.floor(n / (a * b)), t = range(n, 1).filter(i => i % a === 0 || i % b === 0).length; return x + y - z !== t ? null : numeric(`Từ 1 đến ${n} có bao nhiêu số chia hết cho ${a} hoặc ${b}?`, t, `${x} số chia hết cho ${a}, ${y} số chia hết cho ${b}, trừ ${z} số chia hết cho cả hai: ${t}.`, [x + y, n - t, t + 1]); }),
      ...gen('to-xep-chu', 7, () => { const w = one(['TOAN', 'HOCHOI', 'SASA', 'MAMA', 'CACAO', 'NANG', 'COCO', 'THANH', 'BABY', 'LELE', 'XOAN', 'KHKT']), f = (k: number): number => (k < 2 ? 1 : k * f(k - 1)), dup = [...new Set(w)].map(c => [...w].filter(x => x === c).length).filter(x => x > 1), a = f(w.length) / dup.reduce((p, k) => p * f(k), 1); return numeric(`Có bao nhiêu cách sắp xếp khác nhau các chữ cái của ${w}?`, a, dup.length ? `${w.length}! : ${dup.map(k => `${k}!`).join(' : ')} = ${f(w.length)} : ${dup.reduce((p, k) => p * f(k), 1)} = ${a}, vì có chữ lặp lại.` : `${w.length} chữ khác nhau nên có ${w.length}! = ${a} cách.`, [f(w.length), a / 2, a * 3, a + 6].filter(x => x !== a)); }),
      ...gen('to-da-giac', 7, () => { const n = int(7, 20), t = rnd() < 0.5; return t ? numeric(`Đa giác lồi ${n} cạnh có tổng các góc trong bằng bao nhiêu độ?`, (n - 2) * 180, `(${n} − 2) × 180° = ${(n - 2) * 180}°.`, [n * 180, (n - 1) * 180, (n - 3) * 180], '°') : numeric(`Đa giác lồi có ${n} cạnh thì có bao nhiêu đường chéo?`, n * (n - 3) / 2, `n(n − 3) : 2 = ${n} × ${n - 3} : 2 = ${n * (n - 3) / 2}.`, [n * (n - 1) / 2, n * (n - 3), n * (n - 3) / 2 + n]); }),
      ...gen('to-xuc-xac', 8, () => { const two = rnd() < 0.6, s = two ? int(3, 11) : int(4, 16), all = two ? range(6, 1).flatMap(a => range(6, 1).map(b => a + b)) : range(6, 1).flatMap(a => range(6, 1).flatMap(b => range(6, 1).map(c => a + b + c))), k = all.filter(x => x === s).length, n = all.length; return choice(`Gieo ${two ? 'hai' : 'ba'} con xúc xắc cân đối. Xác suất để tổng số chấm bằng ${s} là bao nhiêu?`, frac(k, n), [frac(k + 1, n), frac(k + 2, n), frac(Math.max(1, k - 1), n), frac(1, two ? 11 : 16), frac(k + 3, n)], `Có ${k} cách trong ${n} khả năng: ${k}/${n}${frac(k, n) === `${k}/${n}` ? '' : ` = ${frac(k, n)}`}.`); }),
    ],
  },
  'thi-giac': {
    EASY: [
      ...gen('tg-lap', 10, () => { const k = int(2, 4), s = sample(ICONS, k), n = int(5, 8), a = s[n % k]!; return n < 2 * k ? null : choice(`Hình nào tiếp theo trong dãy ${range(n).map(i => s[i % k]).join(' ')} …?`, a, ICONS, `Nhóm ${s.join(' ')} lặp lại, nên tiếp theo là ${a}.`); }),
      ...gen('tg-guong', 9, () => { const good = one([...'AHIMOTUVWXY']), bad = sample([...'BCDEFGJKLNPQRSZ'], 3), all = sample([good, ...bad], 4); return [`Đặt gương thẳng đứng bên cạnh, chữ in hoa nào trông vẫn như cũ: ${all.join(', ')}?`, [good, ...bad] as Row[1], `Chữ ${good} có nửa trái và nửa phải đối xứng nhau, các chữ còn lại thì không.`]; }),
      ...gen('tg-hon', 9, () => { const [a, b] = sample(SHAPES, 2) as [[string, string], [string, string]], r = 3, c = int(3, 6), cells = range(r * c).map(() => (rnd() < 0.62 ? a[1] : b[1])), n = cells.filter(x => x === a[1]).length, d = 2 * n - r * c; return d < 1 ? null : numeric(`Lưới ${r} hàng, ${c} cột chỉ có ${a[0]} và ${b[0]}. Số ${a[0]} nhiều hơn số ${b[0]} bao nhiêu?`, d, `Có ${n} ${a[0]} và ${r * c - n} ${b[0]}: ${n} − ${r * c - n} = ${d}.`, [n, r * c - n, d + 2], '', range(r).map(i => cells.slice(i * c, (i + 1) * c).join(' ')).join(' / ')); }),
      ...gen('tg-khoi', 8, () => { const a = int(2, 4), b = int(2, 5), c = int(2, 5); return numeric(`Khối hộp xếp kín từ các khối lập phương nhỏ, dài ${b} khối, rộng ${a} khối, cao ${c} khối. Có tất cả bao nhiêu khối nhỏ?`, a * b * c, `Mỗi lớp có ${b} × ${a} = ${a * b} khối, có ${c} lớp: ${a * b * c}.`, [a * b, a + b + c, a * b * c - a, a * b * c + b], ' khối'); }),
    ],
    MEDIUM: [
      ...gen('tg-can-bang', 9, () => { const [x, y] = sample(ICONS, 2), a = int(2, 9), b = int(2, 12); return a === b ? null : numeric(`Biết ${x} + ${x} = ${2 * a} và ${x} + ${y} = ${a + b}. Vậy ${y} bằng bao nhiêu?`, b, `${x} = ${2 * a} : 2 = ${a}, nên ${y} = ${a + b} − ${a} = ${b}.`, [a, a + b, b + 1]); }),
      ...gen('tg-kim-gio', 9, () => { const h = int(1, 12), half = rnd() < 0.5, raw = Math.abs(h % 12 * 30 + (half ? 15 - 180 : 0)), a = Math.min(raw, 360 - raw); return numeric(`Lúc ${h} giờ ${half ? 'rưỡi' : 'đúng'}, góc nhỏ hơn giữa kim giờ và kim phút là bao nhiêu độ?`, a, half ? `Kim phút ở số 6, kim giờ ở giữa số ${h} và số ${h % 12 + 1}. Mỗi khoảng số là 30° nên góc là ${a}°.` : `Kim phút ở số 12, kim giờ ở số ${h}. Mỗi khoảng số là 30° nên góc là ${a}°.`, [a + 15, a - 15, a + 30].filter(x => x <= 180), '°'); }),
      ...gen('tg-xoay', 9, () => { const s = int(0, 7), k = one([1, 2, 3, 5, 6, 7]), l = range(5).map(i => ARROWS[(s + i * k) % 8]!), deg = k <= 4 ? k * 45 : (8 - k) * 45; return choice(`Mũi tên quay đều theo một quy luật: ${l.slice(0, 4).join(' ')} … Mũi tên tiếp theo là gì?`, l[4]!, ARROWS, `Mỗi bước mũi tên quay ${deg}° ${k <= 4 ? 'theo' : 'ngược'} chiều kim đồng hồ.`); }),
      ...gen('tg-gap', 8, () => { const f = int(2, 5), k = int(1, 4); return numeric(`Gấp đôi tờ giấy ${f} lần liên tiếp rồi bấm ${k} lỗ xuyên qua mọi lớp, không trúng nếp gấp. Mở ra có bao nhiêu lỗ?`, 2 ** f * k, `Gấp ${f} lần được ${2 ** f} lớp, mỗi lớp có ${k} lỗ: ${2 ** f * k}.`, [2 * f * k, 2 ** (f - 1) * k, 2 ** f + k], ' lỗ'); }),
    ],
    HARD: [
      ...gen('tg-guong-dong-ho', 9, () => { const h = int(1, 11), m = int(1, 11) * 5, t = 720 - h * 60 - m, show = (x: number) => { const v = ((x % 720) + 720) % 720; return `${Math.floor(v / 60) || 12} giờ ${v % 60} phút`; }; return choice(`Đồng hồ kim không có số chỉ ${h} giờ ${m} phút. Nhìn qua gương, nó trông giống mấy giờ?`, show(t), [show(t + 60), show(t - 60), show(h * 60 + m), show(t + 30)], `Gương đảo trái phải nên lấy 12 giờ trừ đi ${h} giờ ${m} phút, được ${show(t)}.`); }),
      ...gen('tg-hinh-vuong', 9, () => { const r = int(2, 6), c = int(3, 8), k = range(Math.min(r, c), 1).map(s => (r - s + 1) * (c - s + 1)), t = sum(k); return r > c ? null : numeric(`Lưới ô vuông ${r} hàng, ${c} cột có tất cả bao nhiêu hình vuông lớn nhỏ?`, t, `Đếm theo cỡ 1 × 1, 2 × 2, …: ${k.join(' + ')} = ${t}.`, [r * c, t + 1, t - k.at(-1)!]); }),
      ...gen('tg-ba-hinh', 9, () => { const [x, y, z] = sample(ICONS, 3), a = int(2, 9), b = int(2, 9), c = int(2, 9); return a === b || b === c || a === c ? null : numeric(`Biết ${x} + ${y} = ${a + b}, ${y} + ${z} = ${b + c}, ${x} + ${z} = ${a + c}. Vậy ${x} bằng bao nhiêu?`, a, `Cộng cả ba được 2 × (${x} + ${y} + ${z}) = ${2 * (a + b + c)}, nên tổng ba hình là ${a + b + c}. Trừ ${y} + ${z} = ${b + c} còn ${a}.`, [b, c, a + 1]); }),
      ...gen('tg-xuc-xac', 8, () => { const s = range(3).map(i => (rnd() < 0.5 ? i + 1 : 6 - i)), t = sum(s); return numeric(`Xúc xắc chuẩn có hai mặt đối diện cộng lại bằng 7. Bạn nhìn thấy ba mặt ${s.sort().join(', ')}. Tổng số chấm của ba mặt bị khuất là bao nhiêu?`, 21 - t, `Sáu mặt có tổng 21 chấm: 21 − ${t} = ${21 - t}.`, [t, 21 - t + 1, 21 - t - 2]); }),
    ],
    EXPERT: [
      ...gen('tg-son', 9, () => { const n = int(4, 8), f = int(0, 2), a = painted(n)[f]!; return numeric(`Khối lập phương cạnh ${n} được sơn kín mặt ngoài rồi cắt thành ${n ** 3} khối nhỏ cạnh 1. Bao nhiêu khối nhỏ ${f ? `có đúng ${f} mặt sơn` : 'không được sơn mặt nào'}?`, a, `${paintedWhy(n, f)} Tổng cộng ${a} khối.`, painted(n).filter(x => x !== a), ' khối'); }),
      ...gen('tg-goc-phut', 9, () => { const h = int(1, 11), m = one([10, 20, 40, 50]), raw = Math.abs(30 * h - 5.5 * m), a = Math.min(raw, 360 - raw); return numeric(`Lúc ${h} giờ ${m} phút, góc nhỏ hơn giữa kim giờ và kim phút là bao nhiêu độ?`, a, `Kim giờ đã quay ${h} × 30° + ${m} × 0,5° = ${h * 30 + m / 2}°, kim phút ở ${m * 6}°. Góc nhỏ hơn là ${a}°.`, [a + 5, a + 10, a - 5, a - 10].filter(x => x > 0 && x <= 180), '°'); }),
      ...gen('tg-tam-giac', 8, () => { const n = int(3, 9), k = int(1, 4), t = (n + 2) * (n + 1) / 2 * k; return numeric(`Từ một đỉnh của tam giác kẻ ${n} đoạn thẳng xuống cạnh đối diện${k > 1 ? `, rồi kẻ thêm ${k - 1} đường song song với cạnh đó cắt qua hình` : ''}. Có tất cả bao nhiêu tam giác?`, t, `Có ${n + 2} tia từ đỉnh, chọn 2 tia được ${(n + 2) * (n + 1) / 2} tam giác${k > 1 ? ` ứng với mỗi đáy, có ${k} đáy: ${t}` : ''}.`, [(n + 1) * k, t + n, t - k]); }),
      ...gen('tg-khoi-khuyet', 9, () => { const n = int(3, 6), t = n * (n + 1) * (2 * n + 1) / 6; return rnd() < 0.5 ? numeric(`Tháp xếp từ khối lập phương nhỏ, mỗi tầng là một hình vuông: tầng trên cùng cạnh 1, xuống mỗi tầng cạnh tăng 1, tầng đáy cạnh ${n}. Có bao nhiêu khối?`, t, `${range(n, 1).map(i => `${i}²`).join(' + ')} = ${t}.`, [n ** 3, n * (n + 1) / 2, t - n], ' khối') : (() => { const h = int(3, 9), a = 4 * h + 1; return numeric(`Xếp hình chữ thập: một khối ở giữa và bốn cánh, mỗi cánh dài ${h} khối. Nếu chồng ${n} tầng như vậy thì cần bao nhiêu khối?`, a * n, `Mỗi tầng có 4 × ${h} + 1 = ${a} khối, ${n} tầng là ${a * n}.`, [4 * h * n, a + n, a * (n - 1)], ' khối'); })(); }),
    ],
  },
};
export const EXTRA: Record<string, Record<Difficulty, Row[]>> = { ...G, 'kien-thuc': KNOWLEDGE };
