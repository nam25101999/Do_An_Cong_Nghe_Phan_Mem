'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

// Bộ não 3D dựng trực tiếp bằng WebGL2, không cần thư viện. Bề mặt là khối cầu được nắn thành hai bán cầu, tiểu não và thân não;
// rãnh nếp cuộn là đường đồng mức của nhiễu mượt, và chính các rãnh đó phát sáng.
const hash = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const row = (dy: number, dz: number) => l(hash(X, Y + dy, Z + dz), hash(X + 1, Y + dy, Z + dz), u);
  return l(l(row(0, 0), row(1, 0), v), l(row(0, 1), row(1, 1), v), w);
}
type Point = [x: number, y: number, z: number, groove: number];
const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const lobe = (side: number) => (x: number, y: number, z: number): Point => {
  const warp = noise(x * 2.2 + 9, y * 2.2, z * 2.2 + side * 5), g = Math.abs(Math.sin(Math.PI * (noise(x * 2.1 + side * 13, y * 2.1 + warp, z * 2.1) * 5.2 + warp * 1.6))), groove = smooth(0, 0.5, g), r = 0.93 + 0.085 * groove;
  const inner = x * side < 0 ? 0.5 : 1, low = y < 0 ? 0.74 - 0.12 * z : 1, front = z > 0 ? 1 - 0.16 * z * z : 1;
  return [side * 0.33 + x * r * 0.47 * inner * front, y * r * 0.72 * low + 0.12 - 0.08 * z * z, z * r * 1.02, groove];
};
const cerebellum = (x: number, y: number, z: number): Point => { const g = smooth(0, 0.7, Math.abs(Math.sin(y * 15 + x * x * 2))), r = 0.94 + 0.06 * g; return [x * r * 0.5, y * r * 0.27 - 0.47, z * r * 0.34 - 0.58, g]; };
const stem = (x: number, y: number, z: number): Point => [x * (0.15 + 0.03 * y), y * 0.4 - 0.66, z * 0.15 - 0.2 - 0.1 * y, 0.8];

function build() {
  const data: number[] = [], index: number[] = [];
  const add = (shape: (x: number, y: number, z: number) => Point, rows: number, cols: number) => {
    const base = data.length / 7, p: Point[] = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const v = (i / rows) * Math.PI, u = ((j % cols) / cols) * Math.PI * 2; p.push(shape(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u))); }
    const at = (i: number, j: number) => p[Math.min(rows, Math.max(0, i)) * (cols + 1) + ((j + cols) % cols)]!;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const a = at(i, j + 1), b = at(i, j - 1), c = at(i + 1, j), d = at(i - 1, j), e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, f = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const;
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const, len = Math.hypot(...n) || 1, q = at(i, j);
      data.push(q[0], q[1], q[2], n[0] / len, n[1] / len, n[2] / len, q[3]);
      if (i < rows && j < cols) { const k = base + i * (cols + 1) + j; index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
    }
  };
  add(lobe(1), 110, 170); add(lobe(-1), 110, 170); add(cerebellum, 60, 60); add(stem, 12, 24);
  return { data: new Float32Array(data), index: new Uint32Array(index) };
}
const VERTEX = `#version 300 es
in vec3 p; in vec3 n; in float g; uniform float yaw, pitch, ratio; out vec3 N, W, L; out float G;
void main(){ float c=cos(yaw), s=sin(yaw), a=cos(pitch), b=sin(pitch); mat3 m=mat3(1.,0.,0.,0.,a,b,0.,-b,a)*mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  W=m*p; N=m*n; L=p; G=g; float d=3.7-W.z; gl_Position=vec4(W.x*2.75/ratio,(W.y+.12)*2.75,(d-3.7)*.4*d,d); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec3 N, W, L; in float G; uniform float time; out vec4 color;
void main(){ vec3 n=normalize(N); vec3 v=normalize(vec3(0.,0.,3.7)-W); if(dot(n,v)<0.) n=-n;
  float key=max(dot(n,normalize(vec3(-.5,.8,.65))),0.), side=max(dot(n,normalize(vec3(.95,.05,.2))),0.), rim=pow(1.-max(dot(n,v),0.),2.6);
  float spec=pow(max(dot(reflect(-normalize(vec3(-.5,.8,.65)),n),v),0.),26.);
  vec3 violet=vec3(.545,.27,1.), blue=vec3(.262,.545,1.), cyan=vec3(.259,.85,1.);
  vec3 c=mix(vec3(.055,.03,.17),vec3(.42,.19,.86),key*.95)+blue*side*.55;
  c*=mix(.32,1.,G);
  float wave=pow(.5+.5*sin(length(L-vec3(0.,.2,1.))*5.-time*1.5),7.);
  c+=mix(violet,cyan,clamp(L.y*.7+.45,0.,1.))*pow(1.-G,2.2)*(.38+1.9*wave);
  c+=rim*mix(violet,cyan,clamp(n.x*.5+.5,0.,1.))*.95+spec*vec3(.85,.8,1.)*.55*G;
  color=vec4(c,1.); }`;

