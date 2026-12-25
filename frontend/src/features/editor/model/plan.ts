// Các phép biến đổi bản vẽ. Không sửa trực tiếp dữ liệu cũ, luôn trả về bản mới.
import { ROOM_TYPES, type Template } from './catalog';
import { clamp, footprint, snap } from './geometry';
import type { Entity, Item, Plan, Point, Room, Rotation, Size } from './types';

export const ROOM_STEP = 10, ITEM_STEP = 5;
export const MIN_ROOM = 50, MAX_ROOM = 5000, MIN_ITEM = 10, MAX_ITEM = 1000;

export const uid = () => Math.random().toString(36).slice(2, 10);
export const stepOf = (roomId: string | null) => (roomId ? ITEM_STEP : ROOM_STEP);
export const findRoom = (plan: Plan, roomId: string | null) => plan.rooms.find(r => r.id === roomId);

// Khung đang vẽ: phòng đang mở, hoặc cả nhà.
export const scopeOf = (plan: Plan, roomId: string | null): Plan | Room => findRoom(plan, roomId) ?? plan;
export const entitiesOf = (plan: Plan, roomId: string | null): Entity[] => {
  const scope = scopeOf(plan, roomId);
  return 'items' in scope ? scope.items : scope.rooms;
};

export function withEntities(plan: Plan, roomId: string | null, update: (list: Entity[]) => Entity[]): Plan {
  if (!roomId) return { ...plan, rooms: update(plan.rooms) as Room[] };
  return { ...plan, rooms: plan.rooms.map(r => (r.id === roomId ? { ...r, items: update(r.items) as Item[] } : r)) };
}
export const patchEntity = (plan: Plan, roomId: string | null, id: string, patch: Partial<Item & Room>): Plan =>
  withEntities(plan, roomId, list => list.map(e => (e.id === id ? { ...e, ...patch } as Entity : e)));
export function resizeScope(plan: Plan, roomId: string | null, size: Partial<Size>): Plan {
  return roomId ? patchEntity(plan, null, roomId, size) : { ...plan, ...size };
}

// Vị trí gần nhất theo lưới mà vẫn nằm trong khung.
export function place(entity: Entity, to: Point, scope: Size, step: number): Point {
  const f = footprint(entity);
  return { x: clamp(snap(to.x, step), 0, scope.w - f.w), y: clamp(snap(to.y, step), 0, scope.h - f.h) };
}
// Xoay 90 độ quanh tâm, đẩy vào trong phòng nếu chạm tường.
export function rotated(item: Item, scope: Size): Item {
  const f = footprint(item);
  const next: Item = { ...item, rot: (item.rot + 90) % 360 as Rotation };
  return { ...next, ...place(next, { x: f.x + (f.w - f.h) / 2, y: f.y + (f.h - f.w) / 2 }, scope, ITEM_STEP) };
}

export function createPlan(t: Template, w: number, h: number): Plan {
  // Co giãn từng mép tường (không phải từng phòng) để các phòng luôn khít nhau.
  const X = (v: number) => (v === t.w ? w : snap(v * w / t.w, ROOM_STEP));
  const Y = (v: number) => (v === t.h ? h : snap(v * h / t.h, ROOM_STEP));
  const total: Record<string, number> = {}, seen: Record<string, number> = {};
  for (const [type] of t.rooms) total[type] = (total[type] ?? 0) + 1;
  return { w, h, rooms: t.rooms.map(([type, x, y, rw, rh]) => {
    const n = seen[type] = (seen[type] ?? 0) + 1;
    return { id: uid(), type, name: ROOM_TYPES[type].name + (total[type]! > 1 ? ` ${n}` : ''),
      x: X(x), y: Y(y), w: X(x + rw) - X(x), h: Y(y + rh) - Y(y), items: [] };
  }) };
}
