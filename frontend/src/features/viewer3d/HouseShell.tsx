import { useMemo } from 'react';
import * as THREE from 'three';
import type { Plan, Room } from '../editor/model/types';
import { LIGHTS, finishOf } from '../editor/model/finishes';
import { WALL_HEIGHT, WALL_THICKNESS, type Wall, type Zone } from '../editor/model/walls';
import { OpeningMesh } from './OpeningMesh';
import { cached, floorMaterial, floorScale, material as mat } from './materials';
import { Ball, Box, Lathe, Tube } from './primitives';

const H = WALL_HEIGHT / 100, T = WALL_THICKNESS / 100;
const stop = (e: { stopPropagation(): void }) => e.stopPropagation();

function floorGeometry(w: number, d: number, scale: number) {
  return cached(`floor|${w}|${d}|${scale}`, () => {
    const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / scale, uv.getY(i) * d / scale);
    return geo;
  });
}

// Mỗi bức tường có hai mặt, mỗi mặt lấy màu của phòng bên đó.
function WallPart({ wall, from, to, bottom, top, colors }: { wall: Wall; from: number; to: number; bottom: number; top: number; colors: [string, string] }) {
  const len = to - from, h = top - bottom, y = (bottom + top) / 2, mid = (from + to) / 2;
  if (len < 0.001 || h < 0.001) return null;
  return ([-1, 1] as const).map((s, i) => {
    const off = wall.at / 100 + s * T / 4;
    return <Box key={s} at={wall.axis === 'x' ? [mid, y, off] : [off, y, mid]} size={wall.axis === 'x' ? [len, h, T / 2] : [T / 2, h, len]} mat={mat('wall', colors[i])} r={0} />;
  });
}

export function WallMesh({ wall, walls, plan }: { wall: Wall; walls: Wall[]; plan: Plan }) {
  const colorOf = (z: Zone) => { const room = plan.rooms.find(r => r.id === z); return room ? finishOf(room).wall : z === 'out' ? '#e9e4da' : '#f4f1ea'; };
  const colors: [string, string] = [colorOf(wall.sides[0]), colorOf(wall.sides[1])];
  const parts = [], from = wall.from / 100, to = wall.to / 100;
  // Lấn vào góc để hai tường khít nhau, nhưng dừng trước mặt ngoài để hai màu không đè lên cùng một mặt phẳng.
  const inLine = (end: 'from' | 'to', value: number) => walls.some(o => o !== wall && o.axis === wall.axis && o.at === wall.at && o[end] === value);
  const reach = T / 2 - 0.003, before = inLine('to', wall.from) ? 0 : reach, after = inLine('from', wall.to) ? 0 : reach;
  let start = from - before;
  const place = (a: number, b: number) => ({ wall, colors, from: a, to: b });
  const skirting = (a: number, b: number) => b - a > 0.02 && (
    <Box key={`s${a}`} at={wall.axis === 'x' ? [(a + b) / 2, 0.045, wall.at / 100] : [wall.at / 100, 0.045, (a + b) / 2]}
      size={wall.axis === 'x' ? [b - a, 0.09, T + 0.024] : [T + 0.024, 0.09, b - a]} mat={mat('matte', '#f7f5f0')} r={0.003} cast={false} />
  );
  for (const [i, o] of wall.openings.entries()) {
    const a = o.from / 100, b = o.to / 100;
    parts.push(<WallPart key={`w${i}`} {...place(start, a)} bottom={0} top={H} />, skirting(Math.max(start, from), o.kind === 'window' && o.bottom > 12 ? b : a - 0.06));
    parts.push(<WallPart key={`t${i}`} {...place(a, b)} bottom={o.top / 100} top={H} />);
    if (o.bottom) parts.push(<WallPart key={`b${i}`} {...place(a, b)} bottom={0} top={o.bottom / 100} />);
    parts.push(<OpeningMesh key={o.id} wall={wall} opening={o} />);
    start = Math.max(start, b);
  }
  parts.push(<WallPart key="end" {...place(start, to + after)} bottom={0} top={H} />, skirting(start > from && wall.openings.length ? start + 0.06 : from, to));
  // Chặn tia chuột để không bấm trúng đồ nằm sau tường.
  return <group onPointerDown={stop} onClick={stop}>{parts}</group>;
}

export function RoomShell({ room, ceiling, onPick }: { room: Room; ceiling: boolean; onPick: () => void }) {
  const f = finishOf(room), w = room.w / 100, d = room.h / 100;
  return (
    <group position={[room.x / 100 + w / 2, 0, room.y / 100 + d / 2]}>
      <mesh geometry={floorGeometry(w, d, floorScale(f.floor))} material={floorMaterial(f.floor)} receiveShadow onClick={e => { e.stopPropagation(); if (e.delta < 5) onPick(); }} />
      {ceiling && <Ceiling room={room} w={w} d={d} />}
      {ceiling && <Lamp room={room} w={w} d={d} />}
    </group>
  );
}

