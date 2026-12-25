// Suy ra tường, cửa đi, cửa sổ từ các phòng, rồi áp các chỉnh sửa của người dùng. Kích thước bằng cm.
import { clamp, snap } from './geometry';
import type { LeafStyle, Mechanism, OpeningEdit, OpeningKind, Plan, Point, Rect, RoomType } from './types';

export const WALL_HEIGHT = 280, WALL_THICKNESS = 10;

export interface Opening {
  id: string; kind: OpeningKind; from: number; to: number; bottom: number; top: number;
  style: LeafStyle; mech: Mechanism; color: string;
  hinge: 'from' | 'to';       // bản lề ở đầu nào của cửa
  swing: 1 | -1;              // mở về phía sides[1] (1) hay sides[0] (-1)
  outer: boolean; auto: boolean; clash: boolean;
}
// Id phòng, 'void' (trong nhà nhưng chưa chia phòng) hoặc 'out' (ngoài trời).
export type Zone = string;
export interface Wall {
  key: string;
  axis: 'x' | 'y';            // chiều chạy của bức tường
  at: number;                 // tọa độ trên trục còn lại
  from: number; to: number;
  sides: [before: Zone, after: Zone];
  openings: Opening[];
}

export function zoneAt(plan: Plan, p: Point): Zone {
  const room = plan.rooms.find(r => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h);
  if (room) return room.id;
  return p.x > 0 && p.y > 0 && p.x < plan.w && p.y < plan.h ? 'void' : 'out';
}

function splitWalls(plan: Plan): Wall[] {
  const lines = new Map<string, { axis: 'x' | 'y'; at: number; spans: [number, number][] }>();
  const add = (axis: 'x' | 'y', at: number, from: number, to: number) => {
    const key = axis + at, line = lines.get(key) ?? { axis, at, spans: [] };
    line.spans.push([from, to]);
    lines.set(key, line);
  };
  for (const r of [{ x: 0, y: 0, w: plan.w, h: plan.h }, ...plan.rooms]) {
    add('x', r.y, r.x, r.x + r.w); add('x', r.y + r.h, r.x, r.x + r.w);
    add('y', r.x, r.y, r.y + r.h); add('y', r.x + r.w, r.y, r.y + r.h);
  }
  const walls: Wall[] = [];
  for (const { axis, at, spans } of lines.values()) {
    const cuts = [...new Set(spans.flat())].sort((a, b) => a - b);
    let last: Wall | undefined;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const from = cuts[i]!, to = cuts[i + 1]!, mid = (from + to) / 2;
      const side = (d: number) => zoneAt(plan, axis === 'x' ? { x: mid, y: at + d } : { x: at + d, y: mid });
      const sides: [Zone, Zone] = [side(-0.5), side(0.5)];
      if (!spans.some(([a, b]) => a <= from && b >= to) || sides[0] === sides[1]) { last = undefined; continue; }
      if (last && last.sides[0] === sides[0] && last.sides[1] === sides[1]) last.to = to;
      else walls.push(last = { key: '', axis, at, from, to, sides, openings: [] });
    }
  }
  // Khóa dựa trên hai phòng hai bên, nên cửa vẫn theo tường khi phòng bị dời hay co giãn.
  const seen = new Map<string, number>();
  for (const w of walls) {
    const base = `${w.axis}|${w.sides[0]}|${w.sides[1]}`, n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    w.key = n ? `${base}#${n}` : base;
  }
  return walls;
}

// Số càng nhỏ càng nên đi xuyên qua; tránh phải qua nhà vệ sinh để sang phòng khác.
const PASS_COST: Record<RoomType, number> = { khach: 0, khac: 0, bep: 1, tho: 3, lamviec: 3, ngu: 5, wc: 10 };
const OPEN_ROOMS = new Set(['khach', 'bep', 'khac', 'void']);
const MIN_DOOR_WALL = 90;

