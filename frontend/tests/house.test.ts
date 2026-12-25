import assert from 'node:assert';
import test from 'node:test';
import { FURNITURE, TEMPLATES } from '../src/features/editor/model/catalog';
import { createPlan } from '../src/features/editor/model/plan';
import { productsOf } from '../src/features/editor/model/products';
import { buildWalls, findOpening, passage, snapToWall, solidParts, walkStep, withOpening } from '../src/features/editor/model/walls';

const plans = Object.values(TEMPLATES).map(t => ({ name: t.name, plan: createPlan(t, t.w, t.h) }));

test('mọi phòng đều đi tới được, có đúng một cửa chính', () => {
  for (const { name, plan } of plans) {
    const walls = buildWalls(plan), all = walls.flatMap(w => w.openings);
    assert.equal(all.filter(o => o.kind === 'door' && o.outer).length, 1, name);
    const seen = new Set([plan.rooms[0]?.id ?? 'void']);
    for (let i = 0; i < 10; i++) for (const w of walls) {
      if (w.openings.some(o => (o.kind === 'door' || o.kind === 'arch') && !o.outer) && w.sides.some(s => seen.has(s))) w.sides.forEach(s => seen.add(s));
    }
    plan.rooms.forEach(r => assert.ok(seen.has(r.id), `${name}: ${r.name}`));
  }
});
test('cửa nằm gọn trong tường và không đè lên nhau', () => {
  for (const { plan } of plans) for (const w of buildWalls(plan)) {
    let end = w.from;
    for (const o of w.openings) { assert.ok(o.from >= end && o.to <= w.to && o.to > o.from); end = o.to; }
  }
});
test('phòng ngủ nhà ống không mở cửa sang nhà vệ sinh', () => {
  const plan = createPlan(TEMPLATES.ong!, 500, 1500), id = (t: string) => plan.rooms.find(r => r.type === t)!.id;
  const joined = buildWalls(plan).filter(w => w.sides.includes(id('ngu')) && w.sides.includes(id('wc')));
  assert.equal(joined.flatMap(w => w.openings).length, 0);
});
test('không đi xuyên tường, chạm tường thì trượt dọc', () => {
  const walls = solidParts(buildWalls(createPlan(TEMPLATES.trong!, 600, 1000)), () => false);
  assert.deepEqual(walkStep({ x: 570, y: 500 }, 10, 10, walls, 20), { x: 570, y: 510 });
});
test('loại đồ nào cũng có mẫu của hãng, mã không trùng', () => {
  const ids = Object.keys(FURNITURE).flatMap(k => { assert.ok(productsOf(k).length, k); return productsOf(k).map(p => p.id); });
  assert.equal(new Set(ids).size, ids.length);
});

const ong = createPlan(TEMPLATES.ong!, 500, 1500);
const inner = buildWalls(ong).flatMap(w => w.openings).find(o => o.kind === 'door' && !o.outer)!;
const get = (plan: typeof ong, id: string) => findOpening(buildWalls(plan), id);

test('đổi kích thước cửa giữ nguyên tâm, không vượt quá tường', () => {
  const wide = get(withOpening(ong, inner.id, { w: 100 }), inner.id)!.opening;
  assert.equal(wide.to - wide.from, 100);
  assert.equal(wide.from + wide.to, inner.from + inner.to);
  const { wall, opening } = get(withOpening(ong, inner.id, { w: 900, h: 400 }), inner.id)!;
  assert.ok(opening.from >= wall.from && opening.to <= wall.to && opening.top < 280);
});
test('cửa đã sửa vẫn theo tường khi phòng thay đổi, xóa thì không hiện lại', () => {
  const edited = withOpening(ong, inner.id, { w: 70 });
  const taller = { ...edited, h: 1600, rooms: edited.rooms.map((r, i) => (i === 4 ? { ...r, h: 500 } : r)) };
  assert.equal(get(taller, inner.id)!.opening.to - get(taller, inner.id)!.opening.from, 70);
  assert.equal(get(withOpening(ong, inner.id, { removed: true }), inner.id), null);
});
test('kéo cửa bám vào tường gần nhất, cửa sổ chỉ ở tường ngoài', () => {
  const walls = buildWalls(ong), window = walls.flatMap(w => w.openings).find(o => o.kind === 'window')!;
  const spot = snapToWall(walls, window, { x: 250, y: 455 })!;
  assert.ok(spot.wall.includes('out'));
  assert.ok(!snapToWall(walls, inner, { x: 250, y: 455 })!.wall.includes('out'));
});
test('cửa đóng thì chặn, mở thì đi qua; cửa lùa chỉ mở một nửa', () => {
  const { wall, opening } = get(ong, inner.id)!, mid = (opening.from + opening.to) / 2;
  const start = wall.axis === 'x' ? { x: mid, y: wall.at - 40 } : { x: wall.at - 40, y: mid }, step: [number, number] = wall.axis === 'x' ? [0, 15] : [15, 0];
  const walls = buildWalls(ong);
  assert.deepEqual(walkStep(start, ...step, solidParts(walls, () => false), 18), start.x === mid ? { x: mid, y: wall.at - 25 } : { x: wall.at - 25, y: mid });
  const near = { x: start.x + step[0], y: start.y + step[1] };
  assert.deepEqual(walkStep(near, ...step, solidParts(walls, () => false), 18), near);
  assert.notDeepEqual(walkStep(near, ...step, solidParts(walls, () => true), 18), near);
  assert.deepEqual(passage({ ...opening, from: 0, to: 200, mech: 'slide', hinge: 'from' }), [100, 200]);
});
test('đang kẹt trong đồ thì thoát ra được nhưng không xuyên qua tường', () => {
  const tv = { x: 0, y: 10, w: 100, h: 40 }, wall = { x: -100, y: -5, w: 300, h: 10 };
  let up = { x: 50, y: 60 }, down = up;
  for (let i = 0; i < 40; i++) { up = walkStep(up, 0, -11, [tv, wall], 18); down = walkStep(down, 0, 11, [tv, wall], 18); }
  assert.ok(up.y > 5 && down.y > 200);
});
test('cửa chính nới rộng thì cửa sổ tự đặt né sang bên', () => {
  const canho = createPlan(TEMPLATES.canho!, 800, 900), main = buildWalls(canho).flatMap(w => w.openings).find(o => o.kind === 'door' && o.outer)!;
  const { wall, opening } = get(withOpening(canho, main.id, { w: 260 }), main.id)!;
  assert.equal(opening.to - opening.from, 260);
  assert.ok(wall.openings.every(o => !o.clash));
});
