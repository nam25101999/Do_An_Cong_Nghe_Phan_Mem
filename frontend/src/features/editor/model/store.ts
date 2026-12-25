import { create } from 'zustand';
import { toast } from '../../../shared/toast';
import { FURNITURE, ROOM_TYPES } from './catalog';
import { productsOf, type Product } from './products';
import { findFreeSpot, footprint } from './geometry';
import { entitiesOf, findRoom, patchEntity, place, rotated, scopeOf, stepOf, uid, withEntities } from './plan';
import type { Entity, Item, OpeningEdit, OpeningKind, Plan, Point, Room, RoomType } from './types';
import { buildWalls, findOpening, roomForOpening, withOpening } from './walls';

const KEY = 'thiet-ke-noi-that-v2';
const HISTORY_LIMIT = 100;

// Bản trên tài khoản ứng với bản đang vẽ. dirty: có thay đổi chưa lưu lên.
interface Remote { id: string | null; name: string; dirty: boolean }
const NO_REMOTE: Remote = { id: null, name: '', dirty: true };

export type ViewMode = '2d' | 'orbit' | 'walk';

interface EditorState {
  plan: Plan | null;
  roomId: string | null;      // null: đang xem cả nhà
  selectedId: string | null;
  openingId: string | null;   // cửa đang chọn
  history: Plan[];
  dragging: boolean;
  view: ViewMode;
  remote: Remote;

  startPlan(plan: Plan): void;
  openRemote(id: string, name: string, plan: Plan): void;
  markSaved(id: string, name: string, saved: Plan): void;
  detachRemote(): void;
  commit(plan: Plan, selectedId?: string | null): void;
  previewDrag(plan: Plan): void;
  endDrag(before: Plan, cancelled?: boolean): void;
  undo(): void;
  select(id: string | null): void;
  setView(view: ViewMode): void;
  pick(roomId: string, itemId: string): void;
  enterRoom(id: string): void;
  leaveRoom(): void;
  add(kind: string, center?: Point, product?: Product): void;
  selectOpening(id: string | null): void;
  editOpening(patch: Partial<OpeningEdit>): void;
  addOpening(roomId: string, kind: OpeningKind): void;
  resetOpenings(): void;
  move(dx: number, dy: number): void;
  rotate(): void;
  duplicate(): void;
  remove(): void;
}

function loadDraft(): Partial<EditorState> {
  try {
    const { plan, remote } = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return plan.w > 0 && plan.h > 0 && Array.isArray(plan.rooms) ? { plan, remote: { ...NO_REMOTE, ...remote } } : {};
  } catch { return {}; } // chưa có bản nháp
}

