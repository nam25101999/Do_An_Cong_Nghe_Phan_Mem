// Vật liệu và vân bề mặt vẽ bằng canvas, dùng chung giữa mọi vật thể để không tạo lại nhiều lần.
import * as THREE from 'three';
import type { FloorType } from '../editor/model/types';

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tính độ nghiêng bề mặt từ độ sáng của ảnh, cho khe gạch, thớ gỗ, sợi vải nổi khối sắc nét.
function normalOf(source: THREE.CanvasTexture, strength: number): THREE.CanvasTexture {
  const canvas = source.image as HTMLCanvasElement, size = canvas.width, src = canvas.getContext('2d')!.getImageData(0, 0, size, size).data;
  const lum = new Float32Array(size * size);
  for (let i = 0; i < lum.length; i++) lum[i] = (src[i * 4]! * 0.3 + src[i * 4 + 1]! * 0.59 + src[i * 4 + 2]! * 0.11) / 255;
  const target = document.createElement('canvas');
  target.width = target.height = size;
  const ctx = target.getContext('2d')!, out = ctx.createImageData(size, size);
  const at = (x: number, y: number) => lum[((y + size) % size) * size + (x + size) % size]!;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, len = Math.hypot(dx, dy, 1);
    out.data.set([(dx / len * 0.5 + 0.5) * 255, (dy / len * 0.5 + 0.5) * 255, (0.5 / len + 0.5) * 255, 255], (y * size + x) * 4);
  }
  ctx.putImageData(out, 0, 0);
  const texture = new THREE.CanvasTexture(target);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
}

