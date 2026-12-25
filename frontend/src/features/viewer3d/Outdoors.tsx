import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { cached, grassMaterial, material, pavingMaterial, skyTexture } from './materials';

const LEAVES = 1100;

export function Outdoors({ w, d }: { w: number; d: number }) {
  const grass = useMemo(() => plane(160, 160, 3), []), paving = useMemo(() => plane(w + 2.4, d + 2.4, 1.6), [w, d]);
  const trees = useMemo<[number, number, number][]>(() => [
    [-4.2, d * 0.25, 1], [-5.5, d * 0.8, 1.25], [w + 4.6, d * 0.35, 1.1], [w + 5.4, d * 0.9, 0.95], [w * 0.15, -5.2, 1.15], [w * 0.95, -6, 1], [w * 0.4, d + 5.4, 1.2], [w * 1.05, d + 6, 1],
  ], [w, d]);
  return (
    <>
      <mesh rotation-y={0.6}><sphereGeometry args={[90, 48, 24]} /><meshBasicMaterial map={skyTexture()} side={THREE.BackSide} color={[1.35, 1.35, 1.35]} fog={false} /></mesh>
      <mesh geometry={grass} position={[w / 2, -0.05, d / 2]} receiveShadow material={grassMaterial()} />
      <mesh geometry={paving} position={[w / 2, -0.015, d / 2]} receiveShadow material={pavingMaterial()} />
      <Trees at={trees} />
    </>
  );
}

function plane(w: number, d: number, metres: number) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / metres, uv.getY(i) * d / metres);
  return g;
}

function Trees({ at }: { at: [x: number, z: number, scale: number][] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const leaf = cached('tree-leaf', () => { const g = new THREE.CircleGeometry(0.11, 6); g.scale(0.55, 1, 1); return g; });
  useLayoutEffect(() => {
    const mesh = ref.current!, m = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color();
    let seed = 5;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    at.forEach(([x, z, s], t) => {
      // Tán cây là vài cụm lá chồng lên nhau, lá tập trung ở mặt ngoài của cụm.
      const clumps = Array.from({ length: 9 }, () => [(rnd() - 0.5) * 1.9, 2.5 + rnd() * 1.7, (rnd() - 0.5) * 1.9, 0.55 + rnd() * 0.45] as const);
      for (let i = 0; i < LEAVES; i++) {
        const [cx, cy, cz, r] = clumps[i % clumps.length]!, a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1), far = r * (0.72 + rnd() * 0.33);
        q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 6, rnd() * 3));
        const size = s * (0.8 + rnd() * 0.7);
        m.compose(new THREE.Vector3(x + (cx + Math.sin(b) * Math.cos(a) * far) * s, (cy + Math.cos(b) * far) * s, z + (cz + Math.sin(b) * Math.sin(a) * far) * s), q, new THREE.Vector3(size, size, size));
        mesh.setMatrixAt(t * LEAVES + i, m);
        mesh.setColorAt(t * LEAVES + i, color.setHSL(0.28 + rnd() * 0.06, 0.38 + rnd() * 0.15, 0.2 + rnd() * 0.16));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [at]);
  return (
    <>
      <instancedMesh key={at.length} ref={ref} args={[leaf, undefined, at.length * LEAVES]} material={material('leaf', '#ffffff')} castShadow receiveShadow />
      {at.map(([x, z, s], i) => <mesh key={i} position={[x, 1.3 * s, z]} castShadow material={material('wood', '#6a5644')}><cylinderGeometry args={[0.07 * s, 0.13 * s, 2.7 * s, 12]} /></mesh>)}
    </>
  );
}
