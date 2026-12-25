import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { findFreeSpot, footprint } from '../editor/model/geometry';
import { useEditor } from '../editor/model/store';
import type { Plan, Point, Rect, Room } from '../editor/model/types';
import { solidParts, walkStep, wallRect, zoneAt, type Wall } from '../editor/model/walls';
import { isOpen, setNear, toggleDoor, useDoors } from './doors';
import { grab } from './pointer';

const EYE = 1.6, SPEED = 220, RADIUS = 18; // mét, cm/giây, cm
export type Direction = 'forward' | 'back' | 'left' | 'right';
const KEYS: Record<string, Direction> = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};

const furnitureRects = (plan: Plan): Rect[] => plan.rooms.flatMap(r => r.items.filter(i => !i.flat).map(i => { const f = footprint(i); return { ...f, x: f.x + r.x, y: f.y + r.y }; }));

// Đang mở phòng nào thì vào phòng đó, không thì đứng ngay sau cửa chính.
function startPose(plan: Plan, walls: Wall[], roomId: string | null): { at: Point; yaw: number } {
  const lookAt = (from: Point, to: Point) => Math.atan2(from.x - to.x, from.y - to.y);
  const inRoom = (room: Room) => {
    const spot = findFreeSpot(room.w - 30, room.h - 30, [{ x: 0, y: 0, w: room.w, h: 25 }, { x: 0, y: 0, w: 25, h: room.h }, ...room.items], 50, 50, 10);
    const at = spot ? { x: room.x + spot.x + 25, y: room.y + spot.y + 25 } : { x: room.x + room.w / 2, y: room.y + room.h / 2 };
    return { at, yaw: lookAt(at, { x: room.x + room.w * 0.55, y: room.y + room.h * 0.55 }) };
  };
  const room = plan.rooms.find(r => r.id === roomId);
  if (room) return inRoom(room);
  const wall = walls.find(w => w.openings.some(o => o.outer && o.kind === 'door')), door = wall?.openings.find(o => o.outer && o.kind === 'door');
  if (!wall || !door) return { at: { x: plan.w / 2, y: plan.h / 2 }, yaw: 0 };
  const mid = (door.from + door.to) / 2, side = wall.sides[0] === 'out' ? 1 : -1;
  const at = wall.axis === 'x' ? { x: mid, y: wall.at + side * 60 } : { x: wall.at + side * 60, y: mid };
  const blocked = furnitureRects(plan).some(r => at.x > r.x - RADIUS && at.x < r.x + r.w + RADIUS && at.y > r.y - RADIUS && at.y < r.y + r.h + RADIUS);
  const entry = plan.rooms.find(r => r.id === zoneAt(plan, at));
  if (blocked && entry) return inRoom(entry); // có đồ chắn ngay sau cửa
  return { at, yaw: lookAt(at, { x: plan.w / 2, y: plan.h / 2 }) };
}

// Danh sách đồ và bảng thông tin đi theo phòng đang đứng.
function followRoom(plan: Plan, at: Point) {
  const zone = zoneAt(plan, at), editor = useEditor.getState();
  if (zone !== editor.roomId && !editor.dragging && plan.rooms.some(r => r.id === zone)) editor.enterRoom(zone);
}

// Cửa gần nhất trong tầm với, để mở bằng phím E.
function reachableDoor(walls: Wall[], at: Point): string | null {
  let best: string | null = null, nearest = 150;
  for (const w of walls) for (const o of w.openings) {
    if (o.kind !== 'door') continue;
    const r = wallRect(w, o.from, o.to), far = Math.hypot(at.x - r.x - r.w / 2, at.y - r.y - r.h / 2);
    if (far < nearest) { nearest = far; best = o.id; }
  }
  return best;
}

export function WalkControls({ plan, walls, held }: { plan: Plan; walls: Wall[]; held: RefObject<Set<Direction>> }) {
  const { camera, gl } = useThree();
  const pose = useRef({ at: { x: 0, y: 0 } as Point, yaw: 0, pitch: -0.06 });

  // Chỉ đặt vị trí khi bắt đầu đi, không giật lại mỗi khi bản vẽ thay đổi.
  useEffect(() => {
    Object.assign(pose.current, startPose(plan, walls, useEditor.getState().roomId));
    followRoom(plan, pose.current.at);
    return () => setNear(null);
  }, []); // eslint-disable-line

  useEffect(() => {
    const element = gl.domElement, keys = held.current;
    let look: number | null = null;
    const down = (e: PointerEvent) => { if (!grab.active && look === null) look = e.pointerId; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== look || grab.active) return;
      const speed = 0.0042, p = pose.current;
      p.yaw += e.movementX * speed;
      p.pitch = THREE.MathUtils.clamp(p.pitch + e.movementY * speed, -1.3, 1.3);
    };
    const up = (e: PointerEvent) => { if (e.pointerId === look) look = null; };
    const keyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || (e.target as Element).matches('input, select')) return;
      const { near } = useDoors.getState();
      if (e.code === 'KeyE' && near && !e.repeat) return toggleDoor(near);
      const dir = KEYS[e.code];
      if (!dir) return;
      e.preventDefault(); keys.add(dir);
    };
    const keyUp = (e: KeyboardEvent) => { const dir = KEYS[e.code]; if (dir) keys.delete(dir); };
    const clear = () => keys.clear();
    // Lắng nghe ở cửa sổ để sự kiện kéo đồ của React Three Fiber chạy trước.
    const downOnCanvas = (e: PointerEvent) => { if (e.target === element) down(e); };
    window.addEventListener('pointerdown', downOnCanvas); window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('pointerdown', downOnCanvas); window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', clear);
      clear();
    };
  }, [gl, held]);

  useFrame((_, delta) => {
    const p = pose.current, keys = held.current;
    const ahead = Number(keys.has('forward')) - Number(keys.has('back')), aside = Number(keys.has('right')) - Number(keys.has('left'));
    if (ahead || aside) {
      const step = SPEED * Math.min(delta, 0.05) / Math.hypot(ahead, aside), sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
      p.at = walkStep(p.at, (-sin * ahead + cos * aside) * step, (-cos * ahead - sin * aside) * step, [...solidParts(walls, isOpen), ...furnitureRects(plan)], RADIUS);
      followRoom(plan, p.at);
    }
    setNear(reachableDoor(walls, p.at));
    camera.position.set(p.at.x / 100, EYE, p.at.y / 100);
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  });
  return null;
}
