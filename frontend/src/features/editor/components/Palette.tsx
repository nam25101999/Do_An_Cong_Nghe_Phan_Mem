import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { metres } from '../../../shared/format';
import { FURNITURE, ROOM_TYPES, type FurnitureKind } from '../model/catalog';
import { scopeOf } from '../model/plan';
import { useEditor } from '../model/store';
import { BRANDS, productsOf, thumbUrl, type Product } from '../model/products';
import type { Plan, Point } from '../model/types';
import { dropTarget } from './canvas-point';
import { FurnitureShape } from './FurnitureShape';

export function Palette({ plan }: { plan: Plan }) {
  const roomId = useEditor(s => s.roomId);
  const [brand, setBrand] = useState('');
  const scope = scopeOf(plan, roomId);
  if (!('type' in scope)) {
    return (
      <aside id="palette" aria-label="Thêm phòng">
        <h2>Thêm phòng</h2>
        <div className="palette-list">
          {Object.entries(ROOM_TYPES).map(([kind, r]) => (
            <PaletteItem key={kind} kind={kind} name={r.name} size={`${metres(r.w)} × ${metres(r.h)} m`} icon={<i style={{ background: r.color }} />} />
          ))}
        </div>
      </aside>
    );
  }
  const productFor = (kind: string) => productsOf(kind).find(p => !brand || p.brand === brand);
  const all = Object.entries(FURNITURE).filter(([kind]) => productFor(kind));
  const suggested = all.filter(([, f]) => f.rooms.includes(scope.type)), others = all.filter(([, f]) => !f.rooms.includes(scope.type));
  return (
    <aside id="palette" aria-label="Thêm đồ nội thất">
      <label className="brand">Hãng
        <select value={brand} onChange={e => setBrand(e.target.value)}>
          <option value="">Tất cả</option>
          {BRANDS.map(b => <option key={b}>{b}</option>)}
        </select>
      </label>
      <h2>Hợp với {ROOM_TYPES[scope.type].name.toLowerCase()}</h2>
      <FurnitureList entries={suggested} productFor={productFor} />
      <h2>Đồ khác</h2>
      <FurnitureList entries={others} productFor={productFor} />
    </aside>
  );
}

interface ListProps { entries: [string, FurnitureKind][]; productFor: (kind: string) => Product | undefined }
function FurnitureList({ entries, productFor }: ListProps) {
  return (
    <div className="palette-list">
      {entries.map(([kind, f]) => {
        const product = productFor(kind)!;
        const side = Math.max(f.w, f.h) + 6;
        return <PaletteItem key={kind} kind={kind} name={f.name} product={product} size={`${product.brand} · ${product.w} × ${product.h} cm`}
          icon={product.look ? <img src={thumbUrl(product.look.id)} alt="" width={48} height={48} draggable={false} /> : <svg viewBox={`${(f.w - side) / 2} ${(f.h - side) / 2} ${side} ${side}`} aria-hidden="true"><FurnitureShape {...f} /></svg>} />;
      })}
    </div>
  );
}

// Kéo để thả đúng chỗ, bấm (hoặc Enter) để tự xếp vào chỗ trống.
function PaletteItem({ kind, name, size, icon, product }: { kind: string; product?: Product; name: string; size: string; icon: ReactNode }) {
  const add = useEditor(s => s.add);
  const [ghost, setGhost] = useState<Point | null>(null);
  const dragged = useRef(false);

  function onPointerDown(e: ReactPointerEvent) {
    dragged.current = false;
    // Trên điện thoại vuốt là để cuộn danh sách, nên chỉ bấm để thêm.
    if (e.button || e.pointerType === 'touch') return;
    const start = { x: e.clientX, y: e.clientY };
    const onMove = (ev: PointerEvent) => {
      if (!dragged.current && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
      dragged.current = true;
      setGhost({ x: ev.clientX, y: ev.clientY });
    };
    const onEnd = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      setGhost(null);
      if (!dragged.current || ev.type !== 'pointerup') return;
      // Thả lên bảng bên cạnh thì coi như đổi ý.
      if (!document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.stage')) return;
      const target = dropTarget(ev), editor = useEditor.getState();
      if (!target) return;
      if (target.roomId && target.roomId !== editor.roomId) editor.enterRoom(target.roomId);
      add(kind, target.point, product);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  return (
    <>
      <button type="button" className="palette-item" data-kind={kind} onPointerDown={onPointerDown}
        onClick={() => { if (!dragged.current) add(kind, undefined, product); dragged.current = false; }}>
        {icon}<span>{name}<small>{size}</small></span>
      </button>
      {ghost && <div className="ghost" style={{ left: ghost.x, top: ghost.y }}>{name}</div>}
    </>
  );
}
