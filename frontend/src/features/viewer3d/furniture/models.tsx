// Mô hình 3D dựng theo đúng kích thước món đồ. Gốc ở giữa sàn, mặt trước quay về +z, lưng về -z.
import type { ReactNode } from 'react';
import { material as mat } from '../materials';
import { Ball, Box, Lathe, Tube } from '../primitives';

export interface ModelProps { w: number; d: number; h: number; color: string }
type Model = (p: ModelProps) => ReactNode;

const range = (n: number) => Array.from({ length: Math.max(1, n) }, (_, i) => i);
// Số ngẫu nhiên cố định theo vị trí, để sách và lá cây không đổi mỗi lần vẽ.
const wobble = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const STEEL = '#b9bdc0', DARK = '#26282a', CREAM = '#efebe3';

function Legs({ w, d, h, size = 0.04, inset = 0.04, mat: m }: { w: number; d: number; h: number; size?: number; inset?: number; mat: ReturnType<typeof mat> }) {
  return [-1, 1].flatMap(x => [-1, 1].map(z =>
    <Tube key={`${x}${z}`} at={[x * (w / 2 - inset), h / 2, z * (d / 2 - inset)]} r={size / 2} r2={size / 2.8} h={h} mat={m} />));
}
// Một hàng cánh tủ hoặc ngăn kéo có khe hở và tay nắm.
function Fronts({ w, h, y, z, n, m, handle = 'v' }: { w: number; h: number; y: number; z: number; n: number; m: ReturnType<typeof mat>; handle?: 'v' | 'h' | 'none' }) {
  const each = w / n;
  return range(n).map(i => {
    const x = -w / 2 + each * (i + 0.5), side = i % 2 ? -1 : 1;
    return (
      <group key={i}>
        <Box at={[x, y, z]} size={[each - 0.006, h - 0.006, 0.02]} mat={m} r={0.003} />
        {handle === 'v' && <Box at={[x + side * (each / 2 - 0.04), y, z + 0.022]} size={[0.012, Math.min(0.24, h * 0.4), 0.016]} mat={mat('metal', '#8b8a86')} />}
        {handle === 'h' && <Box at={[x, y + h * 0.28, z + 0.022]} size={[Math.min(0.16, each * 0.4), 0.012, 0.016]} mat={mat('metal', '#8b8a86')} />}
      </group>
    );
  });
}
const Vase = ({ at, s = 1, color = '#d8d2c6' }: { at: [number, number, number]; s?: number; color?: string }) =>
  <Lathe at={at} mat={mat('gloss', color)} outline={[[0, 0], [0.045 * s, 0], [0.07 * s, 0.06 * s], [0.06 * s, 0.13 * s], [0.025 * s, 0.18 * s], [0.032 * s, 0.21 * s]]} />;
const Tap = ({ at, s = 1 }: { at: [number, number, number]; s?: number }) => (
  <group position={at} scale={s}>
    <Tube at={[0, 0.12, 0]} r={0.012} h={0.24} mat={mat('metal', STEEL)} />
    <Tube at={[0, 0.235, 0.06]} r={0.01} h={0.13} turn={[Math.PI / 2, 0, 0]} mat={mat('metal', STEEL)} />
  </group>
);

