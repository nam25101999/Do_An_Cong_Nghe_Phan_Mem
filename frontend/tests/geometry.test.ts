import test from 'node:test';
import assert from 'node:assert';
import * as G from '../src/features/editor/model/geometry';
import { FURNITURE, ROOM_TYPES, TEMPLATES } from '../src/features/editor/model/catalog';

test('xoay 90 độ đổi chỗ rộng và sâu', () => {
  assert.deepStrictEqual(G.footprint({ x: 1, y: 2, w: 200, h: 80, rot: 90 }), { x: 1, y: 2, w: 80, h: 200 });
  assert.deepStrictEqual(G.footprint({ x: 1, y: 2, w: 200, h: 80, rot: 180 }), { x: 1, y: 2, w: 200, h: 80 });
});
test('chạm cạnh không tính là chồng nhau', () => {
  const a = { x: 0, y: 0, w: 100, h: 100 };
  assert.equal(G.overlaps(a, { x: 100, y: 0, w: 50, h: 50 }), false);
  assert.equal(G.overlaps(a, { x: 99, y: 0, w: 50, h: 50 }), true);
});
test('phát hiện chồng nhau và lọt ra ngoài, bỏ qua thảm', () => {
  const c = G.findConflicts([
    { id: 'a', x: 0, y: 0, w: 100, h: 100 }, { id: 'b', x: 50, y: 50, w: 100, h: 100 },
    { id: 'tham', x: 0, y: 0, w: 200, h: 200, flat: true }, { id: 'c', x: 280, y: 0, w: 50, h: 50 },
  ], 300, 300);
  assert.deepStrictEqual([...c.overlap].sort(), ['a', 'b']);
  assert.deepStrictEqual([...c.outside], ['c']);
});
test('tìm chỗ trống, hết chỗ thì trả về null', () => {
  const full = [{ x: 0, y: 0, w: 100, h: 100 }];
  assert.deepStrictEqual(G.findFreeSpot(200, 100, full, 100, 100, 10), { x: 100, y: 0 });
  assert.equal(G.findFreeSpot(150, 100, full, 100, 100, 10), null);
});
test('mẫu nhà hợp lệ: không chồng phòng, không lọt ra ngoài', () => {
  for (const t of Object.values(TEMPLATES)) {
    const c = G.findConflicts(t.rooms.map(([k, x, y, w, h], i) => {
      assert.ok(ROOM_TYPES[k]);
      return { id: String(i), x, y, w, h };
    }), t.w, t.h);
    assert.equal(c.overlap.size + c.outside.size, 0, t.name);
  }
});
test('đồ nội thất chỉ gợi ý cho loại phòng có thật', () => {
  for (const f of Object.values(FURNITURE)) f.rooms.forEach(r => assert.ok(ROOM_TYPES[r], r));
});
