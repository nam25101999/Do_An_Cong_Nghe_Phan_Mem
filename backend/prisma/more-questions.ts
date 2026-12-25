import type { Difficulty } from '../src/generated/prisma/client.js';
import type { Row } from './questions.js';

// Câu hỏi sinh theo công thức: đáp án do chương trình tính nên luôn đúng. Hạt giống cố định, lần nào chạy cũng ra cùng một bộ.
function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = random(20261226);
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const one = <T>(list: readonly T[]): T => list[int(0, list.length - 1)]!;
const sample = <T>(list: readonly T[], n: number): T[] => { const rest = [...list]; return Array.from({ length: n }, () => rest.splice(int(0, rest.length - 1), 1)[0]!); };
const vn = (n: number) => String(n).replace('-', '−');

// Ba đáp án nhiễu gần với đáp án đúng, không trùng nhau và không âm nếu đáp án không âm.
function numeric(text: string, answer: number, explanation: string, near: number[] = [], figure?: string): Row {
  const wrong = new Set<number>();
  for (const n of near) if (Number.isInteger(n) && n !== answer && (n >= 0 || answer < 0) && wrong.size < 3) wrong.add(n);
  while (wrong.size < 3) { const n = answer + one([-10, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10]); if (n !== answer && (n >= 0 || answer < 0)) wrong.add(n); }
  return [text, [vn(answer), ...[...wrong].map(vn)] as Row[1], explanation, figure];
}
function choice(text: string, answer: string, all: readonly string[], explanation: string, figure?: string): Row {
  return [text, [answer, ...sample(all.filter(x => x !== answer), 3)] as Row[1], explanation, figure];
}
function many(count: number, make: () => Row): Row[] {
  const rows = new Map<string, Row>();
  for (let tries = 0; rows.size < count && tries < 5000; tries++) { const r = make(); rows.set(r[0], rows.get(r[0]) ?? r); }
  return [...rows.values()];
}
const seq = (list: number[]) => `Số tiếp theo của dãy ${list.map(vn).join(', ')}, … là số nào?`;
const day = (d: number) => DAYS[d]!.replace('Thứ', 'thứ');
const DAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const SHAPES = [['ngôi sao', '★'], ['hình tròn', '●'], ['hình vuông', '■'], ['tam giác', '▲'], ['hình thoi', '◆']] as const;
const ARROWS = ['↑', '→', '↓', '←'];
const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nga', 'Phúc', 'Quân'];