export function buildWalls(plan: Plan): Wall[] {
  const walls = splitWalls(plan);
  const typeOf = (z: Zone) => plan.rooms.find(r => r.id === z)?.type ?? 'void';
  const cost = (z: Zone) => PASS_COST[typeOf(z) as RoomType] ?? 0;
  const length = (w: Wall) => w.to - w.from;
  const inner = (w: Wall) => (w.sides[0] === 'out' ? w.sides[1] : w.sides[0]);
  const isOuter = (w: Wall) => w.sides.includes('out');
  const put = (w: Wall, kind: OpeningKind, from: number, to: number, bottom: number, top: number, look: Partial<Opening> = {}) => {
    const outer = isOuter(w), privacy = (z: Zone) => (z === 'out' ? -1 : cost(z));
    w.openings.push({
      id: `auto|${w.key}|${kind === 'window' ? 'window' : 'door'}`, kind, from, to, bottom, top, ...DEFAULT_LOOK[kind], outer, auto: true, clash: false,
      hinge: 'from', swing: privacy(w.sides[1]) >= privacy(w.sides[0]) ? 1 : -1, ...look,
    });
  };
  const centre = (w: Wall, width: number): [number, number] => [(w.from + w.to - width) / 2, (w.from + w.to + width) / 2];

  // Cây khung nhỏ nhất: mọi phòng đều tới được với ít cửa nhất.
  const group = new Map<Zone, Zone>();
  const root = (z: Zone): Zone => { const g = group.get(z); return g === undefined ? z : root(g); };
  const inside = walls.filter(w => !isOuter(w) && length(w) >= MIN_DOOR_WALL)
    .sort((a, b) => cost(a.sides[0]) + cost(a.sides[1]) - cost(b.sides[0]) - cost(b.sides[1]) || length(b) - length(a));
  for (const w of inside) {
    const [a, b] = [root(w.sides[0]), root(w.sides[1])];
    if (a === b) continue;
    group.set(a, b);
    const open = w.sides.every(z => OPEN_ROOMS.has(typeOf(z))) && length(w) >= 200;
    if (open) put(w, 'arch', ...centre(w, Math.min(220, length(w) - 80)), 0, 245);
    else put(w, 'door', ...centre(w, Math.min(81, length(w) - 20)), 0, 212);
  }

  // Cửa chính ưu tiên phòng khách, rồi mặt trước nhà (cạnh trên bản vẽ).
  const outer = walls.filter(isOuter);
  const front = (w: Wall) => (w.axis === 'x' && w.at === 0 ? 0 : 1);
  const entry = outer.filter(w => length(w) >= MIN_DOOR_WALL)
    .sort((a, b) => cost(inner(a)) - cost(inner(b)) || front(a) - front(b) || length(b) - length(a))[0];
  if (entry) {
    const width = Math.min(126, length(entry) - 20);
    const [from, to] = length(entry) >= 350 ? [entry.from + 30, entry.from + 30 + width] as const : centre(entry, width);
    put(entry, 'door', from, to, 0, 212, { style: 'panel', color: '#5b3a26' });
  }

  // Nhà ống thường có nhà hàng xóm sát hai bên nên chỉ mở cửa sổ ở mặt ngắn.
  const onlyAxis = plan.h >= 2 * plan.w ? 'x' : plan.w >= 2 * plan.h ? 'y' : null;
  for (const w of outer) {
    if (inner(w) === 'void' || (onlyAxis && w.axis !== onlyAxis)) continue;
    const from = (w.openings[0]?.to ?? w.from) + 30, free = w.to - 30 - from, small = typeOf(inner(w)) === 'wc';
    const width = small ? 50 : Math.min(200, free * 0.7);
    if (width < 50 || free < width) continue;
    const start = from + (free - width) / 2;
    put(w, 'window', start, start + width, small ? 170 : 85, 220);
  }
  return applyEdits(walls, plan.openings ?? []);
}

const DEFAULT_LOOK: Record<OpeningKind, { style: LeafStyle; mech: Mechanism; color: string }> = {
  door: { style: 'flat', mech: 'swing', color: '#c9a77f' }, arch: { style: 'flat', mech: 'swing', color: '#f7f5f0' }, window: { style: 'glass', mech: 'slide', color: '#f7f5f0' },
};
export const DEFAULT_SIZE: Record<OpeningKind, { w: number; h: number; sill: number }> = {
  door: { w: 81, h: 212, sill: 0 }, arch: { w: 160, h: 240, sill: 0 }, window: { w: 140, h: 135, sill: 85 },
};
export const MAX_TOP = WALL_HEIGHT - 5;
const EDGE = 5; // chừa tường tối thiểu hai đầu

