import assert from 'node:assert';
import test, { beforeEach } from 'node:test';

const storage = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) } });
const { useEditor } = await import('../src/features/editor/model/store');
const { createPlan, entitiesOf } = await import('../src/features/editor/model/plan');
const { TEMPLATES } = await import('../src/features/editor/model/catalog');
const { findConflicts } = await import('../src/features/editor/model/geometry');

const editor = () => useEditor.getState();
const items = () => entitiesOf(editor().plan!, editor().roomId);
beforeEach(() => {
  useEditor.setState({ plan: null, history: [] });
  editor().startPlan(createPlan(TEMPLATES.ong!, 500, 1500));
});

test('co giãn mẫu nhà theo kích thước lẻ vẫn khít, không chồng phòng', () => {
  for (const t of Object.values(TEMPLATES)) for (const [w, h] of [[437, 1283], [200, 200], [905, 655]] as const) {
    const plan = createPlan(t, w, h), c = findConflicts(plan.rooms, w, h);
    assert.equal(c.overlap.size + c.outside.size, 0);
    if (plan.rooms.length) assert.equal(plan.rooms.reduce((s, r) => s + r.w * r.h, 0), w * h);
  }
});
test('thêm, xoay, xóa đồ rồi hoàn tác từng bước', () => {
  editor().enterRoom(editor().plan!.rooms[4]!.id);
  editor().add('giuong18');
  editor().add('tuao');
  assert.equal(findConflicts(items(), 500, 400).overlap.size, 0);
  editor().rotate();
  assert.equal((items()[1] as { rot: number }).rot, 90);
  editor().remove();
  assert.equal(items().length, 1);
  editor().undo(); assert.equal(items().length, 2);
  editor().undo(); assert.equal((items()[1] as { rot: number }).rot, 0);
  editor().undo(); editor().undo(); assert.equal(items().length, 0);
});
test('thả sát mép thì đồ vẫn nằm trong phòng', () => {
  editor().enterRoom(editor().plan!.rooms[4]!.id);
  editor().add('sofa', { x: 499, y: 1 });
  assert.deepEqual([items()[0]!.x, items()[0]!.y], [500 - items()[0]!.w, 0]);
});
test('một lần kéo là một bước hoàn tác, bản nháp được ghi lại', () => {
  const before = editor().plan!, steps = editor().history.length;
  for (const w of [510, 520, 530]) editor().previewDrag({ ...before, w });
  editor().endDrag(before);
  assert.equal(editor().history.length, steps + 1);
  assert.equal(JSON.parse(storage.get('thiet-ke-noi-that-v2')!).plan.w, 530);
  editor().undo();
  assert.equal(editor().plan!.w, 500);
});
test('sửa tiếp trong lúc đang lưu thì vẫn báo chưa lưu', () => {
  const sent = editor().plan!;
  editor().commit({ ...sent, w: 600 });
  editor().markSaved('id', 'Nhà', sent);
  assert.equal(editor().remote.dirty, true);
  editor().markSaved('id', 'Nhà', editor().plan!);
  assert.equal(editor().remote.dirty, false);
});
