import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { area, metres } from '../../../shared/format';
import { ROOM_TYPES } from '../model/catalog';
import { clamp, findConflicts, footprint, snap } from '../model/geometry';
import { MIN_ROOM, entitiesOf, patchEntity, place, scopeOf, stepOf } from '../model/plan';
import { useEditor } from '../model/store';
import type { Entity, Plan, Rect } from '../model/types';
import { CANVAS_ID, toPlanPoint } from './canvas-point';
import { buildWalls } from '../model/walls';
import { Openings2D } from './Openings2D';
import { PlacedFurniture } from './FurnitureShape';

const MARGIN = 44; // px, chỗ cho số đo quanh bản vẽ
const DRAG_THRESHOLD = 4;

function startDrag(e: ReactPointerEvent, id: string, mode: 'move' | 'resize') {
  if (e.button || useEditor.getState().dragging) return;
  e.stopPropagation();
  (document.activeElement as HTMLElement | null)?.blur(); // chốt ô đang nhập trước khi đổi lựa chọn
  const editor = useEditor.getState(), { plan: before, roomId } = editor;
  const original = before && entitiesOf(before, roomId).find(x => x.id === id);
  if (!before || !original) return;
  editor.select(id);

  const from = toPlanPoint(e), start = { x: e.clientX, y: e.clientY }, pointer = e.pointerId;
  const scope = scopeOf(before, roomId), step = stepOf(roomId);
  let moved = false;
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointer) return;
    if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_THRESHOLD) return;
    moved = true;
    const p = toPlanPoint(ev), dx = p.x - from.x, dy = p.y - from.y;
    const patch = mode === 'move'
      ? place(original, { x: original.x + dx, y: original.y + dy }, scope, step)
      : { w: clamp(snap(original.w + dx, step), MIN_ROOM, scope.w - original.x), h: clamp(snap(original.h + dy, step), MIN_ROOM, scope.h - original.y) };
    editor.previewDrag(patchEntity(before, roomId, id, patch));
  };
  const onEnd = (ev: PointerEvent) => {
    if (ev.pointerId !== pointer) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    if (moved) editor.endDrag(before, ev.type === 'pointercancel');
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
}

export function PlanCanvas({ plan }: { plan: Plan }) {
  const { roomId, selectedId, select, enterRoom } = useEditor();
  const ref = useRef<SVGSVGElement>(null);
  const [view, setView] = useState({ width: 600, height: 500 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => entry && setView({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  const scope = scopeOf(plan, roomId), entities = entitiesOf(plan, roomId);
  const { overlap, outside } = findConflicts(entities, scope.w, scope.h);
  // k: số cm ứng với 1px, để chữ và nét vẽ không đổi cỡ khi phóng to.
  const k = Math.max(scope.w / Math.max(view.width - 2 * MARGIN, 50), scope.h / Math.max(view.height - 2 * MARGIN, 50));
  const pad = MARGIN * k;

  const walls = useMemo(() => buildWalls(plan), [plan]);

  let grid = '';
  for (let x = 100; x < scope.w; x += 100) grid += `M${x} 0V${scope.h}`;
  for (let y = 100; y < scope.h; y += 100) grid += `M0 ${y}H${scope.w}`;

  const selected = entities.find(e => e.id === selectedId);
  // Thảm vẽ trước để nằm dưới các món khác.
  const ordered = [...entities].sort((a, b) => Number('flat' in b) - Number('flat' in a));
  return (
    <svg id={CANVAS_ID} ref={ref} role="group" aria-label="Mặt bằng"
      viewBox={`${-pad} ${-pad} ${scope.w + 2 * pad} ${scope.h + 2 * pad}`}
      onPointerDown={() => { (document.activeElement as HTMLElement | null)?.blur(); select(null); }}>
      <rect width={scope.w} height={scope.h} fill={'type' in scope ? ROOM_TYPES[scope.type].color : '#fff'} />
      <path d={grid} className="grid" strokeWidth={k} />
      {ordered.map(e => (
        <g key={e.id} className="node" data-id={e.id}
          onPointerDown={ev => startDrag(ev, e.id, 'move')}
          onDoubleClick={() => { if (!roomId) enterRoom(e.id); }}>
          <EntityBody entity={e} k={k} />
          <Outline rect={footprint(e)} k={k} selected={e.id === selectedId} bad={overlap.has(e.id) || outside.has(e.id)} />
          <Label rect={footprint(e)} k={k} lines={'items' in e ? [e.name, area(e)] : [e.name]} />
        </g>
      ))}
      <rect className="wall" width={scope.w} height={scope.h} strokeWidth={6 * k} />
      <text className="dim" x={scope.w / 2} y={-22 * k} fontSize={14 * k}>{metres(scope.w)} m</text>
      <text className="dim" fontSize={14 * k} transform={`translate(${-22 * k} ${scope.h / 2}) rotate(-90)`}>{metres(scope.h)} m</text>
      <Openings2D walls={walls} room={'items' in scope ? scope : null} k={k} />
      {selected && !roomId && (
        <circle className="handle" cx={selected.x + selected.w} cy={selected.y + selected.h} r={8 * k} strokeWidth={2 * k}
          onPointerDown={ev => startDrag(ev, selected.id, 'resize')} />
      )}
    </svg>
  );
}

function EntityBody({ entity: e, k }: { entity: Entity; k: number }) {
  if (!('items' in e)) return <PlacedFurniture item={e} />;
  return (
    <>
      <rect x={e.x} y={e.y} width={e.w} height={e.h} fill={ROOM_TYPES[e.type].color} stroke="var(--ink)" strokeWidth={3 * k} />
      <g transform={`translate(${e.x} ${e.y})`} opacity={0.4}>{e.items.map(i => <PlacedFurniture key={i.id} item={i} />)}</g>
    </>
  );
}

function Outline({ rect, k, selected, bad }: { rect: Rect; k: number; selected: boolean; bad: boolean }) {
  if (!selected && !bad) return null;
  const color = bad ? 'var(--bad)' : 'var(--accent)';
  return <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={(selected ? 3 : 1.5) * k} />;
}

// Chữ thu nhỏ khi hơi chật, và ẩn hẳn khi không đọc được nữa.
function Label({ rect, k, lines }: { rect: Rect; k: number; lines: string[] }) {
  const longest = Math.max(...lines.map(l => l.length));
  const size = Math.min(14, rect.w / k / (longest * 0.58), rect.h / k / (lines.length * 1.4));
  if (size < 8) return null;
  return lines.map((line, i) => (
    <text key={i} className="label" fontSize={size * k} x={rect.x + rect.w / 2}
      y={rect.y + rect.h / 2 + (i - (lines.length - 1) / 2) * size * 1.3 * k}>{line}</text>
  ));
}
