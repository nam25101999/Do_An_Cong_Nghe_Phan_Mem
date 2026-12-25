import { Environment, Lightformer, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { Effect, ToneMappingMode } from 'postprocessing';
import { useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { setLocator } from '../editor/components/canvas-point';
import { findConflicts } from '../editor/model/geometry';
import { findRoom } from '../editor/model/plan';
import { useEditor } from '../editor/model/store';
import type { Plan } from '../editor/model/types';
import { buildWalls, zoneAt } from '../editor/model/walls';
import { toggleDoor, useDoors } from './doors';
import { FurnitureItem } from './FurnitureItem';
import { RoomLights, RoomShell, WallMesh } from './HouseShell';
import { Outdoors } from './Outdoors';
import { grab, pointOnPlane, setView } from './pointer';
import { FitBuffers, ShadowRefresh, stillDpr, useRenderQuality } from './quality';
import { RoomProbe } from './RoomProbe';
import { WalkControls, type Direction } from './WalkControls';

const PAD: [Direction, string, string][] = [['forward', '▲', 'Đi tới'], ['left', '◀', 'Sang trái'], ['back', '▼', 'Đi lùi'], ['right', '▶', 'Sang phải']];

// Tăng tương phản và độ đậm màu như chỉnh ảnh chụp, giữ màu trong khoảng 0 đến 1 nên không sinh đốm lạ.
const grade = new Effect('Grade', `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = pow(clamp(inputColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.55);
  c = clamp(mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.08), 0.0, 1.0);
  outputColor = vec4(pow(c, vec3(2.2)), inputColor.a);
}`);

export default function Viewer3D({ plan }: { plan: Plan }) {
  const { view, roomId, selectedId, select, enterRoom } = useEditor();
  const { still, pace, setPace } = useRenderQuality(plan, view);
  const near = useDoors(s => s.near), nearOpen = useDoors(s => !!(s.near && s.open[s.near]));
  const held = useRef(new Set<Direction>());
  const walking = view === 'walk';
  // Tường chỉ phụ thuộc phòng, không cần tính lại khi kéo đồ.
  const layout = JSON.stringify([plan.w, plan.h, plan.rooms.map(r => [r.id, r.type, r.x, r.y, r.w, r.h]), plan.openings]);
  const walls = useMemo(() => buildWalls(plan), [layout]); // eslint-disable-line

  useEffect(() => {
    setLocator(e => {
      const p = pointOnPlane(e.clientX, e.clientY), room = p && findRoom(plan, zoneAt(plan, p));
      return p && room ? { roomId: room.id, point: { x: p.x - room.x, y: p.y - room.y } } : null;
    });
    return () => setLocator(null);
  }, [plan]);

  const hold = (dir: Direction) => (e: ReactPointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); held.current.add(dir); };
  const release = (dir: Direction) => () => { held.current.delete(dir); };

  return (
    <div className="viewer">
      <Canvas shadows="percentage" dpr={still ? stillDpr() : Math.min(1.25, window.devicePixelRatio) * pace} frameloop={still ? 'demand' : 'always'} gl={{ antialias: false, toneMapping: THREE.NoToneMapping, toneMappingExposure: 1.2 }} camera={{ fov: 50, near: 0.05, far: 200 }}>
        {!still && <PerformanceMonitor onDecline={() => setPace(p => Math.max(0.55, p - 0.15))} onIncline={() => setPace(p => Math.min(1, p + 0.1))} />}
        <ShadowRefresh plan={plan} still={still} />
        {walking && <RoomProbe plan={plan} />}
        <Scene plan={plan} walking={walking} />
        {plan.rooms.map(r => <RoomShell key={r.id} room={r} ceiling={walking} onPick={() => { if (!walking) enterRoom(r.id); }} />)}
        {walls.map(w => <WallMesh key={`${w.axis}${w.at}-${w.from}`} wall={w} walls={walls} plan={plan} />)}
        {plan.rooms.map(r => {
          const { overlap, outside } = findConflicts(r.items, r.w, r.h);
          return r.items.map(i => <FurnitureItem key={i.id} room={r} item={i} selected={i.id === selectedId} bad={overlap.has(i.id) || outside.has(i.id)} />);
        })}
        <RoomLights rooms={plan.rooms} near={findRoom(plan, roomId)} />
        {walking && <WalkControls plan={plan} walls={walls} held={held} />}
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={0.7} intensity={3.6} distanceFalloff={0.5} quality={still ? 'high' : 'performance'} halfRes={!still} />
          <FitBuffers />
          <ToneMapping mode={ToneMappingMode.AGX} />
          <primitive object={grade} />
          <SMAA />
        </EffectComposer>
      </Canvas>
      {walking && (
        <div className="pad" role="group" aria-label="Di chuyển">
          {PAD.map(([dir, icon, label]) => <button type="button" key={dir} className={dir} aria-label={label}
            onPointerDown={hold(dir)} onPointerUp={release(dir)} onPointerCancel={release(dir)} onLostPointerCapture={release(dir)}>{icon}</button>)}
        </div>
      )}
      {walking && near && <button type="button" className="door-action" onClick={() => toggleDoor(near)}>{nearOpen ? 'Đóng cửa' : 'Mở cửa'} (E)</button>}
      {selectedId && roomId && <button type="button" className="deselect" onClick={() => select(null)}>Bỏ chọn</button>}
    </div>
  );
}

function Scene({ plan, walking }: { plan: Plan; walking: boolean }) {
  const { camera, gl } = useThree();
  const w = plan.w / 100, d = plan.h / 100, reach = Math.max(w, d) * 0.75 + 2;
  const sun = useMemo(() => { const target = new THREE.Object3D(); target.position.set(w / 2, 0, d / 2); return target; }, [w, d]);

  useEffect(() => { setView({ camera, element: gl.domElement }); return () => setView(null); }, [camera, gl]);
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = walking ? 68 : 45;
    if (!walking) {
      // Nhìn chéo từ trên xuống, đủ xa để thấy cả nhà.
      const far = Math.max(w * 1.25, d) * 1.05 + 4;
      cam.position.set(w / 2 + far * 0.42, far * 0.95, d / 2 + far * 0.5);
      cam.lookAt(w / 2, 0, d / 2);
    }
    cam.updateProjectionMatrix();
  }, [camera, walking, w, d]);

  return (
    <>
      <primitive object={sun} />
      <directionalLight castShadow target={sun} position={[w / 2 - reach * 0.55, reach * 1.25, -reach * 0.8]} intensity={walking ? 5 : 2.6} color="#fff1dc"
        shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-far={reach * 5} />
      <hemisphereLight args={['#f2f6fa', '#b8a68e', walking ? 0.05 : 0.6]} />
      {!walking && <Environment resolution={128} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={['#b9b4ab']} />
        <Lightformer form="rect" intensity={3} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[7, 7, 1]} />
        <Lightformer form="rect" intensity={4} color="#dcebf7" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={2} color="#ffe0b8" position={[6, 1.5, 2]} rotation-y={-Math.PI / 2} scale={[3, 3, 1]} />
      </Environment>}
      <Outdoors w={w} d={d} />
      {!walking && <Orbit target={[w / 2, 0.4, d / 2]} />}
    </>
  );
}

function Orbit({ target }: { target: [number, number, number] }) {
  // Đang kéo đồ thì khóa xoay. Sự kiện của món đồ chạy trước nên grab đã bật khi tới đây.
  const ref = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  useEffect(() => {
    const sync = () => { if (ref.current) ref.current.enabled = !grab.active; };
    const release = () => { if (ref.current) ref.current.enabled = true; };
    const unsubscribe = useEditor.subscribe(sync);
    window.addEventListener('pointerup', release);
    return () => { unsubscribe(); window.removeEventListener('pointerup', release); };
  }, []);
  return <OrbitControls ref={ref} makeDefault target={target} maxPolarAngle={1.45} minDistance={2} maxDistance={60} />;
}
