import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useEditor } from '../editor/model/store';
import type { LeafStyle } from '../editor/model/types';
import { WALL_THICKNESS, leafCount, type Opening, type Wall } from '../editor/model/walls';
import { toggleDoor, useDoors } from './doors';
import { woody } from './furniture/models';
import { cached, material as mat } from './materials';
import { Box, Tube } from './primitives';

const T = WALL_THICKNESS / 100, THICK = 0.042;
const surface = (color: string) => (woody(color) ? mat('wood', color) : mat('satin', color));

function Handle({ x, y }: { x: number; y: number }) {
  const steel = mat('metal', '#a9abab');
  return [-1, 1].map(s => (
    <group key={s} position={[x, y, s * (THICK / 2 + 0.004)]}>
      <Box at={[0, 0, 0]} size={[0.042, 0.2, 0.009]} mat={steel} r={0.004} />
      <Tube at={[0, 0.04, s * 0.024]} r={0.009} h={0.045} turn={[Math.PI / 2, 0, 0]} mat={steel} />
      <Box at={[-0.052, 0.04, s * 0.046]} size={[0.125, 0.018, 0.013]} mat={steel} r={0.006} />
      <Tube at={[0, -0.05, s * 0.005]} r={0.011} h={0.008} turn={[Math.PI / 2, 0, 0]} mat={mat('metal', '#6d6f70')} />
    </group>
  ));
}

// Một cánh cửa đi, bản lề ở x = 0, cánh kéo dài về phía +x.
function DoorLeaf({ w, h, style, color, handle }: { w: number; h: number; style: LeafStyle; color: string; handle: boolean }) {
  const m = surface(color), rail = Math.min(0.11, w * 0.17), inner = w - rail * 2, y0 = 0.006, tall = h - y0;
  let body: ReactNode;
  if (style === 'flat') {
    body = <>
      <Box at={[w / 2, y0 + tall / 2, 0]} size={[w - 0.005, tall, THICK]} mat={m} r={0.003} />
      {[0.22, 0.5, 0.78].flatMap(t => [-1, 1].map(s => <Box key={`${t}${s}`} at={[w / 2, tall * t, s * THICK / 2]} size={[w - 0.005, 0.005, 0.0022]} mat={mat('metal', '#8b8a86')} r={0} cast={false} />))}
    </>;
  } else {
    const glass = style === 'glass', side = glass ? Math.min(0.075, rail) : rail, mid = tall * 0.42, clear = w - side * 2;
    const cells = glass ? [[side * 1.3, tall - side]] : [[rail * 1.6, mid - rail / 2], [mid + rail / 2, tall - rail]];
    body = <>
      {[side / 2 + 0.002, w - side / 2 - 0.002].map(x => <Box key={x} at={[x, y0 + tall / 2, 0]} size={[side, tall, THICK]} mat={m} r={0.003} />)}
      {[[0, cells[0]![0]!], ...(glass ? [] : [[mid - rail / 2, mid + rail / 2]]), [cells.at(-1)![1]!, tall]].map(([a, b], i) =>
        <Box key={i} at={[w / 2, y0 + (a! + b!) / 2, 0]} size={[clear + 0.002, b! - a!, THICK - 0.001]} mat={m} r={0.002} />)}
      {cells.map(([a, b], i) => {
        const cy = y0 + (a! + b!) / 2, ch = b! - a!;
        if (glass) return <Box key={i} at={[w / 2, cy, 0]} size={[clear, ch, 0.008]} mat={mat('glass')} r={0} cast={false} />;
        return <group key={i}>
          <Box at={[w / 2, cy, 0]} size={[inner, ch, THICK * 0.4]} mat={m} r={0} />
          <Box at={[w / 2, cy, 0]} size={[inner - 0.05, ch - 0.05, THICK * 0.82]} mat={m} r={0.012} />
        </group>;
      })}
    </>;
  }
  return (
    <>
      {body}
      {handle && <Handle x={w - Math.min(0.055, rail / 2 + 0.01)} y={Math.min(1.0, h * 0.48)} />}
      {[0.12, 0.5, 0.88].map(t => <Tube key={t} at={[0, h * t, 0]} r={0.008} h={0.09} mat={mat('metal', '#8f9191')} />)}
    </>
  );
}