function applyEdits(walls: Wall[], edits: OpeningEdit[]): Wall[] {
  for (const e of edits) {
    const host = walls.find(w => w.openings.some(o => o.id === e.id)), base = host?.openings.find(o => o.id === e.id);
    if (host) host.openings = host.openings.filter(o => o.id !== e.id);
    const wall = walls.find(w => w.key === e.wall) ?? host;
    if (e.removed || !wall || (!base && !e.wall)) continue; // tường không còn thì tạm ẩn cửa
    const kind = e.kind ?? base?.kind ?? 'door', size = DEFAULT_SIZE[kind], len = wall.to - wall.from;
    const look = base && kind === base.kind ? base : { ...DEFAULT_LOOK[kind], hinge: 'from' as const, swing: base?.swing ?? 1 };
    const w = Math.min(e.w ?? (base ? base.to - base.from : size.w), len - EDGE * 2);
    if (w < 20) continue;
    const mid = e.pos !== undefined ? wall.from + e.pos * len : base && wall === host ? (base.from + base.to) / 2 : (wall.from + wall.to) / 2;
    const from = clamp(mid - w / 2, wall.from + EDGE, wall.to - EDGE - w);
    const bottom = kind === 'window' ? clamp(e.sill ?? (base?.kind === kind ? base.bottom : size.sill), 0, MAX_TOP - 30) : 0;
    const h = e.h ?? (base?.kind === kind ? base.top - base.bottom : size.h);
    wall.openings.push({
      id: e.id, kind, from, to: from + w, bottom, top: Math.min(bottom + h, MAX_TOP), outer: wall.sides.includes('out'), auto: !!base, clash: false,
      style: e.style ?? look.style, mech: e.mech ?? look.mech, color: e.color ?? look.color,
      hinge: e.flip ? (look.hinge === 'from' ? 'to' : 'from') : look.hinge, swing: e.reverse ? (look.swing === 1 ? -1 : 1) : look.swing,
    });
  }
  const edited = new Set(edits.map(e => e.id));
  for (const w of walls) {
    // Cửa sổ tự đặt mà chưa ai sửa thì nhường chỗ cho cửa người dùng vừa đổi.
    for (const o of w.openings.filter(x => x.kind === 'window' && !edited.has(x.id))) {
      const others = w.openings.filter(x => x !== o).sort((a, b) => a.from - b.from);
      if (!others.some(x => x.from < o.to + EDGE && x.to > o.from - EDGE)) continue;
      const gaps = [w.from, ...others.map(x => x.to)].map((start, i) => [start + 20, (others[i]?.from ?? w.to) - 20] as const);
      const [a, b] = gaps.reduce((best, g) => (g[1] - g[0] > best[1] - best[0] ? g : best)), width = Math.min(o.to - o.from, b - a);
      if (width < 50) w.openings = others;
      else { o.from = (a + b - width) / 2; o.to = o.from + width; }
    }
    w.openings.sort((a, b) => a.from - b.from);
    w.openings.forEach((o, i) => { const next = w.openings[i + 1]; if (next && next.from < o.to) o.clash = next.clash = true; });
  }
  return walls;
}

export const findOpening = (walls: Wall[], id: string | null) => {
  for (const wall of walls) { const opening = wall.openings.find(o => o.id === id); if (opening) return { wall, opening }; }
  return null;
};
export function withOpening(plan: Plan, id: string, patch: Partial<OpeningEdit>): Plan {
  const list = plan.openings ?? [];
  return { ...plan, openings: list.some(e => e.id === id) ? list.map(e => (e.id === id ? { ...e, ...patch } : e)) : [...list, { id, ...patch }] };
}

