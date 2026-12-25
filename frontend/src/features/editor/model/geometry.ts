// Các hàm hình học thuần túy. Mọi kích thước tính bằng cm.
import type { Point, Rect, Size } from './types';

export type Placed = Rect & { id: string; rot?: number; flat?: boolean };

export const snap = (v: number, step: number) => Math.round(v / step) * step;
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(Math.max(min, max), v));

// Vùng món đồ chiếm trên sàn: xoay 90/270 độ thì đổi chỗ rộng và sâu.
export function footprint(item: Rect & { rot?: number }): Rect {
  const turned = (item.rot || 0) % 180 !== 0;
  return { x: item.x, y: item.y, w: turned ? item.h : item.w, h: turned ? item.w : item.h };
}

// Chỉ chạm cạnh thì không tính là chồng nhau.
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function isOutside(r: Rect, W: number, H: number): boolean {
  return r.x < 0 || r.y < 0 || r.x + r.w > W || r.y + r.h > H;
}

// Trả về { overlap, outside }: tập id bị chồng và tập id lọt ra ngoài.
export function findConflicts(list: readonly Placed[], W: number, H: number) {
  const overlap = new Set<string>(), outside = new Set<string>();
  list.forEach((a, i) => {
    const ra = footprint(a);
    if (isOutside(ra, W, H)) outside.add(a.id);
    for (const b of list.slice(i + 1)) {
      if (a.flat || b.flat) continue; // thảm được phép nằm dưới đồ khác
      if (overlaps(ra, footprint(b))) { overlap.add(a.id); overlap.add(b.id); }
    }
  });
  return { overlap, outside };
}

// Tìm chỗ trống đầu tiên cho hình w x h, không có thì trả về null.
export function findFreeSpot(W: number, H: number, list: readonly Omit<Placed, 'id'>[], w: number, h: number, step: number): Point | null {
  const rects = list.filter(i => !i.flat).map(footprint);
  for (let y = 0; y + h <= H; y += step)
    for (let x = 0; x + w <= W; x += step)
      if (!rects.some(r => overlaps(r, { x, y, w, h }))) return { x, y };
  return null;
}

export const areaM2 = (r: Size) => (r.w * r.h) / 10000;