type Draw = (ctx: CanvasRenderingContext2D, size: number, rnd: () => number) => void;
function paint(size: number, draw: Draw, srgb = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!, size, random(7));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Thớ gỗ chạy dọc theo chiều đứng của ảnh.
function grain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rnd: () => number, strength = 1) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = 0; i < w * 0.9; i++) {
    const x0 = x + rnd() * w, sway = 1 + rnd() * 5, phase = rnd() * 6, dark = rnd() > 0.25;
    ctx.strokeStyle = `rgba(${dark ? '50,28,12' : '255,240,215'},${(0.03 + rnd() * 0.1) * strength})`;
    ctx.lineWidth = 0.5 + rnd() * 1.8;
    ctx.beginPath();
    for (let t = 0; t <= 8; t++) ctx.lineTo(x0 + Math.sin(phase + t * 0.7) * sway, y + h * t / 8);
    ctx.stroke();
  }
  ctx.restore();
}
const speckle = (amount: number, base: number): Draw => (ctx, size, rnd) => {
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = base + (rnd() - 0.5) * amount;
    image.data.set([v, v, v, 255], i);
  }
  ctx.putImageData(image, 0, 0);
};
const weave: Draw = (ctx, size, rnd) => {
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const thread = ((x >> 2) + (y >> 2)) % 2 ? Math.sin((x % 4) * 0.8) : Math.sin((y % 4) * 0.8);
    const v = 205 + thread * 28 + (rnd() - 0.5) * 34;
    image.data.set([v, v, v, 255], (y * size + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
};
const planks = (base: string): Draw => (ctx, size, rnd) => {
  const columns = 12, w = size / columns;
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let c = 0; c < columns; c++) {
    const joint = rnd() * size;
    for (const [y, h] of [[joint - size, size], [joint, size]] as const) {
      const tone = rnd() - 0.5;
      ctx.fillStyle = tone > 0 ? `rgba(255,235,205,${tone * 0.35})` : `rgba(45,22,8,${-tone * 0.4})`;
      ctx.fillRect(c * w, y, w, h);
      grain(ctx, c * w, y, w, h, rnd);
      ctx.fillStyle = 'rgba(25,12,5,.55)';
      ctx.fillRect(c * w, y, w, 1.6);
    }
    ctx.fillRect(c * w, 0, 1.6, size);
  }
};
function vein(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rnd: () => number) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = 0; i < 9; i++) {
    let px = x + rnd() * w, py = y - 10, angle = 0.6 + rnd() * 0.9;
    ctx.strokeStyle = `rgba(110,112,120,${0.08 + rnd() * 0.25})`;
    ctx.lineWidth = 0.6 + rnd() * rnd() * 7;
    ctx.beginPath(); ctx.moveTo(px, py);
    while (py < y + h + 10) { angle += (rnd() - 0.5) * 0.5; px += Math.cos(angle) * 14; py += Math.abs(Math.sin(angle)) * 14 + 2; ctx.lineTo(px, py); }
    ctx.stroke();
  }
  ctx.restore();
}
// Bốn viên gạch trên một ảnh.
const tiles = (base: string, veined: boolean): Draw => (ctx, size, rnd) => {
  const half = size / 2;
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (const x of [0, half]) for (const y of [0, half]) {
    ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.035})`; ctx.fillRect(x, y, half, half);
    if (veined) vein(ctx, x, y, half, half, rnd);
  }
  ctx.fillStyle = 'rgba(95,92,88,.55)';
  for (const v of [0, half]) { ctx.fillRect(v, 0, 2.5, size); ctx.fillRect(0, v, size, 2.5); }
};
const terrazzo: Draw = (ctx, size, rnd) => {
  ctx.fillStyle = '#e8e4dc'; ctx.fillRect(0, 0, size, size);
  const chips = ['#b98a6b', '#8c8f8d', '#4f5a5c', '#d9c7a8', '#a7b0a5', '#ffffff'];
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * size, y = rnd() * size, r = 2 + rnd() * rnd() * 13, n = 4 + Math.floor(rnd() * 3), turn = rnd() * 6;
    ctx.fillStyle = chips[Math.floor(rnd() * chips.length)]!;
    ctx.beginPath();
    for (let k = 0; k < n; k++) { const a = turn + k / n * 6.283, d = r * (0.6 + rnd() * 0.5); ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.fill();
  }
};

const cache = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

const woodGrain = () => once('grain', () => paint(1024, (ctx, s, rnd) => { ctx.fillStyle = '#f3ece4'; ctx.fillRect(0, 0, s, s); grain(ctx, 0, 0, s, s, rnd, 1.5); }));
const fabricMap = () => once('fabric', () => paint(512, weave));
const woodNormal = () => once('grain-n', () => normalOf(woodGrain(), 1.1));
const fabricNormal = () => once('fabric-n', () => normalOf(fabricMap(), 1.6));
const plaster = () => once('plaster', () => paint(512, (ctx, s, rnd) => {
  speckle(46, 128)(ctx, s, rnd);
  // Làm mờ nhẹ để ra mặt sơn lăn thay vì hạt cát.
  ctx.filter = 'blur(1.6px)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.filter = 'none';
}, false));
const plasterNormal = () => once('plaster-n', () => normalOf(plaster(), 1.5));

// metres: cạnh ngoài đời thật mà một ảnh vân phủ lên.
const FLOOR_LOOK: Record<FloorType, { metres: number; rough: number; relief: number; coat: number; draw: Draw }> = {
  oak: { metres: 2, rough: 0.46, relief: 1.1, coat: 0.12, draw: planks('#b98d5f') },
  walnut: { metres: 2, rough: 0.42, relief: 1.1, coat: 0.15, draw: planks('#6e4a31') },
  tile: { metres: 1.2, rough: 0.16, relief: 1.2, coat: 0.5, draw: tiles('#eceae5', false) },
  graytile: { metres: 1.2, rough: 0.36, relief: 1.2, coat: 0, draw: tiles('#a9aaa8', false) },
  marble: { metres: 1.6, rough: 0.1, relief: 0.35, coat: 0.6, draw: tiles('#f1efec', true) },
  terrazzo: { metres: 1.5, rough: 0.24, relief: 0.15, coat: 0.3, draw: terrazzo },
};
export const floorMaterial = (type: FloorType) => once(`floor-${type}`, () => {
  const look = FLOOR_LOOK[type], map = paint(2048, look.draw);
  return new THREE.MeshPhysicalMaterial({ map, roughness: look.rough, normalMap: normalOf(map, look.relief), clearcoat: look.coat, clearcoatRoughness: 0.12 });
});
export const floorScale = (type: FloorType) => FLOOR_LOOK[type].metres;

export type Finish = 'wood' | 'fabric' | 'leather' | 'metal' | 'gold' | 'gloss' | 'matte' | 'stone' | 'glass' | 'mirror' | 'leaf' | 'screen' | 'glow' | 'wall' | 'satin' | 'curtain';
export function material(finish: Finish, color = '#ffffff'): THREE.MeshStandardMaterial {
  return once(`${finish}|${color}`, () => {
    switch (finish) {
      case 'wood': return new THREE.MeshStandardMaterial({ color, map: woodGrain(), roughness: 0.5, normalMap: woodNormal() });
      case 'fabric': return new THREE.MeshPhysicalMaterial({ color, map: fabricMap(), normalMap: fabricNormal(), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.95, sheen: 0.4, sheenRoughness: 0.6 });
      case 'leather': return new THREE.MeshPhysicalMaterial({ color, roughness: 0.48, normalMap: plasterNormal(), clearcoat: 0.12, clearcoatRoughness: 0.5 });
      case 'metal': return new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: 0.32 });
      case 'gold': return new THREE.MeshStandardMaterial({ color: '#c79a4b', metalness: 0.95, roughness: 0.28 });
      case 'gloss': return new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.08 });
      case 'stone': return new THREE.MeshPhysicalMaterial({ color, map: once('stone', () => paint(512, (ctx, s, rnd) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, s, s); vein(ctx, 0, 0, s, s, rnd); })), roughness: 0.2, clearcoat: 0.4 });
      case 'glass': return new THREE.MeshPhysicalMaterial({ color: '#dcebec', transparent: true, opacity: 0.18, roughness: 0.03, metalness: 0, depthWrite: false });
      case 'mirror': return new THREE.MeshStandardMaterial({ color: '#dfe6e8', metalness: 1, roughness: 0.04 });
      case 'leaf': return new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide });
      case 'screen': return new THREE.MeshPhysicalMaterial({ color: '#0b0d10', roughness: 0.12, clearcoat: 1 });
      case 'glow': return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2 });
      case 'wall': return new THREE.MeshStandardMaterial({ color, roughness: 0.9, normalMap: plasterNormal(), normalScale: new THREE.Vector2(0.35, 0.35) });
      case 'satin': return new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.3 });
      case 'curtain': return new THREE.MeshStandardMaterial({ color, map: fabricMap(), normalMap: fabricNormal(), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.95, side: THREE.DoubleSide });
      default: return new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    }
  });
}
export const cached = once;

export const grassMaterial = () => once('grass', () => {
  const map = paint(1024, (ctx, s, rnd) => {
    ctx.fillStyle = '#4f7338'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 26000; i++) {
      const x = rnd() * s, y = rnd() * s, a = rnd() * 6.283, len = 5 + rnd() * 11;
      ctx.strokeStyle = `hsl(${92 + rnd() * 26} ${32 + rnd() * 22}% ${22 + rnd() * 26}%)`; ctx.lineWidth = 0.8 + rnd() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 1, normalMap: normalOf(map, 2) });
});
export const pavingMaterial = () => once('paving', () => {
  const map = paint(1024, (ctx, s, rnd) => { speckle(38, 176)(ctx, s, rnd); ctx.fillStyle = 'rgba(80,78,72,.6)'; for (const v of [0, s / 2]) { ctx.fillRect(v, 0, 5, s); ctx.fillRect(0, v, s, 5); } });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95, normalMap: normalOf(map, 1.4) });
});
// Bầu trời có mây nhẹ, chân trời sáng hơn đỉnh trời.
export const skyTexture = () => once('sky', () => paint(2048, (ctx, s, rnd) => {
  const g = ctx.createLinearGradient(0, 0, 0, s);
  for (const [t, c] of [[0, '#4f8fcb'], [0.3, '#86b7e0'], [0.47, '#d3e4ef'], [0.5, '#e9eff0'], [0.52, '#8c9a78'], [1, '#6d7d55']] as const) g.addColorStop(t, c);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 34; i++) {
    const x = rnd() * s, y = s * (0.2 + rnd() * 0.24), spread = 40 + rnd() * 130;
    for (let k = 0; k < 26; k++) {
      const r = 10 + rnd() * 34, px = x + (rnd() - 0.5) * spread * 2, py = y + (rnd() - 0.5) * spread * 0.28;
      const puff = ctx.createRadialGradient(px, py, 0, px, py, r);
      puff.addColorStop(0, 'rgba(255,255,255,.2)'); puff.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = puff; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
}));