function WindowLeaf({ w, h, color }: { w: number; h: number; color: string }) {
  const m = surface(color), f = 0.045;
  return (
    <>
      {[f / 2, w - f / 2].map(x => <Box key={x} at={[x, h / 2, 0]} size={[f, h, 0.034]} mat={m} r={0.003} />)}
      {[f / 2, h - f / 2].map(y => <Box key={y} at={[w / 2, y, 0]} size={[w - f * 2 + 0.002, f, 0.034]} mat={m} r={0.003} />)}
      <Box at={[w / 2, h / 2, 0]} size={[w - f * 2, h - f * 2, 0.006]} mat={mat('glass')} r={0} cast={false} />
      <Box at={[w - f / 2, h * 0.45, 0.022]} size={[0.018, 0.1, 0.014]} mat={mat('metal', '#7d8082')} r={0.004} />
    </>
  );
}

// Cánh cửa chuyển động dần tới trạng thái mở hoặc đóng.
function Leaves({ o, w, leaf }: { o: Opening; w: number; leaf: (width: number, index: number, handle: boolean) => ReactNode }) {
  const target = useDoors(s => (s.open[o.id] ? 1 : 0)), at = useRef(target), nodes = useRef<(THREE.Group | null)[]>([]);
  const n = leafCount(o), each = w / n, slide = o.mech === 'slide', first = o.hinge === 'from';
  const pose = () => {
    const t = at.current, g = nodes.current;
    if (slide) {
      const move = n === 1 ? (first ? -1 : 1) * w * 0.98 : each * 0.94;
      if (n === 1) g[0]?.position.setX(-w / 2 + move * t);
      else if (n === 2) (first ? g[1] : g[0])?.position.setX(first ? -move * t : -w / 2 + move * t);
      else { g[1]?.position.setX(-each - move * t); g[2]?.position.setX(move * t); }
    } else {
      const angle = t * 1.52;
      for (const [i, node] of g.entries()) if (node) node.rotation.y = i < 2 ? -o.swing * angle : o.swing * angle * 1.97;
    }
  };
  useFrame((_, dt) => {
    if (Math.abs(at.current - target) > 0.0005) at.current += (target - at.current) * (1 - Math.exp(-5 * Math.min(dt, 0.05)));
    pose();
  });
  const ref = (i: number) => (node: THREE.Group | null) => { nodes.current[i] = node; };

  if (slide) {
    // Các cánh nằm trên hai ray song song để lùa qua nhau.
    return Array.from({ length: n }, (_, i) => {
      const inside = n === 4 ? i === 1 || i === 2 : i === 0, z = n === 1 ? o.swing * (T / 2 + THICK * 0.8) : (inside ? 1 : -1) * 0.022;
      return <group key={i} ref={ref(i)} position={[-w / 2 + each * i, 0, z]}>{leaf(each, i, n !== 4 || inside)}</group>;
    });
  }
  const z = o.swing * (T / 2 - THICK / 2), wing = n === 4 ? w / 2 : w / Math.min(n, 2);
  // side = -1: cánh bên trái, bản lề trái. Cánh bên phải là ảnh phản chiếu.
  const sides = n === 1 ? [first ? -1 : 1] : [-1, 1];
  return sides.map((side, i) => (
    <group key={side} position={[side * w / 2, 0, z]} scale={[side === -1 ? 1 : -1, 1, 1]}>
      <group ref={ref(i)}>
        {leaf(n === 4 ? wing / 2 : wing, i, n !== 4)}
        {n === 4 && <group ref={ref(i + 2)} position={[wing / 2, 0, 0]}>{leaf(wing / 2, i + 2, true)}</group>}
      </group>
    </group>
  ));
}

