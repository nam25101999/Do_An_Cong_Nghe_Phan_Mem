import { scopeOf } from '../model/plan';
import { useEditor } from '../model/store';
import type { Point } from '../model/types';

export const CANVAS_ID = 'plan-canvas';

// Nơi thả một món kéo từ danh sách. Bản vẽ 3D thay hàm này bằng cách tính riêng của nó.
export interface DropTarget { roomId: string | null; point: Point }
type Locator = (e: { clientX: number; clientY: number }) => DropTarget | null;
let locator: Locator | null = null;
export const setLocator = (fn: Locator | null) => { locator = fn; };

export function dropTarget(e: { clientX: number; clientY: number }): DropTarget | null {
  if (locator) return locator(e);
  const { plan, roomId } = useEditor.getState();
  if (!plan) return null;
  const point = toPlanPoint(e), scope = scopeOf(plan, roomId);
  return point.x >= 0 && point.y >= 0 && point.x <= scope.w && point.y <= scope.h ? { roomId, point } : null;
}

// Đổi vị trí con trỏ trên màn hình sang cm trên bản vẽ.
export function toPlanPoint(e: { clientX: number; clientY: number }): Point {
  const svg = document.getElementById(CANVAS_ID) as unknown as SVGSVGElement;
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  return { x, y };
}