export const useEditor = create<EditorState>()((set, get) => {
  // Lấy những gì các thao tác bên dưới cùng cần; null khi chưa có bản vẽ.
  const context = () => {
    const { plan, roomId, selectedId } = get();
    if (!plan) return null;
    const list = entitiesOf(plan, roomId);
    return { plan, roomId, list, scope: scopeOf(plan, roomId), step: stepOf(roomId), selected: list.find(e => e.id === selectedId) };
  };
  const pushed = (before: Plan) => [...get().history, before].slice(-HISTORY_LIMIT);
  const changed = () => ({ ...get().remote, dirty: true });

  return {
    plan: null, roomId: null, selectedId: null, openingId: null, history: [], dragging: false, view: '2d', remote: NO_REMOTE,
    ...loadDraft(),

    startPlan: plan => {
      const before = get().plan;
      set({ plan, roomId: null, selectedId: null, openingId: null, remote: NO_REMOTE, history: before ? pushed(before) : [] });
    },
    // Xóa lịch sử để hoàn tác không kéo bản vẽ khác đè lên bản này.
    openRemote: (id, name, plan) => set({ plan, roomId: null, selectedId: null, openingId: null, history: [], remote: { id, name, dirty: false } }),
    // Người dùng có thể đã sửa tiếp trong lúc chờ máy chủ.
    markSaved: (id, name, saved) => set({ remote: { id, name, dirty: get().plan !== saved } }),
    detachRemote: () => set({ remote: NO_REMOTE }),

    commit: (plan, selectedId = get().selectedId) => {
      const before = get().plan;
      if (before && plan !== before) set({ plan, selectedId, history: pushed(before), remote: changed() });
    },
    previewDrag: plan => set({ plan, dragging: true }),
    endDrag: (before, cancelled) => {
      const plan = get().plan;
      if (cancelled || JSON.stringify(plan) === JSON.stringify(before)) set({ plan: before, dragging: false });
      else set({ dragging: false, history: pushed(before), remote: changed() });
    },
    undo: () => {
      const { history, roomId, selectedId } = get(), plan = history.at(-1);
      if (!plan) return;
      const nextRoom = findRoom(plan, roomId) ? roomId : null;
      set({
        plan, history: history.slice(0, -1), roomId: nextRoom, remote: changed(),
        selectedId: entitiesOf(plan, nextRoom).some(e => e.id === selectedId) ? selectedId : null,
      });
    },
    select: selectedId => set({ selectedId, openingId: null }),
    setView: view => set({ view }),
    pick: (roomId, selectedId) => set({ roomId, selectedId, openingId: null }),
    enterRoom: roomId => set({ roomId, selectedId: null, openingId: null }),
    leaveRoom: () => set({ roomId: null, selectedId: get().roomId, openingId: null }),

    selectOpening: openingId => set({ openingId, selectedId: null }),
    editOpening: patch => {
      const { plan, openingId } = get();
      if (plan && openingId) get().commit(withOpening(plan, openingId, patch));
    },
    addOpening: (roomId, kind) => {
      const { plan } = get(), spot = plan && roomForOpening(buildWalls(plan), roomId, kind);
      if (!plan) return;
      if (!spot) return toast(kind === 'window' ? 'Phòng này không còn tường ngoài đủ chỗ cho cửa sổ' : 'Phòng này không còn tường đủ chỗ cho cửa');
      const id = uid();
      get().commit(withOpening(plan, id, { kind, ...spot }), null);
      set({ openingId: id });
    },
    resetOpenings: () => {
      const { plan } = get();
      if (plan?.openings) { get().commit({ ...plan, openings: undefined }); set({ openingId: null }); }
    },

    // center: nơi thả chuột; bỏ trống thì tự tìm chỗ trống.
    add: (kind, center, product = productsOf(kind)[0]) => {
      const c = context();
      if (!c) return;
      let entity: Entity;
      if (c.roomId) {
        const f = FURNITURE[kind]!;
        entity = { id: uid(), name: f.name, x: 0, y: 0, w: product?.w ?? f.w, h: product?.h ?? f.h, rot: 0, shape: f.shape, kind,
          ...(product && { product: product.id }), ...(f.flat && { flat: true }) } satisfies Item;
      } else {
        const r = ROOM_TYPES[kind as RoomType];
        entity = { id: uid(), name: r.name, type: kind as RoomType, x: 0, y: 0, w: r.w, h: r.h, items: [] } satisfies Room;
      }
      if (center) {
        Object.assign(entity, place(entity, { x: center.x - entity.w / 2, y: center.y - entity.h / 2 }, c.scope, c.step));
      } else {
        const others = 'flat' in entity ? [] : c.list, { w, h } = entity;
        let spot = findFreeSpot(c.scope.w, c.scope.h, others, w, h, c.step);
        if (!spot && 'rot' in entity) {
          spot = findFreeSpot(c.scope.w, c.scope.h, others, h, w, c.step);
          if (spot) entity.rot = 90;
        }
        if (spot) Object.assign(entity, spot);
        else toast('Không còn chỗ trống vừa kích thước này, bạn cần sắp xếp lại');
      }
      get().commit(withEntities(c.plan, c.roomId, list => [...list, entity]), entity.id);
    },
    move: (dx, dy) => {
      const c = context();
      if (!c?.selected) return;
      const { x, y, id } = c.selected;
      const to = place(c.selected, { x: x + dx * c.step, y: y + dy * c.step }, c.scope, 1);
      if (to.x !== x || to.y !== y) get().commit(patchEntity(c.plan, c.roomId, id, to));
    },
    rotate: () => {
      const c = context();
      if (c?.selected && 'rot' in c.selected) get().commit(patchEntity(c.plan, c.roomId, c.selected.id, rotated(c.selected, c.scope)));
    },
    duplicate: () => {
      const c = context();
      if (!c?.selected) return;
      const f = footprint(c.selected);
      const spot = findFreeSpot(c.scope.w, c.scope.h, 'flat' in c.selected ? [] : c.list, f.w, f.h, c.step);
      const copy = { ...c.selected, id: uid(), ...spot };
      get().commit(withEntities(c.plan, c.roomId, list => [...list, copy]), copy.id);
    },
    remove: () => {
      const { plan, openingId } = get(), door = plan && findOpening(buildWalls(plan), openingId);
      if (plan && openingId && door) {
        // Cửa tự đặt phải ghi lại là đã bỏ, nếu không nó sẽ hiện lại.
        get().commit(door.opening.auto ? withOpening(plan, openingId, { removed: true }) : { ...plan, openings: plan.openings?.filter(e => e.id !== openingId) });
        set({ openingId: null });
        return toast('Đã xóa cửa. Bấm Hoàn tác để lấy lại');
      }
      const c = context();
      if (!c?.selected) return;
      const { id, name } = c.selected;
      get().commit(withEntities(c.plan, c.roomId, list => list.filter(e => e.id !== id)), null);
      toast(`Đã xóa ${name}. Bấm Hoàn tác để lấy lại`);
    },
  };
});

// Giữ bản nháp trong trình duyệt, kể cả khi chưa đăng nhập.
useEditor.subscribe((s, prev) => {
  if (s.dragging || (s.plan === prev.plan && s.remote === prev.remote && !prev.dragging)) return;
  try { localStorage.setItem(KEY, JSON.stringify({ plan: s.plan, remote: s.remote })); }
  catch { toast('Trình duyệt không cho lưu nháp, thiết kế sẽ mất khi đóng trang'); }
});