// Bức tường gần điểm p nhất mà đặt vừa cửa. Cửa sổ chỉ đặt được ở tường ngoài.
export function snapToWall(walls: Wall[], o: Opening, p: Point): { wall: string; pos: number } | null {
  let best: { wall: Wall; along: number; far: number } | null = null;
  const half = (o.to - o.from) / 2;
  for (const wall of walls) {
    const len = wall.to - wall.from;
    if (len < half * 2 + EDGE * 2 || (o.kind === 'window' && !wall.sides.includes('out'))) continue;
    const [t, across] = wall.axis === 'x' ? [p.x, p.y] : [p.y, p.x];
    const far = Math.hypot(t - clamp(t, wall.from, wall.to), across - wall.at);
    if (!best || far < best.far) best = { wall, far, along: clamp(snap(t, 5), wall.from + half + EDGE, wall.to - half - EDGE) };
  }
  return best && { wall: best.wall.key, pos: (best.along - best.wall.from) / (best.wall.to - best.wall.from) };
}

// Chỗ trống trên một bức tường của phòng để thêm cửa mới.
export function roomForOpening(walls: Wall[], roomId: string, kind: OpeningKind): { wall: string; pos: number } | null {
  const { w } = DEFAULT_SIZE[kind];
  for (const wall of walls.filter(x => x.sides.includes(roomId) && (kind !== 'window' || x.sides.includes('out'))).sort((a, b) => b.to - b.from - a.to + a.from)) {
    const stops = [{ from: wall.from, to: wall.from }, ...wall.openings, { from: wall.to, to: wall.to }];
    for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i]!.to, b = stops[i + 1]!.from;
      if (b - a >= w + EDGE * 2) return { wall: wall.key, pos: ((a + b) / 2 - wall.from) / (wall.to - wall.from) };
    }
  }
  return null;
}

export const leafCount = (o: { from: number; to: number; mech: Mechanism }) => { const w = o.to - o.from; return w > 230 ? 4 : w > 108 ? 2 : 1; };
// Khoảng trống đi qua được khi mở hết cửa. Cửa lùa luôn còn phần cánh che lại.
export function passage(o: Opening): [number, number] {
  const n = leafCount(o), w = o.to - o.from, mid = o.from + w / 2;
  if (o.kind !== 'door' || o.mech === 'swing' || n === 1) return [o.from, o.to];
  if (n === 4) return [o.from + w / 4, o.to - w / 4];
  return o.hinge === 'from' ? [mid, o.to] : [o.from, mid];
}

export const wallRect = (w: Wall, from: number, to: number, thickness = WALL_THICKNESS): Rect =>
  w.axis === 'x' ? { x: from, y: w.at - thickness / 2, w: to - from, h: thickness } : { x: w.at - thickness / 2, y: from, w: thickness, h: to - from };

// Phần tường không đi xuyên qua được. Cửa đang đóng cũng tính là tường.
export function solidParts(walls: Wall[], isOpen: (id: string) => boolean): Rect[] {
  return walls.flatMap(w => {
    const parts: Rect[] = [];
    let start = w.from;
    for (const o of w.openings) {
      if (o.kind === 'window' || (o.kind === 'door' && !isOpen(o.id))) continue;
      const [a, b] = passage(o);
      if (a > start) parts.push(wallRect(w, start, a));
      start = Math.max(start, b);
    }
    parts.push(wallRect(w, start, w.to));
    return parts;
  });
}

// Bước đi từng trục một, nên khi chạm vật cản thì trượt dọc theo nó thay vì đứng khựng.
// Nếu đang kẹt (đồ bị kéo tới, cửa đóng lại) thì chỉ được đi theo hướng thoát ra, không lún sâu thêm.
export function walkStep(from: Point, dx: number, dy: number, obstacles: Rect[], radius: number): Point {
  const depth = (r: Rect, p: Point) => Math.max(0, Math.min(p.x - r.x + radius, r.x + r.w + radius - p.x, p.y - r.y + radius, r.y + r.h + radius - p.y));
  const free = (a: Point, b: Point) => obstacles.every(r => depth(r, b) <= depth(r, a));
  const x = free(from, { x: from.x + dx, y: from.y }) ? from.x + dx : from.x;
  const y = free({ x, y: from.y }, { x, y: from.y + dy }) ? from.y + dy : from.y;
  return { x, y };
}