export const MORE: Record<string, Record<Difficulty, Row[]>> = {
  iq: {
    EASY: many(10, () => { const a = int(1, 20), d = int(3, 12), s = [0, 1, 2, 3].map(i => a + i * d); return numeric(seq(s), a + 4 * d, `Mỗi số lớn hơn số trước ${d} đơn vị: ${s[3]} + ${d} = ${a + 4 * d}.`, [a + 4 * d + 1, a + 5 * d, a + 4 * d - 2]); }),
    MEDIUM: many(10, () => { const a = int(2, 7), k = int(2, 4), s = [0, 1, 2, 3].map(i => a * k ** i), n = a * k ** 4; return numeric(seq(s), n, `Mỗi số gấp ${k} lần số trước: ${s[3]} × ${k} = ${n}.`, [s[3]! + s[2]!, n - k, n + a]); }),
    HARD: many(10, () => { const a = int(1, 12), d = int(1, 6), e = int(2, 5), s = [a]; for (let i = 0; i < 4; i++) s.push(s[i]! + d + i * e); const gap = d + 4 * e, n = s[4]! + gap; return numeric(seq(s), n, `Khoảng cách giữa các số tăng đều ${e} đơn vị, khoảng cách tiếp theo là ${gap}: ${s[4]} + ${gap} = ${n}.`, [n - e, n + e, s[4]! + d]); }),
    EXPERT: many(10, () => { const a = int(1, 6), k = int(2, 3), c = one([-2, -1, 1, 2, 3, 4]), s = [a]; for (let i = 0; i < 4; i++) s.push(s[i]! * k + c); if (new Set(s).size < 5 || s.some(x => x < 1)) return many(1, () => numeric(seq([2, 7, 22, 67]), 202, 'Mỗi số bằng số trước nhân 3 rồi cộng 1: 67 × 3 + 1 = 202.', [201, 134, 203]))[0]!; const n = s[4]! * k + c; return numeric(seq(s), n, `Mỗi số bằng số trước nhân ${k} rồi ${c > 0 ? `cộng ${c}` : `trừ ${-c}`}: ${s[4]} × ${k} ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${n}.`, [s[4]! * k, n + k, n - c - c]); }),
  },
  toan: {
    EASY: many(10, () => { if (rnd() < 0.5) { const a = int(23, 89), b = int(14, 79); return numeric(`${a} + ${b} bằng bao nhiêu?`, a + b, `${a} + ${b} = ${a + b}.`, [a + b - 10, a + b + 1, a + b + 10]); } const a = int(3, 9), b = int(11, 19); return numeric(`${a} × ${b} bằng bao nhiêu?`, a * b, `${a} × ${b} = ${a} × 10 + ${a} × ${b - 10} = ${a * b}.`, [a * b + a, a * b - a, a * b + 10]); }),
    MEDIUM: many(10, () => { if (rnd() < 0.5) { const p = one([5, 10, 20, 25, 30, 40, 60, 75]), n = int(2, 18) * 20; return numeric(`${p}% của ${n} là bao nhiêu?`, n * p / 100, `${n} × ${p} : 100 = ${n * p / 100}.`, [n * p / 100 + 5, n * p / 50, p]); } const k = int(2, 9), x = int(3, 15), c = int(4, 30); return numeric(`Tìm x biết ${k}x + ${c} = ${k * x + c}.`, x, `${k}x = ${k * x + c} − ${c} = ${k * x}, nên x = ${x}.`, [x + 1, x - 1, k * x]); }),
    HARD: many(10, () => { if (rnd() < 0.5) { const b = int(12, 48), a = b + int(2, 9); return numeric(`${a}² − ${b}² bằng bao nhiêu?`, a * a - b * b, `Hằng đẳng thức: (${a} − ${b}) × (${a} + ${b}) = ${a - b} × ${a + b} = ${a * a - b * b}.`, [(a - b) ** 2, a * a - b * b + a - b, a + b]); } const g = int(4, 18), [m, n] = one([[2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [4, 7]]); return numeric(`Bội chung nhỏ nhất của ${g * m!} và ${g * n!} là bao nhiêu?`, g * m! * n!, `${g * m!} = ${g} × ${m}, ${g * n!} = ${g} × ${n}, nên bội chung nhỏ nhất là ${g} × ${m} × ${n} = ${g * m! * n!}.`, [g, g * m! * g * n!, g * n!]); }),
    EXPERT: many(10, () => { const n = int(6, 12), k = int(2, 3), c = k === 2 ? n * (n - 1) / 2 : n * (n - 1) * (n - 2) / 6, ordered = k === 2 ? n * (n - 1) : n * (n - 1) * (n - 2); if (rnd() < 0.6) return numeric(`Có bao nhiêu cách chọn ra ${k} người từ một nhóm ${n} người?`, c, `Không tính thứ tự nên là tổ hợp: ${ordered} : ${k === 2 ? 2 : 6} = ${c}.`, [ordered, n * k, c + n]); return numeric(`Có bao nhiêu cách chọn một trưởng nhóm và một phó nhóm từ ${n} người?`, n * (n - 1), `${n} cách chọn trưởng nhóm, còn ${n - 1} cách chọn phó nhóm: ${n} × ${n - 1} = ${n * (n - 1)}.`, [n * (n - 1) / 2, n * n, 2 * n]); }),
  },
  logic: {
    EASY: many(10, () => { const p = sample(NAMES, 4), [verb, low, high] = one([['cao hơn', 'thấp nhất', 'cao nhất'], ['nặng hơn', 'nhẹ nhất', 'nặng nhất'], ['chạy nhanh hơn', 'chạy chậm nhất', 'chạy nhanh nhất'], ['nhiều tuổi hơn', 'ít tuổi nhất', 'nhiều tuổi nhất']] as const), last = rnd() < 0.5; return choice(`${p[0]} ${verb} ${p[1]}, ${p[1]} ${verb} ${p[2]}, ${p[2]} ${verb} ${p[3]}. Ai ${last ? low : high}?`, last ? p[3]! : p[0]!, p, `Xếp theo thứ tự giảm dần: ${p.join(', ')}.`); }),
    MEDIUM: many(10, () => { const d = int(0, 6), n = int(16, 100), a = (d + n) % 7; return choice(`Hôm nay là ${day(d)}. Sau ${n} ngày nữa là thứ mấy?`, DAYS[a]!, DAYS, n % 7 ? `${n} chia 7 dư ${n % 7}, nên đếm thêm ${n % 7} ngày từ ${day(d)} được ${day(a)}.` : `${n} chia hết cho 7 nên vẫn là ${day(d)}.`); }),
    HARD: many(10, () => { const colors = int(3, 6), need = int(2, 5), n = colors * (need - 1) + 1; return numeric(`Hộp kín có rất nhiều viên bi thuộc ${colors} màu. Cần lấy ít nhất bao nhiêu viên để chắc chắn có ${need} viên cùng màu?`, n, `Xui nhất là mỗi màu mới có ${need - 1} viên, tức là ${n - 1} viên. Lấy thêm một viên thì chắc chắn đủ.`, [n - 1, colors * need, colors + need]); }),
    EXPERT: many(10, () => { const n = int(6, 20), t = n * (n - 1) / 2; return numeric(`Trong buổi họp, mỗi cặp bắt tay nhau đúng một lần và có tất cả ${t} cái bắt tay. Có bao nhiêu người dự?`, n, `Với n người có n × (n − 1) : 2 cái bắt tay. ${n} × ${n - 1} : 2 = ${t} nên n = ${n}.`, [n - 1, n + 1, n + 2]); }),
  },
  'thi-giac': {
    EASY: many(10, () => { const [a, b] = sample(SHAPES, 2) as [typeof SHAPES[number], typeof SHAPES[number]], rows = int(3, 4), cols = int(3, 6), cells = Array.from({ length: rows * cols }, () => (rnd() < 0.42 ? a[1] : b[1])), n = cells.filter(x => x === a[1]).length; const figure = Array.from({ length: rows }, (_, r) => cells.slice(r * cols, (r + 1) * cols).join(' ')).join(' / '); return numeric(`Lưới ${rows} hàng, ${cols} cột dưới đây có bao nhiêu ${a[0]} xen với ${b[0]}?`, n, `Đếm từng hàng rồi cộng lại được ${n} ${a[0]}.`, [n + 1, n - 1, n + 2], figure); }),
    MEDIUM: many(10, () => { const k = int(3, 5), s = sample(SHAPES, k).map(x => x[1]), n = int(17, 60), a = s[(n - 1) % k]!; return choice(`Nhóm ${k} hình đầu tiên cứ lặp lại mãi. Hình thứ ${n} là hình nào?`, a, SHAPES.map(x => x[1]), n % k ? `${n} chia ${k} dư ${n % k} nên hình thứ ${n} giống hình thứ ${n % k}.` : `${n} chia hết cho ${k} nên hình thứ ${n} giống hình thứ ${k}.`, [...s, ...s].slice(0, k + 2).join(' ')); }),
    HARD: many(10, () => { const start = int(0, 3), n = int(5, 30), way = rnd() < 0.5, a = (((start + (way ? n : -n)) % 4) + 4) % 4; return choice(`Mũi tên ${ARROWS[start]} quay ${way ? 'theo' : 'ngược'} chiều kim đồng hồ ${n} lần, mỗi lần 90°. Cuối cùng nó chỉ hướng nào?`, ARROWS[a]!, ARROWS, n % 4 ? `Cứ 4 lần quay là về chỗ cũ. ${n} chia 4 dư ${n % 4}, nên chỉ cần quay ${n % 4} lần.` : `Cứ 4 lần quay là về chỗ cũ, mà ${n} chia hết cho 4.`); }),
    EXPERT: many(10, () => { const r = int(2, 5), c = int(2, 6), n = r * (r + 1) * c * (c + 1) / 4; return numeric(`Lưới ô vuông ${r} hàng, ${c} cột có tất cả bao nhiêu hình chữ nhật lớn nhỏ, tính cả hình vuông?`, n, `Chọn 2 trong ${r + 1} đường ngang và 2 trong ${c + 1} đường dọc: ${r * (r + 1) / 2} × ${c * (c + 1) / 2} = ${n}.`, [r * c, n - r * c, (r + 1) * (c + 1)]); }),
  },
  'kien-thuc': {
    EASY: [
      ['Con sông nào chảy qua Hà Nội?', ['Sông Hồng', 'Sông Hương', 'Sông Hàn', 'Sông Sài Gòn'], 'Sông Hồng chảy qua Hà Nội. Sông Hương ở Huế, sông Hàn ở Đà Nẵng.'],
      ['Loài động vật nào lớn nhất hành tinh?', ['Cá voi xanh', 'Voi châu Phi', 'Cá mập voi', 'Hươu cao cổ'], 'Cá voi xanh có thể dài khoảng 30 m, lớn nhất trong mọi loài từng được biết đến.'],
      ['Một thế kỷ có bao nhiêu năm?', ['100', '10', '50', '1000'], 'Một thế kỷ là 100 năm, một thiên niên kỷ là 1000 năm.'],
      ['Cơ quan nào bơm máu đi khắp cơ thể người?', ['Tim', 'Phổi', 'Gan', 'Thận'], 'Tim co bóp để đẩy máu đi khắp cơ thể.'],
      ['Tết Trung thu rơi vào ngày nào âm lịch?', ['Rằm tháng Tám', 'Rằm tháng Giêng', 'Mùng 5 tháng Năm', 'Rằm tháng Bảy'], 'Tết Trung thu là ngày 15 tháng 8 âm lịch.'],
      ['Trái Đất quay quanh Mặt Trời một vòng mất khoảng bao lâu?', ['1 năm', '1 ngày', '1 tháng', '1 tuần'], 'Một vòng quanh Mặt Trời mất khoảng 365,25 ngày.'],
    ],
    MEDIUM: [
      ['Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập ở đâu?', ['Quảng trường Ba Đình', 'Bến Nhà Rồng', 'Dinh Độc Lập', 'Hoàng thành Huế'], 'Ngày 2 tháng 9 năm 1945, tại Quảng trường Ba Đình, Hà Nội.'],
      ['Nước nào có diện tích lớn nhất thế giới?', ['Nga', 'Canada', 'Trung Quốc', 'Hoa Kỳ'], 'Nga rộng khoảng 17 triệu km².'],
      ['Công thức hóa học của muối ăn là gì?', ['NaCl', 'KCl', 'H₂O', 'CaCO₃'], 'Muối ăn là natri clorua, NaCl.'],
      ['Bộ xương người trưởng thành có bao nhiêu xương?', ['206', '186', '250', '312'], 'Trẻ sơ sinh có nhiều hơn, một số xương liền lại khi lớn lên còn 206.'],
      ['Ai vẽ bức tranh Mona Lisa?', ['Leonardo da Vinci', 'Michelangelo', 'Vincent van Gogh', 'Pablo Picasso'], 'Leonardo da Vinci vẽ Mona Lisa đầu thế kỷ 16.'],
      ['Phố cổ nào của Việt Nam là Di sản văn hóa thế giới từ năm 1999?', ['Hội An', 'Đồng Văn', 'Phố Hiến', 'Bao Vinh'], 'UNESCO công nhận đô thị cổ Hội An năm 1999.'],
    ],
    HARD: [
      ['Cuộc khởi nghĩa Hai Bà Trưng nổ ra năm nào?', ['Năm 40', 'Năm 248', 'Năm 542', 'Năm 722'], 'Hai Bà Trưng khởi nghĩa năm 40, chống lại nhà Đông Hán.'],
      ['Kim loại nào ở thể lỏng trong điều kiện thường?', ['Thủy ngân', 'Chì', 'Kẽm', 'Thiếc'], 'Thủy ngân nóng chảy ở khoảng −39 °C.'],
      ['Con người đặt chân lên Mặt Trăng lần đầu năm nào?', ['1969', '1957', '1961', '1972'], 'Tàu Apollo 11 đáp xuống Mặt Trăng tháng 7 năm 1969.'],
      ['Nhóm máu nào có thể truyền hồng cầu cho mọi nhóm máu khác?', ['O Rh−', 'AB Rh+', 'A Rh+', 'B Rh−'], 'Hồng cầu O Rh− không có kháng nguyên A, B và RhD.'],
      ['Sa mạc nóng lớn nhất thế giới là sa mạc nào?', ['Sahara', 'Gobi', 'Kalahari', 'Atacama'], 'Sahara ở Bắc Phi rộng khoảng 9 triệu km².'],
      ['Ai viết Hịch tướng sĩ?', ['Trần Hưng Đạo', 'Lý Thường Kiệt', 'Nguyễn Trãi', 'Quang Trung'], 'Trần Quốc Tuấn, tức Trần Hưng Đạo, viết để khích lệ quân sĩ trước quân Nguyên.'],
    ],
    EXPERT: [
      ['Vua Quang Trung đại phá quân Thanh vào năm nào?', ['1789', '1771', '1802', '1786'], 'Trận Ngọc Hồi – Đống Đa diễn ra đầu xuân Kỷ Dậu 1789.'],
      ['Hằng số nào trong vật lý được ký hiệu là h và xấp xỉ 6,626 × 10⁻³⁴ J·s?', ['Hằng số Planck', 'Hằng số Boltzmann', 'Hằng số hấp dẫn', 'Hằng số Avogadro'], 'Hằng số Planck liên hệ năng lượng của photon với tần số: E = hf.'],
      ['Điểm sâu nhất đại dương nằm ở rãnh nào?', ['Rãnh Mariana', 'Rãnh Tonga', 'Rãnh Puerto Rico', 'Rãnh Java'], 'Vực Challenger ở rãnh Mariana sâu gần 11 km.'],
      ['Ai chứng minh Định lý lớn Fermat vào thập niên 1990?', ['Andrew Wiles', 'Grigori Perelman', 'Terence Tao', 'John Nash'], 'Andrew Wiles công bố chứng minh hoàn chỉnh năm 1995. Perelman chứng minh giả thuyết Poincaré.'],
      ['Bộ luật thành văn đầu tiên của nước ta, ban hành thời Lý, tên là gì?', ['Hình thư', 'Quốc triều hình luật', 'Hoàng Việt luật lệ', 'Hình luật Hồng Đức'], 'Bộ Hình thư ban hành năm 1042 dưới thời Lý Thái Tông.'],
      ['Loại hạt nào mang lực điện từ?', ['Photon', 'Gluon', 'Neutrino', 'Boson W'], 'Photon truyền tương tác điện từ, gluon truyền tương tác mạnh.'],
    ],
  },
};
