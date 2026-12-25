import assert from 'node:assert';
import { execSync } from 'node:child_process';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import test, { after, before } from 'node:test';
import type { Express } from 'express';
import { FURNITURE, ROOM_TYPES as FRONTEND_ROOMS } from '../../frontend/src/features/editor/model/catalog.js';
import { createDb, type Db } from '../src/lib/prisma.js';
import { ROOM_TYPES, SHAPES } from '../src/modules/designs/designs.schema.js';

// Luôn dùng cơ sở dữ liệu riêng cho test vì dữ liệu trong đó bị xóa sạch.
const TEST_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5433/noithat_test';
if (!new URL(TEST_URL).pathname.endsWith('_test')) throw new Error('Tên cơ sở dữ liệu test phải kết thúc bằng _test');
process.env.DATABASE_URL = TEST_URL;
const { createApp } = await import('../src/app.js');

let server: Server, base: string, db: Db;
const listen = (app: Express) => new Promise<Server>(resolve => { const s = app.listen(0, () => resolve(s)); });
const urlOf = (s: Server) => `http://localhost:${(s.address() as AddressInfo).port}/api`;
before(async () => {
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: TEST_URL }, stdio: 'pipe' });
  db = createDb(TEST_URL);
  await db.user.deleteMany();
  server = await listen(createApp(db, { authLimit: 1000 }));
  base = urlOf(server);
});
after(async () => { server?.close(); server?.closeAllConnections(); await db?.$disconnect(); });

interface Options { body?: unknown; cookie?: string; url?: string }
async function call(method: string, path: string, { body, cookie, url = base }: Options = {}) {
  const res = await fetch(url + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, setCookie: res.headers.get('set-cookie') ?? '' };
}
async function signUp(email: string) {
  const res = await call('POST', '/auth/register', { body: { name: 'Người thử', email, password: 'mat-khau-thu-1' } });
  assert.equal(res.status, 201);
  return res.setCookie.split(';')[0]!;
}
const plan = {
  w: 500, h: 1500,
  openings: [{ id: 'auto|x|out|r1|door', w: 126, h: 212, style: 'glass', mech: 'slide', color: '#5b3a26', flip: true }, { id: 'abc1', kind: 'window', wall: 'y|r1|out#1', pos: 0.25, sill: 90 }],
  rooms: [{ id: 'r1', type: 'ngu', name: 'Phòng ngủ', x: 0, y: 0, w: 400, h: 400,
    finish: { floor: 'oak', wall: '#ffffff', ceiling: 'cove', ceilingColor: '#ffffff', lamp: 'spots', light: 'warm' },
    items: [{ id: 'i1', name: 'Giường', x: 0, y: 0, w: 180, h: 200, rot: 90, shape: 'bed2', kind: 'giuong18', product: 'giuong18-1', color: '#aabbcc' }] }],
};

test('đăng ký, giữ phiên, đăng xuất thì phiên hết hiệu lực', async () => {
  const res = await call('POST', '/auth/register', { body: { name: 'A', email: ' A@Example.com ', password: 'mat-khau-thu-1' } });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'a@example.com');
  assert.equal(JSON.stringify(res.body).includes('password'), false);
  assert.match(res.setCookie, /HttpOnly/);
  assert.match(res.setCookie, /SameSite=Lax/);
  const cookie = res.setCookie.split(';')[0]!;
  assert.equal((await call('GET', '/auth/me', { cookie })).body.user.name, 'A');
  assert.equal((await call('POST', '/auth/logout', { cookie })).status, 204);
  assert.equal((await call('GET', '/auth/me', { cookie })).body.user, null);
  assert.equal((await call('GET', '/designs', { cookie })).status, 401);
});

test('từ chối email trùng, mật khẩu ngắn, đăng nhập sai', async () => {
  await signUp('b@example.com');
  const user = { name: 'B', email: 'b@example.com', password: 'mat-khau-thu-1' };
  assert.equal((await call('POST', '/auth/register', { body: user })).status, 409);
  const short = await call('POST', '/auth/register', { body: { ...user, email: 'c@example.com', password: '123' } });
  assert.deepEqual([short.status, short.body.error], [400, 'Mật khẩu cần ít nhất 8 ký tự']);
  assert.equal((await call('POST', '/auth/login', { body: user })).status, 200);
  const wrong = await call('POST', '/auth/login', { body: { ...user, password: 'sai-mat-khau' } });
  const unknown = await call('POST', '/auth/login', { body: { ...user, email: 'khong@example.com' } });
  assert.equal(wrong.status, 401);
  assert.deepEqual(unknown, wrong);
});

test('tạo, xem, sửa, xóa thiết kế', async () => {
  const cookie = await signUp('d@example.com');
  const created = await call('POST', '/designs', { cookie, body: { name: 'Nhà em', plan } });
  assert.equal(created.status, 201);
  const url = `/designs/${created.body.design.id}`;
  assert.deepEqual((await call('GET', url, { cookie })).body.design.plan, plan);
  assert.equal((await call('PUT', url, { cookie, body: { name: 'Nhà mới', plan } })).status, 200);
  const list = (await call('GET', '/designs', { cookie })).body.designs;
  assert.deepEqual(list.map((d: { name: string }) => d.name), ['Nhà mới']);
  assert.equal((await call('DELETE', url, { cookie })).status, 204);
  assert.equal((await call('GET', url, { cookie })).status, 404);
});

test('không đọc, sửa, xóa được thiết kế của người khác', async () => {
  const owner = await signUp('e@example.com'), other = await signUp('f@example.com');
  const { id } = (await call('POST', '/designs', { cookie: owner, body: { name: 'Riêng', plan } })).body.design;
  assert.equal((await call('GET', `/designs/${id}`, { cookie: other })).status, 404);
  assert.equal((await call('PUT', `/designs/${id}`, { cookie: other, body: { name: 'X', plan } })).status, 404);
  assert.equal((await call('DELETE', `/designs/${id}`, { cookie: other })).status, 404);
  assert.equal((await call('GET', `/designs/${id}`, { cookie: owner })).body.design.name, 'Riêng');
});

test('từ chối bản vẽ sai và JSON hỏng', async () => {
  const cookie = await signUp('g@example.com');
  const bad = structuredClone(plan);
  bad.rooms[0]!.id = '"><script>';
  assert.equal((await call('POST', '/designs', { cookie, body: { name: 'X', plan: bad } })).status, 400);
  assert.equal((await call('POST', '/designs', { cookie, body: { name: 'X' } })).status, 400);
  assert.equal((await call('POST', '/designs', { cookie, body: '{hỏng' })).status, 400);
  assert.equal((await call('GET', '/designs/abc', { cookie })).status, 404);
});

test('chặn khi thử đăng nhập quá nhiều lần', async () => {
  const limited = await listen(createApp(db, { authLimit: 2 }));
  const url = urlOf(limited);
  const statuses: number[] = [];
  for (let i = 0; i < 3; i++) statuses.push((await call('POST', '/auth/login', { url, body: { email: 'z@example.com', password: 'x' } })).status);
  limited.close(); limited.closeAllConnections();
  assert.deepEqual(statuses, [401, 401, 429]);
});

test('danh mục của frontend và backend khớp nhau', () => {
  assert.deepEqual([...ROOM_TYPES].sort(), Object.keys(FRONTEND_ROOMS).sort());
  assert.deepEqual([...SHAPES].sort(), [...new Set(Object.values(FURNITURE).map(f => f.shape))].sort());
});