function start(canvas: HTMLCanvasElement, still: boolean) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const mesh = build();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
  ([['p', 3, 0], ['n', 3, 12], ['g', 1, 24]] as const).forEach(([name, size, offset]) => { const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, offset); });
  gl.enable(gl.DEPTH_TEST);
  const uniform = Object.fromEntries(['yaw', 'pitch', 'ratio', 'time'].map(k => [k, gl.getUniformLocation(program, k)]));
  let frame = 0, visible = true, stopped = still, turnX = 0, turnY = 0, x = 0, y = 0, last = 0, drawn = 0, slow = 0;
  const draw = (t: number) => {
    x += (turnX - x) * 0.06; y += (turnY - y) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniform.yaw!, 0.95 + Math.sin(t * 0.28) * 0.5 + x); gl.uniform1f(uniform.pitch!, 0.24 + y); gl.uniform1f(uniform.ratio!, canvas.width / canvas.height); gl.uniform1f(uniform.time!, t);
    gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_INT, 0);
  };
  const loop = (now: number) => {
    frame = 0;
    // Máy yếu: nếu phần lớn khung hình đầu chậm hơn 20 hình mỗi giây thì dừng ở hình tĩnh.
    if (last) { drawn++; if (now - last > 50) slow++; if (drawn === 40 && slow > 24) stopped = true; }
    last = now; draw(now / 1000); wake();
  };
  const wake = () => { if (!stopped && visible && !document.hidden && !frame) frame = requestAnimationFrame(loop); };
  const resize = () => { const ratio = Math.min(1.5, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio); if (!w || !h || (canvas.width === w && canvas.height === h)) return; canvas.width = w; canvas.height = h; draw(still ? 0.6 : performance.now() / 1000); };
  const move = (e: PointerEvent) => { turnX = (e.clientX / innerWidth - 0.5) * 0.6; turnY = (e.clientY / innerHeight - 0.5) * 0.28; };
  const size = new ResizeObserver(resize), seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; last = 0; wake(); }), back = () => { last = 0; wake(); };
  size.observe(canvas); seen.observe(canvas); addEventListener('pointermove', move, { passive: true }); document.addEventListener('visibilitychange', back);
  resize(); wake();
  return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', back); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
// fallback: hình SVG thay thế khi trình duyệt không có WebGL2.
export default function BrainCore({ className, fallback }: { className?: string; fallback?: React.ReactNode }) {
  const holder = useRef<HTMLDivElement>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!holder.current!.offsetWidth) return; // đang ẩn trên màn hình nhỏ
    // Mỗi lần gắn tạo canvas mới, vì ngữ cảnh WebGL đã giải phóng thì không dùng lại được.
    const canvas = document.createElement('canvas'); canvas.className = 'size-full'; holder.current!.append(canvas);
    const stop = start(canvas, matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!stop) setFailed(true);
    return () => { stop?.(); canvas.remove(); };
  }, []);
  return <div aria-hidden className={cn('relative', className)}>{failed && fallback}<div ref={holder} className={cn('absolute inset-0 animate-[appear_.8s_ease-out_both]', failed && 'hidden')} /></div>;
}
