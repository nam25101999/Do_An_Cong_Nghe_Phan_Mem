import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cached } from './materials';

type V3 = [number, number, number];

// Khối hộp có vân theo kích thước thật (1 ảnh = 1 mét), thớ gỗ chạy theo cạnh dài.
export function boxGeometry(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  return cached(`box|${[w, h, d, r].map(v => v.toFixed(4)).join('|')}`, () => {
    const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const geo = radius > 0.0005 ? new RoundedBoxGeometry(w, h, d, radius > 0.02 ? 4 : 2, radius) : new THREE.BoxGeometry(w, h, d);
    const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const shift = (w * 3.7 + h * 1.3 + d * 2.1) % 1;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const [nx, ny, nz] = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
      const [u, v, su, sv] = nx > ny && nx > nz ? [z, y, d, h] : ny > nz ? [x, z, w, d] : [x, y, w, h];
      if (sv >= su) uv.setXY(i, u + shift, v); else uv.setXY(i, v + shift, u);
    }
    return geo;
  });
}

interface PartProps { at: V3; mat: THREE.Material; turn?: V3; cast?: boolean }
export function Box({ at, size, mat, r = 0.004, turn, cast = true }: PartProps & { size: V3; r?: number }) {
  return <mesh position={at} rotation={turn} geometry={boxGeometry(...size, r)} material={mat} castShadow={cast} receiveShadow />;
}
export function Tube({ at, r, r2 = r, h, mat, turn, cast = true, sides = 28 }: PartProps & { r: number; r2?: number; h: number; sides?: number }) {
  const geo = cached(`tube|${r}|${r2}|${h}|${sides}`, () => new THREE.CylinderGeometry(r, r2, h, sides));
  return <mesh position={at} rotation={turn} geometry={geo} material={mat} castShadow={cast} receiveShadow />;
}
export function Ball({ at, scale, mat, turn, cast = true }: PartProps & { scale: V3 }) {
  const geo = cached('ball', () => new THREE.SphereGeometry(1, 28, 18));
  return <mesh position={at} rotation={turn} scale={scale} geometry={geo} material={mat} castShadow={cast} receiveShadow />;
}
// Hình tròn xoay từ đường viền [bán kính, cao]: bình, chậu, bát.
export function Lathe({ at, outline, mat }: { at: V3; outline: [number, number][]; mat: THREE.Material }) {
  const geo = cached(`lathe|${outline.flat().join('|')}`, () => new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 36));
  return <mesh position={at} geometry={geo} material={mat} castShadow receiveShadow />;
}