const bed = (pillows: number): Model => ({ w, d, h, color }) => {
  const isWood = woody(color), frame = isWood ? mat('wood', color) : mat('fabric', color), linen = mat('fabric', '#f4f1eb'), panels = Math.round(w / 0.45);
  const len = d - 0.1;
  return (
    <>
      <Box at={[0, 0.17, 0.04]} size={[w, 0.2, d - 0.08]} mat={frame} r={0.02} />
      <Legs w={w} d={d} h={0.08} size={0.06} inset={0.1} mat={mat('wood', '#4a3324')} />
      {isWood ? <Box at={[0, h / 2, -d / 2 + 0.03]} size={[w, h, 0.05]} mat={frame} r={0.012} />
        : range(panels).map(i => <Box key={i} at={[-w / 2 + w / panels * (i + 0.5), h / 2 + 0.03, -d / 2 + 0.05]} size={[w / panels - 0.004, h - 0.06, 0.1]} mat={frame} r={0.035} />)}
      <Box at={[0, 0.37, 0.04]} size={[w - 0.05, 0.22, len - 0.06]} mat={linen} r={0.06} />
      <Box at={[0, 0.45, d * 0.16]} size={[w + 0.02, 0.13, d * 0.62]} mat={mat('fabric', '#e6e0d5')} r={0.055} />
      <Box at={[0, 0.485, -d * 0.12]} size={[w + 0.01, 0.09, 0.2]} mat={linen} r={0.04} />
      <Box at={[0, 0.475, d * 0.33]} size={[w + 0.035, 0.12, 0.42]} mat={mat('fabric', isWood ? '#8b9a8f' : color)} r={0.05} />
      {range(pillows).map(i => {
        const each = (w - 0.12) / pillows, x = -w / 2 + 0.06 + each * (i + 0.5);
        return <group key={i}>
          <Box at={[x, 0.6, -d / 2 + 0.24]} size={[each - 0.06, 0.4, 0.15]} turn={[-0.45, 0, 0]} mat={linen} r={0.07} />
          {pillows > 1 && <Box at={[x, 0.57, -d / 2 + 0.42]} size={[each * 0.55, 0.32, 0.13]} turn={[-0.6, 0, 0]} mat={mat('fabric', isWood ? '#8b9a8f' : color)} r={0.06} />}
        </group>;
      })}
    </>
  );
};
// Màu nâu, cam đất thì coi là gỗ; các màu khác là vải hoặc sơn.
export function woody(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  return r > g && g > b && r - b > 38 && r < 225;
}
const board = (color: string) => (woody(color) ? mat('wood', color) : mat('matte', color));

