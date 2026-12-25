import assert from 'node:assert';
import { existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { FURNITURE } from '../src/features/editor/model/catalog';
import { lookOf, productOf, productsOf } from '../src/features/editor/model/products';
import { WALL_HEIGHT } from '../src/features/editor/model/walls';

const item = { id: 'a', name: 'Sofa', x: 0, y: 0, w: 200, h: 85, rot: 0 as const, shape: 'sofa' as const, kind: 'sofa' };
const file = (name: string) => new URL(`../public/models/${name}`, import.meta.url);

test('mẫu 3D chi tiết nào cũng có đủ file và không file nào bị thừa', () => {
  const used = Object.keys(FURNITURE).flatMap(k => productsOf(k)).flatMap(p => p.look ?? []).map(l => l.id);
  for (const id of used) assert.ok(existsSync(file(`${id}.glb`)) && existsSync(file(`${id}.webp`)), id);
  assert.deepEqual([...used].sort(), readdirSync(file('')).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort());
});
test('đồ trong danh mục nào cũng có mẫu, thấp hơn trần nhà', () => {
  for (const kind of Object.keys(FURNITURE)) { const list = productsOf(kind); assert.ok(list.length, kind); assert.ok(list.every(p => p.tall < WALL_HEIGHT), kind); }
});
test('thiết kế đã lưu trước đây vẫn giữ đúng mẫu cũ', () => {
  assert.equal(productOf({ ...item, product: 'sofa-3' })?.name, 'Da Milano');
  assert.equal(lookOf(item).detailed, undefined);
});
