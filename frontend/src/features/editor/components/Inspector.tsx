import { Fragment } from 'react';
import { area, money, squareMetres } from '../../../shared/format';
import { areaM2, findConflicts } from '../model/geometry';
import { MAX_ITEM, MIN_ITEM, entitiesOf, patchEntity, resizeScope, scopeOf } from '../model/plan';
import { useEditor } from '../model/store';
import type { Item, Plan, Room, Size } from '../model/types';
import { costOf, productOf } from '../model/products';
import { FinishFields, ProductFields } from './Appearance';
import { AddOpenings, OpeningPanel } from './OpeningPanel';
import { Field, NumberField, SizeFields } from './Fields';

export function Inspector({ plan }: { plan: Plan }) {
  const { roomId, selectedId, select, commit, enterRoom, rotate, duplicate, remove } = useEditor();
  const scope = scopeOf(plan, roomId), entities = entitiesOf(plan, roomId);
  const selected = entities.find(e => e.id === selectedId);
  const { overlap, outside } = findConflicts(entities, scope.w, scope.h);
  const patch = (p: Partial<Item & Room>) => { if (selected) commit(patchEntity(plan, roomId, selected.id, p)); };
  const isRoom = 'items' in scope;

  return (
    <aside id="inspector" aria-label="Thông tin">
      <OpeningPanel plan={plan} />
      {selected && (
        <section key={selected.id}>
          <h2>{isRoom ? 'Món đang chọn' : 'Phòng đang chọn'}</h2>
          {outside.has(selected.id) && <p className="warn">{isRoom ? 'Món này lọt ra ngoài phòng.' : 'Phòng này lọt ra ngoài nhà.'}</p>}
          {overlap.has(selected.id) && <p className="warn">Đang chồng lên {isRoom ? 'món khác' : 'phòng khác'}.</p>}
          <div className="fields">
            <Field label="Tên" value={selected.name} maxLength={40} onCommit={t => { if (t.trim()) patch({ name: t.trim() }); }} />
            {'items' in selected ? <SizeFields size={selected} onChange={patch} /> : (
              <>
                <ProductFields item={selected} onChange={patch} />
                <NumberField label="Rộng" unit="cm" value={selected.w} min={MIN_ITEM} max={MAX_ITEM} onCommit={v => patch({ w: Math.round(v) })} />
                <NumberField label="Sâu" unit="cm" value={selected.h} min={MIN_ITEM} max={MAX_ITEM} onCommit={v => patch({ h: Math.round(v) })} />
              </>
            )}
          </div>
          <div className="row">
            {isRoom ? (
              <>
                <button type="button" onClick={rotate}>Xoay 90°</button>
                <button type="button" onClick={duplicate}>Nhân đôi</button>
                <button type="button" className="danger" onClick={remove}>Xóa</button>
              </>
            ) : (
              <>
                <button type="button" className="primary" onClick={() => enterRoom(selected.id)}>Xếp đồ phòng này</button>
                <button type="button" className="danger" onClick={remove}>Xóa phòng</button>
                <AddOpenings roomId={selected.id} />
              </>
            )}
          </div>
        </section>
      )}

      <section key={roomId ?? 'house'}>
        <h2>{isRoom ? scope.name : 'Cả nhà'}</h2>
        <div className="fields"><SizeFields size={scope} onChange={(s: Partial<Size>) => commit(resizeScope(plan, roomId, s))} /></div>
        {isRoom && <FinishFields room={scope} onChange={finish => commit(patchEntity(plan, null, scope.id, { finish }))} />}
        {isRoom && <AddOpenings roomId={scope.id} />}
        {isRoom ? <RoomStats room={scope} /> : <HouseStats plan={scope} />}
      </section>

      {!isRoom && <ShoppingList plan={scope} />}

      <section>
        <h2>{isRoom ? 'Đồ trong phòng' : 'Các phòng'}</h2>
        {!entities.length && <p>{isRoom ? 'Chưa có món nào. Kéo đồ từ danh sách vào phòng.' : 'Chưa có phòng nào. Kéo phòng từ danh sách vào nhà.'}</p>}
        <div className="list">
          {entities.map(e => (
            <button type="button" key={e.id} aria-pressed={e.id === selectedId} onClick={() => select(e.id)}
              className={overlap.has(e.id) || outside.has(e.id) ? 'bad' : ''}>
              <span>{e.name}</span><span>{'items' in e ? area(e) : `${e.w} × ${e.h}`}</span>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}

function RoomStats({ room }: { room: Room }) {
  const used = room.items.filter(i => !i.flat).reduce((sum, i) => sum + areaM2(i), 0);
  return <dl className="stats"><dt>Đồ chiếm sàn</dt><dd>{Math.round(used / areaM2(room) * 100)}%</dd><dt>Tiền nội thất</dt><dd>{money(costOf(room.items))}</dd></dl>;
}

// Gộp các món cùng mẫu trong cả nhà thành một dòng.
function ShoppingList({ plan }: { plan: Plan }) {
  const rows = new Map<string, { label: string; count: number; price: number }>();
  for (const item of plan.rooms.flatMap(r => r.items)) {
    const p = productOf(item);
    if (!p) continue;
    const row = rows.get(p.id) ?? { label: `${item.name}, ${p.brand} ${p.name}`, count: 0, price: p.price };
    row.count++;
    rows.set(p.id, row);
  }
  if (!rows.size) return null;
  return (
    <section>
      <h2>Danh sách cần mua</h2>
      <dl className="stats">
        {[...rows].map(([id, r]) => <Fragment key={id}><dt>{r.count} × {r.label}</dt><dd>{money(r.count * r.price)}</dd></Fragment>)}
      </dl>
      <p>Hãng và giá là dữ liệu minh họa.</p>
    </section>
  );
}

function HouseStats({ plan }: { plan: Plan }) {
  const used = plan.rooms.reduce((sum, r) => sum + areaM2(r), 0), left = areaM2(plan) - used;
  return (
    <dl className="stats">
      <dt>Đã chia phòng</dt><dd>{squareMetres(used)}</dd>
      <dt>{left < -0.005 ? 'Vượt quá' : 'Còn trống'}</dt><dd>{squareMetres(Math.abs(left))}</dd>
      <dt>Tiền nội thất</dt><dd>{money(plan.rooms.reduce((sum, r) => sum + costOf(r.items), 0))}</dd>
    </dl>
  );
}