export function OpeningMesh({ wall, opening: o }: { wall: Wall; opening: Opening }) {
  const selected = useEditor(s => s.openingId === o.id);
  const w = (o.to - o.from) / 100, h = (o.top - o.bottom) / 100, mid = (o.from + o.to) / 200, at = wall.at / 100, jamb = 0.035;
  const frame = surface(o.kind === 'arch' ? '#f7f5f0' : o.color), clearW = w - jamb * 2, clearH = h - jamb;
  const inward = wall.sides[0] === 'out' ? 1 : -1;
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 5) return;
    useEditor.getState().selectOpening(o.id);
    if (o.kind !== 'arch') toggleDoor(o.id);
  };
  return (
    // Trong nhóm này: x chạy dọc tường, +z hướng về phía sides[1].
    <group position={wall.axis === 'x' ? [mid, o.bottom / 100, at] : [at, o.bottom / 100, mid]} rotation={[0, wall.axis === 'x' ? 0 : -Math.PI / 2, 0]}
      scale={wall.axis === 'x' ? 1 : [1, 1, -1]} onClick={click}>
      {[-1, 1].map(s => <Box key={s} at={[s * (w / 2 - jamb / 2), h / 2, 0]} size={[jamb, h, T + 0.008]} mat={frame} r={0.002} />)}
      <Box at={[0, h - jamb / 2, 0]} size={[w, jamb, T + 0.008]} mat={frame} r={0.002} />
      {/* Nẹp bao quanh cửa ở hai mặt tường */}
      {[-1, 1].map(z => <group key={z} position={[0, 0, z * (T / 2 + 0.008)]}>
        {[-1, 1].map(s => <Box key={s} at={[s * (w / 2 + 0.025), h / 2 + 0.03, 0]} size={[0.07, h + 0.06, 0.018]} mat={frame} r={0.005} />)}
        <Box at={[0, h + 0.025, 0.0005]} size={[w + 0.12, 0.07, 0.018]} mat={frame} r={0.005} />
        {o.kind === 'window' && <Box at={[0, -0.018, z * 0.03]} size={[w + 0.16, 0.036, 0.08]} mat={mat('stone', '#eeece8')} r={0.006} />}
      </group>)}
      {o.kind === 'door' && <Leaves o={o} w={clearW} leaf={(width, i, handle) => <DoorLeaf key={i} w={width} h={clearH} style={o.style} color={o.color} handle={handle} />} />}
      {o.kind === 'window' && (
        <group position={[0, jamb, 0]}>
          <Box at={[0, -jamb / 2, 0]} size={[w, jamb, T + 0.008]} mat={frame} r={0.002} />
          <Leaves o={o} w={clearW} leaf={(width, i) => <WindowLeaf key={i} w={width} h={clearH - jamb} color={o.color} />} />
        </group>
      )}
      {o.kind === 'window' && o.outer && w > 0.7 && <Curtains w={w} h={h + o.bottom / 100 + 0.09} drop={-o.bottom / 100 + 0.02} side={inward} />}
      {(selected || o.clash) && [-1, 1].map(s => <Box key={s} at={[0, h + 0.075, s * (T / 2 + 0.012)]} size={[w + 0.14, 0.016, 0.012]} mat={mat('glow', o.clash ? '#e0453b' : '#19a497')} r={0} cast={false} />)}
    </group>
  );
}

function Curtains({ w, h, drop, side }: { w: number; h: number; drop: number; side: number }) {
  const width = Math.min(0.55, w * 0.26), geo = cached(`curtain|${width}|${h}`, () => {
    const g = new THREE.PlaneGeometry(width, h, 140, 12), pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), fall = 0.5 - pos.getY(i) / h; // 0 ở trên, 1 ở dưới
      pos.setZ(i, Math.sin(x * 68 + Math.sin(x * 23) * 1.3) * (0.018 + fall * 0.014) + Math.sin(x * 19) * fall * 0.02);
    }
    g.computeVertexNormals();
    return g;
  });
  const z = side * (T / 2 + 0.075);
  return (
    <>
      {[-1, 1].map(s => <mesh key={s} geometry={geo} position={[s * (w / 2 + 0.1), drop + h / 2, z]} castShadow receiveShadow material={mat('curtain', '#ece6da')} />)}
      <Tube at={[0, drop + h + 0.012, z]} r={0.012} h={w + width + 0.3} turn={[0, 0, Math.PI / 2]} mat={mat('metal', '#4a4a48')} />
    </>
  );
}
