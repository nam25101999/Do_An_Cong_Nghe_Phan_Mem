import { useMemo } from 'react';
import { useEditor } from '../model/store';
import type { OpeningKind, Plan } from '../model/types';
import { DEFAULT_SIZE, MAX_TOP, buildWalls, findOpening, leafCount } from '../model/walls';
import { Choice, ColorPicker } from './Appearance';
import { NumberField } from './Fields';

const COLORS = ['#f7f5f0', '#c9a77f', '#a9794f', '#5b3a26', '#3b3e42', '#8fa08c', '#42597a'];
const KINDS: Record<OpeningKind, string> = { door: 'Cửa đi', arch: 'Ô trống, không cánh', window: 'Cửa sổ' };
// Cỡ thường gặp [rộng, cao] tính bằng cm.
const PRESETS: Record<OpeningKind, [number, number][]> = {
  door: [[70, 210], [81, 212], [90, 220], [109, 212], [126, 212], [153, 212], [176, 212], [260, 240]],
  arch: [[90, 220], [120, 240], [160, 240], [220, 245]],
  window: [[60, 60], [85, 88], [108, 125], [140, 135], [180, 150], [240, 150]],
};

export function OpeningPanel({ plan }: { plan: Plan }) {
  const { openingId, editOpening, remove } = useEditor();
  const found = useMemo(() => (openingId ? findOpening(buildWalls(plan), openingId) : null), [plan, openingId]);
  if (!found) return null;
  const { wall, opening: o } = found, w = Math.round(o.to - o.from), h = Math.round(o.top - o.bottom), edit = plan.openings?.find(e => e.id === o.id);
  const nameOf = (z: string) => plan.rooms.find(r => r.id === z)?.name ?? (z === 'out' ? 'ngoài trời' : 'khu chưa chia');
  const presets = PRESETS[o.kind], current = presets.findIndex(([a, b]) => a === w && b === h);
  const kinds = o.outer ? KINDS : { door: KINDS.door, arch: KINDS.arch };
  return (
    <section key={o.id}>
      <h2>{o.outer && o.kind === 'door' ? 'Cửa ra ngoài' : KINDS[o.kind]}</h2>
      <p>{nameOf(wall.sides[0])} ↔ {nameOf(wall.sides[1])}</p>
      {o.clash && <p className="warn">Đang đè lên cửa khác trên cùng bức tường.</p>}
      <div className="fields">
        <Choice label="Loại" value={o.kind} options={kinds as Record<OpeningKind, string>}
          onChange={kind => editOpening({ kind, ...DEFAULT_SIZE[kind], style: undefined, mech: undefined, color: undefined })} />
        <label>Cỡ có sẵn
          <select value={current} onChange={e => { const p = presets[+e.target.value]; if (p) editOpening({ w: p[0], h: p[1] }); }}>
            {current < 0 && <option value={-1}>Tự nhập: {w} × {h} cm</option>}
            {presets.map(([a, b], i) => <option key={i} value={i}>{a} × {b} cm{o.kind === 'door' ? `, ${leafCount({ from: 0, to: a, mech: o.mech })} cánh` : ''}</option>)}
          </select>
        </label>
        <NumberField label="Rộng" unit="cm" value={w} min={40} max={Math.floor(wall.to - wall.from) - 10} onCommit={v => editOpening({ w: Math.round(v) })} />
        <NumberField label="Cao" unit="cm" value={h} min={30} max={MAX_TOP - Math.round(o.bottom)} onCommit={v => editOpening({ h: Math.round(v) })} />
        {o.kind === 'window' && <NumberField label="Cách sàn" unit="cm" value={Math.round(o.bottom)} min={1} max={MAX_TOP - 30} onCommit={v => editOpening({ sill: Math.round(v) })} />}
        {o.kind !== 'arch' && <>
          <Choice label="Kiểu mở" value={o.mech} options={{ swing: 'Mở quay', slide: 'Lùa ngang' }} onChange={mech => editOpening({ mech })} />
          {o.kind === 'door' && <Choice label="Kiểu cánh" value={o.style} options={{ flat: 'Gỗ phẳng', panel: 'Gỗ pano', glass: 'Khung kính' }} onChange={style => editOpening({ style })} />}
          <ColorPicker label="Màu cửa" value={o.color} colors={COLORS} onChange={color => editOpening({ color })} />
        </>}
      </div>
      <div className="row">
        {o.kind !== 'arch' && <button type="button" onClick={() => editOpening({ flip: !edit?.flip })}>Đổi bên mở</button>}
        {o.kind !== 'arch' && o.mech === 'swing' && <button type="button" onClick={() => editOpening({ reverse: !edit?.reverse })}>Đổi hướng mở</button>}
        <button type="button" className="danger" onClick={remove}>Xóa cửa</button>
      </div>
    </section>
  );
}

export function AddOpenings({ roomId }: { roomId: string }) {
  const { addOpening, resetOpenings, plan } = useEditor();
  return (
    <div className="row add-openings">
      <button type="button" onClick={() => addOpening(roomId, 'door')}>+ Cửa đi</button>
      <button type="button" onClick={() => addOpening(roomId, 'window')}>+ Cửa sổ</button>
      {plan?.openings?.length ? <button type="button" onClick={resetOpenings}>Đặt lại mọi cửa</button> : null}
    </div>
  );
}
