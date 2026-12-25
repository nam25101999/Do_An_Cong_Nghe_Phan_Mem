import { money } from '../../../shared/format';
import { CEILINGS, FLOORS, ITEM_COLORS, LAMPS, LIGHTS, WALL_COLORS, finishOf } from '../model/finishes';
import { kindOf, lookOf, productOf, productsOf, thumbUrl } from '../model/products';
import type { Item, Room, RoomFinish } from '../model/types';

export function ColorPicker({ label, value, colors, onChange }: { label: string; value: string; colors: string[]; onChange: (c: string) => void }) {
  return (
    <div className="swatches" role="group" aria-label={label}>
      <span>{label}</span>
      {colors.map(c => <button type="button" key={c} style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={c === value} onClick={() => onChange(c)} />)}
      <input type="color" value={value} aria-label={`${label}: màu khác`} title="Màu khác" onChange={e => onChange(e.target.value)} />
    </div>
  );
}

export function Choice<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: Record<K, string>; onChange: (v: K) => void }) {
  return (
    <label>{label}
      <select value={value} onChange={e => onChange(e.target.value as K)}>
        {(Object.entries(options) as [K, string][]).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

export function ProductFields({ item, onChange }: { item: Item; onChange: (p: Partial<Item>) => void }) {
  const kind = kindOf(item), products = productsOf(kind), current = productOf(item);
  return (
    <>
      {products.length > 0 && (
        <div className="products" role="group" aria-label="Hãng và mẫu">
          <span>Hãng và mẫu (giá minh họa)</span>
          {products.map(p => (
            <button type="button" key={p.id} aria-pressed={p.id === current?.id}
              onClick={() => onChange({ kind, product: p.id, w: p.w, h: p.h, color: undefined })}>
              {p.look ? <img src={thumbUrl(p.look.id)} alt="" width={48} height={48} loading="lazy" /> : <i style={{ background: p.color }} />}<span><b>{p.brand}</b> {p.name}<small>{p.w} × {p.h} cm · {money(p.price)}</small></span>
            </button>
          ))}
        </div>
      )}
      <ColorPicker label="Màu" value={lookOf(item).color} colors={ITEM_COLORS} onChange={color => onChange({ color })} />
    </>
  );
}

const LIGHT_NAMES = { warm: LIGHTS.warm.name, neutral: LIGHTS.neutral.name, cool: LIGHTS.cool.name };

export function FinishFields({ room, onChange }: { room: Room; onChange: (f: RoomFinish) => void }) {
  const f = finishOf(room), set = (patch: Partial<RoomFinish>) => onChange({ ...f, ...patch });
  return (
    <div className="fields">
      <Choice label="Sàn" value={f.floor} options={FLOORS} onChange={floor => set({ floor })} />
      <ColorPicker label="Màu tường" value={f.wall} colors={WALL_COLORS} onChange={wall => set({ wall })} />
      <Choice label="Trần nhà" value={f.ceiling} options={CEILINGS} onChange={ceiling => set({ ceiling })} />
      <ColorPicker label="Màu trần" value={f.ceilingColor} colors={WALL_COLORS} onChange={ceilingColor => set({ ceilingColor })} />
      <Choice label="Đèn" value={f.lamp} options={LAMPS} onChange={lamp => set({ lamp })} />
      <Choice label="Màu ánh sáng" value={f.light} options={LIGHT_NAMES} onChange={light => set({ light })} />
    </div>
  );
}