function Ceiling({ room, w, d }: { room: Room; w: number; d: number }) {
  const f = finishOf(room), paint = mat('wall', f.ceilingColor), slab = <Box at={[0, H + 0.05, 0]} size={[w, 0.1, d]} mat={paint} r={0} />;
  const wood = mat('wood', '#b58a5e');
  if (f.ceiling === 'cove' && Math.min(w, d) > 1.6) {
    const b = 0.42, y = H - 0.08, glow = mat('glow', LIGHTS[f.light].color);
    return (
      <>
        {slab}
        {[-1, 1].map(s => <group key={s}>
          <Box at={[0, y, s * (d - b) / 2]} size={[w, 0.09, b]} mat={paint} r={0} /><Box at={[s * (w - b) / 2, y, 0]} size={[b, 0.09, d - b * 2]} mat={paint} r={0} />
          <Box at={[0, H - 0.02, s * (d / 2 - b + 0.05)]} size={[w - b * 2, 0.02, 0.03]} mat={glow} r={0} cast={false} />
          <Box at={[s * (w / 2 - b + 0.05), H - 0.02, 0]} size={[0.03, 0.02, d - b * 2]} mat={glow} r={0} cast={false} />
        </group>)}
      </>
    );
  }
  if (f.ceiling === 'wood') {
    const n = Math.max(2, Math.round(w / 0.16)), each = w / n;
    return <>{slab}{Array.from({ length: n }, (_, i) => <Box key={i} at={[-w / 2 + each * (i + 0.5), H - 0.012, 0]} size={[each - 0.008, 0.024, d]} mat={wood} />)}</>;
  }
  if (f.ceiling === 'beams') {
    const n = Math.max(1, Math.round(d / 0.9));
    return <>{slab}{Array.from({ length: n }, (_, i) => <Box key={i} at={[0, H - 0.08, -d / 2 + d / n * (i + 0.5)]} size={[w, 0.16, 0.12]} mat={wood} r={0.008} />)}</>;
  }
  return slab;
}

function Lamp({ room, w, d }: { room: Room; w: number; d: number }) {
  const f = finishOf(room), glow = mat('glow', LIGHTS[f.light].color), dark = mat('metal', '#2c2d2f');
  if (f.lamp === 'panel') return <><Tube at={[0, H - 0.03, 0]} r={0.23} h={0.06} mat={mat('matte', '#ffffff')} cast={false} sides={48} /><Tube at={[0, H - 0.063, 0]} r={0.21} h={0.01} mat={glow} cast={false} sides={48} /></>;
  if (f.lamp === 'pendant') return (
    <>
      <Tube at={[0, H - 0.3, 0]} r={0.004} h={0.6} mat={dark} cast={false} />
      <Lathe at={[0, H - 0.78, 0]} mat={mat('leaf', '#2f3a38')} outline={[[0.22, 0], [0.19, 0.08], [0.09, 0.17], [0.03, 0.2], [0, 0.2]]} /><Ball at={[0, H - 0.73, 0]} scale={[0.055, 0.055, 0.055]} mat={glow} cast={false} />
    </>
  );
  if (f.lamp === 'chandelier') return (
    <>
      <Tube at={[0, H - 0.25, 0]} r={0.008} h={0.5} mat={mat('gold')} cast={false} />
      <Ball at={[0, H - 0.5, 0]} scale={[0.05, 0.05, 0.05]} mat={mat('gold')} />
      {Array.from({ length: 8 }, (_, i) => <group key={i} position={[0, H - 0.5, 0]} rotation={[0, i * Math.PI / 4, 0]}>
        <Tube at={[0.2, -0.02 + (i % 2) * 0.05, 0]} r={0.006} h={0.4} turn={[0, 0, Math.PI / 2 - (i % 2) * 0.25]} mat={mat('gold')} cast={false} /><Ball at={[0.41, (i % 2) * 0.09 - 0.02, 0]} scale={[0.05, 0.05, 0.05]} mat={glow} cast={false} />
      </group>)}
    </>
  );
  if (f.lamp === 'spots') {
    const nx = Math.max(1, Math.round(w / 1.4)), nz = Math.max(1, Math.round(d / 1.4)), y = f.ceiling === 'beams' ? H - 0.17 : H - 0.03;
    return Array.from({ length: nx * nz }, (_, i) => <Tube key={i} at={[-w / 2 + w / nx * (i % nx + 0.5), y, -d / 2 + d / nz * (Math.floor(i / nx) + 0.5)]} r={0.045} h={0.012} mat={glow} cast={false} />);
  }
  return null;
}

// Số đèn cố định, vì đổi số đèn buộc trình duyệt biên dịch lại toàn bộ vật liệu.
export function RoomLights({ rooms, near }: { rooms: Room[]; near: Room | undefined }) {
  const lit = useMemo(() => {
    const from = near ?? rooms[0], centre = (r: Room) => [r.x + r.w / 2, r.y + r.h / 2] as const;
    if (!from) return [];
    const [cx, cy] = centre(from), far = (r: Room) => Math.hypot(centre(r)[0] - cx, centre(r)[1] - cy);
    return rooms.filter(r => finishOf(r).lamp !== 'none').sort((a, b) => far(a) - far(b));
  }, [rooms, near]);
  return [0, 1, 2, 3].map(i => {
    const r = lit[i];
    return <pointLight key={i} position={r ? [(r.x + r.w / 2) / 100, H - 0.75, (r.y + r.h / 2) / 100] : [0, -50, 0]} color={r ? LIGHTS[finishOf(r).light].color : '#fff'}
      intensity={r ? Math.min(9, 2.5 + r.w * r.h / 30000) : 0} distance={9} decay={2} />;
  });
}