const wardrobe: Model = ({ w, d, h, color }) => (
  <>
    <Box at={[0, 0.04, -0.02]} size={[w - 0.04, 0.08, d - 0.08]} mat={mat('matte', DARK)} />
    <Box at={[0, h / 2 + 0.04, -0.012]} size={[w, h - 0.08, d - 0.025]} mat={board(color)} />
    <Fronts w={w - 0.01} h={h - 0.1} y={h / 2 + 0.04} z={d / 2 - 0.012} n={Math.max(2, Math.round(w / 0.48))} m={board(color)} />
  </>
);
const nightstand: Model = ({ w, d, h, color }) => (
  <>
    <Legs w={w} d={d} h={0.14} mat={board(color)} />
    <Box at={[0, 0.14 + (h - 0.14) / 2, -0.012]} size={[w, h - 0.14, d - 0.024]} mat={board(color)} r={0.01} />
    {[0, 1].map(i => <Fronts key={i} w={w - 0.02} h={(h - 0.17) / 2} y={0.155 + (h - 0.17) / 2 * (i + 0.5)} z={d / 2 - 0.012} n={1} m={board(color)} handle="h" />)}
    <Tube at={[0, h + 0.012, 0]} r={0.065} h={0.024} mat={mat('gold')} />
    <Tube at={[0, h + 0.13, 0]} r={0.009} h={0.22} mat={mat('gold')} />
    <Tube at={[0, h + 0.3, 0]} r={0.08} r2={0.12} h={0.17} mat={mat('glow', '#f3d3a4')} cast={false} />
  </>
);
const vanity: Model = ({ w, d, h, color }) => (
  <>
    <Legs w={w} d={d} h={h - 0.13} mat={board(color)} />
    <Box at={[0, h - 0.075, 0]} size={[w, 0.15, d]} mat={board(color)} r={0.012} />
    <Fronts w={w - 0.03} h={0.12} y={h - 0.078} z={d / 2} n={2} m={board(color)} handle="h" />
    <Tube at={[0, h + 0.36, -d / 2 + 0.05]} r={0.32} h={0.02} turn={[Math.PI / 2, 0, 0]} mat={mat('gold')} sides={56} />
    <Tube at={[0, h + 0.36, -d / 2 + 0.062]} r={0.305} h={0.01} turn={[Math.PI / 2, 0, 0]} mat={mat('mirror')} sides={56} />
    <Vase at={[-w * 0.36, h, 0]} s={0.7} /><Tube at={[w * 0.3, h + 0.04, 0.03]} r={0.022} h={0.08} mat={mat('glass')} /><Tube at={[w * 0.37, h + 0.03, 0.06]} r={0.02} h={0.06} mat={mat('gold')} />
  </>
);
const sofa: Model = ({ w, d, h, color }) => {
  const m = color === '#7c4a2d' ? mat('leather', color) : mat('fabric', color), arm = 0.17, inner = w - arm * 2, seats = Math.max(2, Math.round(inner / 0.75)), each = inner / seats;
  return (
    <>
      <Legs w={w} d={d} h={0.12} size={0.05} inset={0.09} mat={mat('wood', '#5a4030')} />
      <Box at={[0, 0.22, 0]} size={[w - 0.02, 0.2, d - 0.04]} mat={m} r={0.04} />
      <Box at={[0, 0.12 + (h - 0.16) / 2, -d / 2 + 0.11]} size={[w - 0.02, h - 0.16, 0.2]} mat={m} r={0.07} />
      {[-1, 1].map(s => <Box key={s} at={[s * (w / 2 - arm / 2), 0.36, 0]} size={[arm, 0.5, d]} mat={m} r={0.065} />)}
      {range(seats).map(i => {
        const x = -inner / 2 + each * (i + 0.5);
        return <group key={i}>
          <Box at={[x, 0.39, 0.09]} size={[each - 0.008, 0.18, d - 0.24]} mat={m} r={0.055} />
          <Box at={[x, 0.63, -d / 2 + 0.27]} size={[each - 0.015, 0.42, 0.18]} turn={[-0.16, 0, 0]} mat={m} r={0.075} />
        </group>;
      })}
      <Box at={[-inner / 2 + 0.2, 0.62, 0.02]} size={[0.42, 0.4, 0.13]} turn={[-0.35, 0.35, 0.1]} mat={mat('fabric', '#c98f5f')} r={0.06} />
      <Box at={[inner / 2 - 0.2, 0.62, 0.02]} size={[0.42, 0.4, 0.13]} turn={[-0.35, -0.3, -0.08]} mat={mat('fabric', CREAM)} r={0.06} />
    </>
  );
};
const platform: Model = ({ w, d, h, color }) => (
  <>
    {[-1, 1].flatMap(x => [-1, 1].map(z => <Lathe key={`${x}${z}`} at={[x * (w / 2 - 0.13), 0, z * (d / 2 - 0.13)]} mat={mat('wood', color)} outline={[[0, 0], [0.09, 0], [0.1, 0.04], [0.06, 0.12], [0.08, 0.24], [0.11, h - 0.1]]} />))}
    <Box at={[0, h - 0.13, 0]} size={[w - 0.08, 0.12, d - 0.08]} mat={mat('wood', color)} r={0.02} />
    <Box at={[0, h - 0.035, 0]} size={[w, 0.07, d]} mat={mat('gloss', color)} r={0.016} />
    <Box at={[0, h + 0.12, -0.1]} size={[0.6, 0.04, 0.42]} mat={mat('wood', color)} r={0.01} />
    <group position={[0, h, -0.1]}><Legs w={0.6} d={0.42} h={0.11} size={0.05} mat={mat('wood', color)} /></group>
    <Lathe at={[0, h + 0.14, -0.1]} mat={mat('gloss', '#efe9dc')} outline={[[0, 0], [0.045, 0], [0.07, 0.04], [0.05, 0.09], [0.015, 0.1], [0.012, 0.12], [0, 0.125]]} />
    {[-1, 1].map(s => <Box key={s} at={[s * 0.62, h + 0.05, 0.05]} size={[0.5, 0.09, 0.5]} mat={mat('fabric', '#9a3f33')} r={0.04} />)}
  </>
);
const coffeeTable: Model = ({ w, d, h, color }) => (
  <>
    <Legs w={w} d={d} h={h - 0.03} size={0.045} inset={0.06} mat={woody(color) ? mat('wood', color) : mat('metal', DARK)} />
    <Box at={[0, h - 0.018, 0]} size={[w, 0.036, d]} mat={woody(color) ? mat('wood', color) : mat('stone', color)} r={0.012} />
    <Box at={[0, 0.14, 0]} size={[w - 0.14, 0.02, d - 0.14]} mat={board(color)} />
    <Box at={[-w * 0.22, h + 0.015, 0.02]} size={[0.26, 0.03, 0.19]} turn={[0, 0.2, 0]} mat={mat('matte', '#486070')} />
    <Box at={[-w * 0.22, h + 0.042, 0.02]} size={[0.23, 0.024, 0.17]} turn={[0, -0.05, 0]} mat={mat('matte', '#d8c7ad')} />
    <Vase at={[w * 0.25, h, -0.03]} s={0.85} color="#8c9a92" />
  </>
);
const tvStand: Model = ({ w, d, h, color }) => {
  const tv = Math.min(w * 0.82, 1.45);
  return (
    <>
      <Legs w={w} d={d} h={0.12} inset={0.08} mat={mat('metal', DARK)} />
      <Box at={[0, 0.12 + (h - 0.12) / 2, -0.012]} size={[w, h - 0.12, d - 0.024]} mat={board(color)} r={0.006} />
      <Fronts w={w - 0.03} h={h - 0.15} y={0.12 + (h - 0.12) / 2} z={d / 2 - 0.012} n={Math.round(w / 0.45)} m={board(color)} handle="none" />
      <Box at={[0, h + 0.012, -0.03]} size={[0.5, 0.02, 0.2]} mat={mat('metal', DARK)} />
      <Box at={[0, h + 0.07, -0.05]} size={[0.08, 0.12, 0.03]} mat={mat('metal', DARK)} />
      <Box at={[0, h + 0.1 + tv * 0.283, -0.04]} size={[tv, tv * 0.566, 0.035]} mat={mat('matte', '#111214')} r={0.008} />
      <Box at={[0, h + 0.1 + tv * 0.283, -0.0215]} size={[tv - 0.014, tv * 0.566 - 0.014, 0.004]} mat={mat('screen')} r={0} />
      <Vase at={[w / 2 - 0.1, h, 0]} s={1.1} color="#b98463" />
    </>
  );
};
const teaCabinet: Model = ({ w, d, h, color }) => {
  const m = mat('gloss', color), side = w * 0.27;
  return (
    <>
      <Legs w={w} d={d} h={0.16} size={0.08} mat={m} />
      <Box at={[0, 0.2, 0]} size={[w, 0.09, d]} mat={m} r={0.012} />
      {[-1, 1].map(s => <group key={s}>
        <Box at={[s * (w - side) / 2, h / 2 + 0.1, -0.01]} size={[side, h - 0.22, d - 0.03]} mat={m} />
        <Box at={[s * (w - side) / 2, h / 2 + 0.1, d / 2 - 0.015]} size={[side - 0.08, h - 0.36, 0.02]} mat={mat('wood', color)} r={0.012} />
        <Ball at={[s * (w - side) / 2, h / 2 + 0.1, d / 2]} scale={[0.09, 0.13, 0.008]} mat={mat('mirror')} />
      </group>)}
      <Box at={[0, h / 2 + 0.1, -d / 2 + 0.03]} size={[w - side * 2, h - 0.22, 0.03]} mat={m} />
      {[0.42, 0.72].map(t => <Box key={t} at={[0, h * t, 0]} size={[w - side * 2, 0.025, d - 0.06]} mat={m} />)}
      {[-0.2, 0, 0.2].map(x => <Vase key={x} at={[x, h * 0.42 + 0.012, 0]} s={0.95} color={x ? '#e8e4da' : '#446a86'} />)}
      <Box at={[0, h - 0.015, 0]} size={[w + 0.03, 0.045, d + 0.02]} mat={m} r={0.014} />
    </>
  );
};
const rug: Model = ({ w, d, color }) => (
  <>
    <Box at={[0, 0.007, 0]} size={[w, 0.014, d]} mat={mat('fabric', color)} r={0.006} cast={false} />
    {[0.1, 0.16].map(i => [-1, 1].map(s => <group key={`${i}${s}`}>
      <Box at={[0, 0.0145, s * (d / 2 - i)]} size={[w - i * 2, 0.002, 0.018]} mat={mat('fabric', '#8d7a63')} r={0} cast={false} />
      <Box at={[s * (w / 2 - i), 0.0145, 0]} size={[0.018, 0.002, d - i * 2]} mat={mat('fabric', '#8d7a63')} r={0} cast={false} />
    </group>))}
  </>
);
const kitchen: Model = ({ w, d, color }) => {
  const m = board(color), n = Math.round(w / 0.55), steel = mat('metal', STEEL);
  return (
    <>
      <Box at={[0, 0.05, -0.03]} size={[w, 0.1, d - 0.08]} mat={mat('matte', DARK)} />
      <Box at={[0, 0.46, -0.012]} size={[w, 0.74, d - 0.03]} mat={m} />
      <Fronts w={w - 0.01} h={0.72} y={0.46} z={d / 2 - 0.018} n={n} m={m} />
      <Box at={[0, 0.85, 0.005]} size={[w, 0.04, d + 0.01]} mat={mat('stone', '#e9e6e1')} r={0.006} />
      <Box at={[0, 1.17, -d / 2 + 0.01]} size={[w, 0.6, 0.015]} mat={mat('gloss', '#e4e6e2')} r={0} />
      <Box at={[-w * 0.3, 0.866, 0.02]} size={[0.58, 0.012, 0.42]} mat={mat('screen')} />
      {[-0.14, 0.14].map(x => <Tube key={x} at={[-w * 0.3 + x, 0.8735, 0.02]} r={0.09} h={0.002} mat={mat('matte', '#3b3e42')} />)}
      <Lathe at={[-w * 0.3 - 0.14, 0.875, 0.02]} mat={steel} outline={[[0, 0], [0.09, 0], [0.095, 0.1], [0.1, 0.105], [0.06, 0.125], [0.012, 0.13], [0.012, 0.15], [0, 0.15]]} />
      <Box at={[w * 0.18, 0.864, 0.03]} size={[0.6, 0.014, 0.42]} mat={steel} r={0.006} /><Box at={[w * 0.18, 0.872, 0.03]} size={[0.52, 0.002, 0.34]} mat={mat('matte', '#4b4f52')} r={0} />
      <Tap at={[w * 0.18, 0.87, -0.2]} s={1.2} />
      <Box at={[w * 0.06, 1.83, -d / 2 + 0.17]} size={[w * 0.88, 0.72, 0.33]} mat={m} />
      <Fronts w={w * 0.88 - 0.01} h={0.71} y={1.83} z={-d / 2 + 0.345} n={Math.max(2, n - 1)} m={m} handle="none" />
      <Box at={[w * 0.06, 1.462, -d / 2 + 0.28]} size={[w * 0.82, 0.008, 0.02]} mat={mat('glow', '#ffe2b8')} cast={false} />
      <Vase at={[w * 0.43, 0.87, 0]} s={0.9} color="#cfa27a" />
    </>
  );
};
const fridge: Model = ({ w, d, h, color }) => (
  <>
    <Box at={[0, h / 2, -0.03]} size={[w, h, d - 0.06]} mat={mat('matte', '#55595c')} r={0.01} />
    {[-1, 1].map(s => <group key={s}>
      <Box at={[s * w / 4, h * 0.67, d / 2 - 0.035]} size={[w / 2 - 0.004, h * 0.65, 0.06]} mat={mat('metal', color)} r={0.012} />
      <Box at={[s * w / 4, h * 0.17, d / 2 - 0.035]} size={[w / 2 - 0.004, h * 0.33, 0.06]} mat={mat('metal', color)} r={0.012} />
      <Box at={[s * 0.03, h * 0.62, d / 2 + 0.008]} size={[0.016, h * 0.4, 0.022]} mat={mat('metal', '#8f9396')} r={0.006} />
    </group>)}
  </>
);
const diningTable: Model = ({ w, d, h, color }) => (
  <>
    <Legs w={w} d={d} h={h - 0.04} size={0.065} inset={0.08} mat={woody(color) ? mat('wood', color) : mat('metal', DARK)} />
    <Box at={[0, h - 0.02, 0]} size={[w, 0.04, d]} mat={woody(color) ? mat('wood', color) : mat('stone', color)} r={0.014} />
    <Lathe at={[0, h, 0]} mat={mat('gloss', '#e9e4da')} outline={[[0, 0], [0.06, 0], [0.13, 0.05], [0.16, 0.09], [0.15, 0.088], [0.06, 0.02], [0, 0.015]]} />
    {range(5).map(i => <Ball key={i} at={[Math.cos(i * 1.26) * 0.06, h + 0.07 + (i % 2) * 0.02, Math.sin(i * 1.26) * 0.06]} scale={[0.036, 0.034, 0.036]} mat={mat('gloss', i % 2 ? '#c4552d' : '#d99a2b')} />)}
  </>
);
const chair: Model = ({ w, d, h, color }) => {
  const frame = mat('wood', woody(color) ? color : '#6b4c36'), pad = woody(color) ? mat('fabric', CREAM) : mat('fabric', color);
  return (
    <>
      <Legs w={w} d={d} h={0.43} size={0.036} mat={frame} />
      <Box at={[0, 0.435, 0]} size={[w, 0.03, d]} mat={frame} r={0.012} /><Box at={[0, 0.47, 0.01]} size={[w - 0.03, 0.055, d - 0.05]} mat={pad} r={0.026} />
      {[-1, 1].map(s => <Tube key={s} at={[s * (w / 2 - 0.035), (0.44 + h) / 2, -d / 2 + 0.03]} r={0.016} h={h - 0.44} mat={frame} turn={[-0.07, 0, 0]} />)}
      <Box at={[0, h - 0.13, -d / 2 + 0.02]} size={[w - 0.03, 0.24, 0.045]} turn={[-0.07, 0, 0]} mat={woody(color) ? frame : pad} r={0.02} />
    </>
  );
};
const toilet: Model = ({ w, d, h }) => {
  const m = mat('gloss', '#fafafa');
  return (
    <>
      <Box at={[0, h / 2, -d / 2 + 0.1]} size={[w * 0.94, h, 0.19]} mat={m} r={0.035} />
      <Tube at={[0, h + 0.004, -d / 2 + 0.1]} r={0.03} h={0.012} mat={mat('metal', STEEL)} />
      <mesh position={[0, 0.2, d * 0.1]} scale={[1, 1, 1.35]} castShadow receiveShadow material={m}><cylinderGeometry args={[w * 0.46, w * 0.3, 0.38, 40]} /></mesh>
      <mesh position={[0, 0.405, d * 0.1]} scale={[1, 1, 1.35]} castShadow receiveShadow material={m}><cylinderGeometry args={[w * 0.475, w * 0.475, 0.035, 40]} /></mesh>
    </>
  );
};
const washbasin: Model = ({ w, d, h, color }) => (
  <>
    <Box at={[0, h / 2 + 0.1, -0.01]} size={[w, h - 0.25, d - 0.03]} mat={board(color)} r={0.006} />
    <Fronts w={w - 0.01} h={h - 0.28} y={h / 2 + 0.1} z={d / 2 - 0.018} n={2} m={board(color)} />
    <Box at={[0, h - 0.01, 0]} size={[w + 0.01, 0.03, d]} mat={mat('stone', '#f3f1ee')} />
    <Lathe at={[0, h + 0.005, 0.02]} mat={mat('gloss', '#ffffff')} outline={[[0, 0.02], [0.08, 0.025], [0.165, 0.11], [0.175, 0.11], [0.1, 0], [0, 0]]} />
    <Tap at={[0, h, -d / 2 + 0.06]} />
    <Box at={[0, h + 0.65, -d / 2 + 0.02]} size={[w * 0.95, 0.75, 0.02]} mat={mat('glow', '#fff3e0')} r={0.02} cast={false} />
    <Box at={[0, h + 0.65, -d / 2 + 0.036]} size={[w * 0.95 - 0.03, 0.72, 0.012]} mat={mat('mirror')} r={0} />
  </>
);
const shower: Model = ({ w, d, h }) => {
  const steel = mat('metal', STEEL);
  return (
    <>
      <Box at={[0, 0.03, 0]} size={[w, 0.06, d]} mat={mat('gloss', '#f7f7f5')} r={0.015} />
      <Box at={[0, h / 2 + 0.05, d / 2 - 0.01]} size={[w, h - 0.1, 0.01]} mat={mat('glass')} r={0} cast={false} />
      <Box at={[w / 2 - 0.01, h / 2 + 0.05, 0]} size={[0.01, h - 0.1, d]} mat={mat('glass')} r={0} cast={false} />
      <Box at={[0, h - 0.0, d / 2 - 0.01]} size={[w, 0.03, 0.025]} mat={steel} /><Box at={[w / 2 - 0.01, h, 0]} size={[0.025, 0.03, d]} mat={steel} />
      <Tube at={[-w / 2 + 0.07, h * 0.62, -d / 2 + 0.08]} r={0.012} h={1.15} mat={steel} />
      <Tube at={[-w / 2 + 0.2, h * 0.9, -d / 2 + 0.2]} r={0.11} h={0.015} mat={steel} />
      <Tube at={[-w / 2 + 0.135, h * 0.91, -d / 2 + 0.14]} r={0.01} h={0.2} turn={[Math.PI / 2, 0, -Math.PI / 4]} mat={steel} />
    </>
  );
};
const washer: Model = ({ w, d, h, color }) => (
  <>
    <Box at={[0, h / 2, 0]} size={[w, h, d - 0.03]} mat={mat('gloss', color)} r={0.014} />
    <Tube at={[0, h * 0.44, d / 2 - 0.01]} r={w * 0.34} h={0.035} turn={[Math.PI / 2, 0, 0]} mat={mat('metal', '#8f9396')} sides={48} />
    <Tube at={[0, h * 0.44, d / 2 + 0.004]} r={w * 0.27} h={0.02} turn={[Math.PI / 2, 0, 0]} mat={mat('screen')} sides={48} />
    <Box at={[w * 0.12, h - 0.075, d / 2 - 0.014]} size={[w * 0.4, 0.06, 0.008]} mat={mat('screen')} />
    <Tube at={[-w * 0.3, h - 0.075, d / 2 - 0.004]} r={0.028} h={0.03} turn={[Math.PI / 2, 0, 0]} mat={mat('metal', STEEL)} />
  </>
);
const altar: Model = ({ w, d, h, color }) => {
  const m = mat('gloss', color);
  return (
    <>
      {[-1, 1].flatMap(x => [-1, 1].map(z => <Box key={`${x}${z}`} at={[x * (w / 2 - 0.09), h / 2 - 0.03, z * (d / 2 - 0.07)]} size={[0.08, h - 0.06, 0.08]} mat={m} r={0.012} />))}
      <Box at={[0, h - 0.13, 0]} size={[w - 0.1, 0.16, d - 0.07]} mat={mat('wood', color)} r={0.01} />
      {[-0.3, 0, 0.3].map(t => <Ball key={t} at={[w * t, h - 0.13, d / 2 - 0.035]} scale={[0.16, 0.05, 0.01]} mat={mat('gold')} />)}
      <Box at={[0, h - 0.025, 0]} size={[w, 0.05, d]} mat={m} r={0.014} />
      <Lathe at={[0, h, 0.02]} mat={mat('gloss', '#3e6485')} outline={[[0, 0], [0.06, 0], [0.065, 0.02], [0.1, 0.08], [0.095, 0.14], [0.105, 0.15], [0.09, 0.145], [0, 0.13]]} />
      {[-0.018, 0, 0.018].map(x => <Tube key={x} at={[x, h + 0.23, 0.02]} r={0.0025} h={0.2} mat={mat('matte', '#a33b2b')} />)}
      {[-1, 1].map(s => <group key={s}>
        <Lathe at={[s * 0.3, h, 0]} mat={mat('gold')} outline={[[0, 0], [0.055, 0], [0.05, 0.02], [0.015, 0.05], [0.015, 0.2], [0.045, 0.22], [0.045, 0.23], [0, 0.23]]} />
        <Tube at={[s * 0.3, h + 0.28, 0]} r={0.014} h={0.1} mat={mat('matte', '#b3392b')} /><Ball at={[s * 0.3, h + 0.35, 0]} scale={[0.009, 0.02, 0.009]} mat={mat('glow', '#ffb65c')} cast={false} />
        <Vase at={[s * w * 0.36, h, -0.03]} s={1.5} color="#e9e5dc" />
      </group>)}
    </>
  );
};
const desk: Model = ({ w, d, h, color }) => (
  <>
    <Box at={[0, h - 0.016, 0]} size={[w, 0.032, d]} mat={board(color)} r={0.006} />
    {[-1, 1].map(s => <group key={s}>
      {[-1, 1].map(z => <Box key={z} at={[s * (w / 2 - 0.03), h / 2 - 0.016, z * (d / 2 - 0.05)]} size={[0.035, h - 0.032, 0.035]} mat={mat('metal', DARK)} />)}
      <Box at={[s * (w / 2 - 0.03), 0.02, 0]} size={[0.035, 0.035, d - 0.08]} mat={mat('metal', DARK)} />
    </group>)}
    <Box at={[0, h + 0.33, -d / 2 + 0.13]} size={[0.62, 0.36, 0.022]} mat={mat('screen')} r={0.008} />
    <Box at={[0, h + 0.09, -d / 2 + 0.12]} size={[0.04, 0.18, 0.02]} mat={mat('metal', STEEL)} /><Box at={[0, h + 0.005, -d / 2 + 0.13]} size={[0.22, 0.01, 0.16]} mat={mat('metal', STEEL)} />
    <Box at={[0, h + 0.008, 0.08]} size={[0.42, 0.016, 0.13]} mat={mat('matte', '#dcdcda')} r={0.005} /><Ball at={[0.3, h + 0.012, 0.08]} scale={[0.03, 0.016, 0.05]} mat={mat('matte', '#dcdcda')} />
    <Tube at={[-w / 2 + 0.16, h + 0.045, 0]} r={0.038} h={0.09} mat={mat('gloss', '#8c5a41')} />
  </>
);
const bookshelf: Model = ({ w, d, h, color }) => {
  const shelves = 5, gap = (h - 0.05) / shelves, tones = ['#7d3b34', '#d9cdb7', '#3d5568', '#8a8f78', '#c58b4b', '#2f3336', '#b9a99a'];
  return (
    <>
      {[-1, 1].map(s => <Box key={s} at={[s * (w / 2 - 0.011), h / 2, 0]} size={[0.022, h, d]} mat={board(color)} />)}
      <Box at={[0, h / 2, -d / 2 + 0.005]} size={[w - 0.02, h, 0.008]} mat={board(color)} />
      {range(shelves + 1).map(i => <Box key={i} at={[0, 0.03 + i * gap - (i === shelves ? 0.005 : 0), 0]} size={[w - 0.044, 0.022, d]} mat={board(color)} />)}
      {range(shelves).flatMap(s => {
        const count = Math.floor((w - 0.1) * (0.45 + wobble(s) * 0.4) / 0.036);
        return range(count).map(i => {
          const bh = gap * (0.55 + wobble(s * 31 + i) * 0.25);
          return <Box key={`${s}-${i}`} at={[(s % 2 ? -1 : 1) * (-w / 2 + 0.05 + i * 0.036), 0.041 + s * gap + bh / 2, -0.02]} size={[0.031, bh, d * 0.68]} mat={mat('matte', tones[Math.floor(wobble(s * 17 + i * 3) * tones.length)]!)} r={0.002} />;
        });
      })}
      <Vase at={[w * 0.28, 0.041 + gap * 2, 0]} s={1} color="#9aa79d" />
    </>
  );
};
const plant: Model = ({ w, h, color }) => {
  const pot = Math.min(w * 0.4, 0.2);
  return (
    <>
      <Lathe at={[0, 0, 0]} mat={mat('matte', color)} outline={[[0, 0], [pot * 0.72, 0], [pot, 0.34], [pot * 0.92, 0.34], [pot * 0.88, 0.3], [0, 0.3]]} />
      <Tube at={[0, 0.305, 0]} r={pot * 0.88} h={0.01} mat={mat('matte', '#3a2a1f')} />
      <Tube at={[0, 0.3 + (h - 0.45) / 2, 0]} r={0.011} r2={0.018} h={h - 0.45} mat={mat('wood', '#6d553c')} />
      {range(26).map(i => {
        const a = i * 2.4, t = i / 26, y = 0.55 + t * (h - 0.62), reach = 0.2 - t * 0.09, len = 0.15 - t * 0.03;
        return <group key={i} position={[0, y, 0]} rotation={[0, a, 0]}>
          <Tube at={[0, 0.02, reach / 2]} r={0.003} h={reach} turn={[1.25, 0, 0]} mat={mat('matte', '#5a7040')} />
          <Ball at={[0, 0.045 + wobble(i) * 0.03, reach + len * 0.45]} scale={[len * 0.62, 0.005, len]} turn={[0.25 + wobble(i + 9) * 0.5, 0, (wobble(i + 5) - 0.5) * 0.5]} mat={mat('leaf', ['#3f6b3a', '#355d35', '#4f7d45'][i % 3])} />
        </group>;
      })}
    </>
  );
};
const block: Model = ({ w, d, h, color }) => <Box at={[0, h / 2, 0]} size={[w, h, d]} mat={board(color)} r={0.01} />;

const MODELS: Record<string, Model> = {
  giuong18: bed(2), giuong12: bed(1), tuao: wardrobe, tabdau: nightstand, trangdiem: vanity, sofa, sapgu: platform, bantra: coffeeTable, ketv: tvStand,
  tuche: teaCabinet, tham: rug, bepdai: kitchen, tulanh: fridge, banan: diningTable, ghe: chair, boncau: toilet, lavabo: washbasin, tamdung: shower,
  maygiat: washer, bantho: altar, banlv: desk, kesach: bookshelf, cay: plant,
};
MODELS.ghebanh = MODELS.sofa!;
export const modelOf = (kind: string | undefined): Model => (kind && MODELS[kind]) || block;
