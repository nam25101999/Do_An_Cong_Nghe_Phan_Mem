import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEditor } from '../model/store';
import type { Room } from '../model/types';
import { WALL_THICKNESS, findOpening, leafCount, snapToWall, withOpening, type Opening, type Wall } from '../model/walls';
import { toPlanPoint } from './canvas-point';

function startDrag(e: ReactPointerEvent, id: string, walls: Wall[], room: Room | null) {
  if (e.button || useEditor.getState().dragging) return;
  e.stopPropagation();
  (document.activeElement as HTMLElement | null)?.blur();
  const editor = useEditor.getState(), before = editor.plan, found = findOpening(walls, id), pointer = e.pointerId, start = { x: e.clientX, y: e.clientY };
  if (!before || !found) return;
  editor.selectOpening(id);
  let moved = false;
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointer || (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4)) return;
    moved = true;
    const p = toPlanPoint(ev), spot = snapToWall(walls, found.opening, { x: p.x + (room?.x ?? 0), y: p.y + (room?.y ?? 0) });
    if (spot) editor.previewDrag(withOpening(before, id, spot));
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

// Ký hiệu cửa trên mặt bằng. Khi xem một phòng thì chỉ vẽ cửa của phòng đó.
export function Openings2D({ walls, room, k }: { walls: Wall[]; room: Room | null; k: number }) {
  const openingId = useEditor(s => s.openingId);
  return (
    <g transform={room ? `translate(${-room.x} ${-room.y})` : undefined}>
      {walls.filter(w => !room || w.sides.includes(room.id)).flatMap(w => w.openings.map(o => {
        const mid = (o.from + o.to) / 2, color = o.clash ? 'var(--bad)' : o.id === openingId ? 'var(--accent)' : 'var(--ink)';
        // Trong nhóm này: x chạy dọc tường, y hướng về phía sides[1].
        const matrix = w.axis === 'x' ? `matrix(1 0 0 1 ${mid} ${w.at})` : `matrix(0 1 1 0 ${w.at} ${mid})`;
        return (
          <g key={o.id} className="opening" transform={matrix} data-opening={o.id} onPointerDown={e => startDrag(e, o.id, walls, room)} onDoubleClick={e => e.stopPropagation()}>
            <Symbol o={o} color={color} k={k} />
          </g>
        );
      }))}
    </g>
  );
}

function Symbol({ o, color, k }: { o: Opening; color: string; k: number }) {
  const w = o.to - o.from, half = w / 2, t = Math.max(WALL_THICKNESS, 7 * k), n = leafCount(o), line = { stroke: color, strokeWidth: 1.6 * k, fill: 'none' };
  const gap = <rect x={-half} y={-t / 2} width={w} height={t} fill="#fff" stroke={color} strokeWidth={k} />;
  const hit = <rect className="hit" x={-half} y={-Math.max(t, 16 * k) / 2} width={w} height={Math.max(t, 16 * k)} />;
  if (o.kind === 'arch') return <><rect x={-half} y={-t / 2} width={w} height={t} fill="#fff" /><path {...line} strokeDasharray={`${4 * k} ${3 * k}`} d={`M${-half} ${-t / 2}H${half}M${-half} ${t / 2}H${half}`} />{hit}</>;
  if (o.kind === 'window') return <>{gap}<path {...line} d={`M${-half} 0H${half}`} />{hit}</>;
  if (o.mech === 'slide') return <>{gap}<path {...line} strokeWidth={2.6 * k} d={n === 1 ? `M${-half} 0H${half}` : `M${-half} ${-t / 5}H${w * 0.04}M${-w * 0.04} ${t / 5}H${half}`} />{hit}</>;
  // Cửa mở quay: cánh vuông góc với tường và cung tròn quét khi mở.
  const y = o.swing, arc = (hinge: number, len: number, dir: 1 | -1) =>
    `M${hinge} 0V${y * len}A${len} ${len} 0 0 ${(dir === 1) === (y === 1) ? 0 : 1} ${hinge + dir * len} 0`;
  const d = n === 1 ? (o.hinge === 'from' ? arc(-half, w, 1) : arc(half, w, -1)) : arc(-half, half / (n / 2), 1) + arc(half, half / (n / 2), -1);
  return <>{gap}<path {...line} d={d} />{hit}</>;
}
