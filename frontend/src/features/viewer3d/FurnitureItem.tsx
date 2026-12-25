import type { ThreeEvent } from '@react-three/fiber';
import { memo } from 'react';
import { footprint } from '../editor/model/geometry';
import { ITEM_STEP, patchEntity, place } from '../editor/model/plan';
import { kindOf, lookOf } from '../editor/model/products';
import { useEditor } from '../editor/model/store';
import type { Item, Room } from '../editor/model/types';
import { DetailedModel } from './DetailedModel';
import { modelOf, type ModelProps } from './furniture/models';
import { material as mat } from './materials';
import { grab, pointOnPlane } from './pointer';
import { Box } from './primitives';

// Kéo đồ chỉ đổi vị trí của nhóm bên ngoài, nên phần mô hình không phải dựng lại.
const Model = memo(function Model({ kind, ...props }: ModelProps & { kind: string | undefined }) { return modelOf(kind)(props); });

function startDrag(e: ThreeEvent<PointerEvent>, room: Room, item: Item) {
  e.stopPropagation();
  const editor = useEditor.getState(), before = editor.plan, { pointerId } = e, start = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
  if (e.nativeEvent.button || grab.active || !before) return;
  grab.active = true;
  editor.pick(room.id, item.id);
  const height = Math.min(e.point.y, 1.1), from = pointOnPlane(start.x, start.y, height);
  let moved = false;
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId || !from) return;
    if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return;
    const p = pointOnPlane(ev.clientX, ev.clientY, height);
    if (!p) return;
    moved = true;
    editor.previewDrag(patchEntity(before, room.id, item.id, place(item, { x: item.x + p.x - from.x, y: item.y + p.y - from.y }, room, ITEM_STEP)));
  };
  const onEnd = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    grab.active = false;
    if (moved) editor.endDrag(before, ev.type === 'pointercancel');
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
}

export function FurnitureItem({ room, item, selected, bad }: { room: Room; item: Item; selected: boolean; bad: boolean }) {
  const f = footprint(item), look = lookOf(item), size = { w: item.w / 100, d: item.h / 100, h: look.tall / 100 };
  const simple = <Model kind={kindOf(item)} {...size} color={look.color} />;
  return (
    <group position={[(room.x + f.x + f.w / 2) / 100, 0, (room.y + f.y + f.h / 2) / 100]} rotation={[0, -item.rot * Math.PI / 180, 0]}
      onPointerDown={e => startDrag(e, room, item)} onClick={e => e.stopPropagation()}>
      {look.detailed ? <DetailedModel look={look.detailed} {...size} color={item.color} simple={simple} /> : simple}
      {(selected || bad) && <SelectionFrame w={item.w / 100 + 0.08} d={item.h / 100 + 0.08} color={bad ? '#e0453b' : '#19a497'} />}
    </group>
  );
}

function SelectionFrame({ w, d, color }: { w: number; d: number; color: string }) {
  const m = mat('glow', color);
  return [-1, 1].map(s => (
    <group key={s}>
      <Box at={[0, 0.02, s * d / 2]} size={[w, 0.012, 0.018]} mat={m} r={0} cast={false} />
      <Box at={[s * w / 2, 0.02, 0]} size={[0.018, 0.012, d]} mat={m} r={0} cast={false} />
    </group>
  ));
}
