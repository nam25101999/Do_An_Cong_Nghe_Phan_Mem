import { useState } from 'react';
import { Modal } from '../../../shared/Modal';
import { ROOM_TYPES, TEMPLATES } from '../model/catalog';
import { areaM2 } from '../model/geometry';
import { createPlan } from '../model/plan';
import { useEditor } from '../model/store';

const formOf = (key: string) => {
  const t = TEMPLATES[key]!;
  return { key, w: String(t.w / 100), h: String(t.h / 100), area: String(+areaM2(t).toFixed(2)) };
};

export function StartDialog({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const startPlan = useEditor(s => s.startPlan);
  const [form, setForm] = useState(() => formOf('ong'));

  function edit(field: 'w' | 'h' | 'area', text: string) {
    const next = { ...form, [field]: text }, w = parseFloat(next.w), h = parseFloat(next.h), a = parseFloat(next.area);
    if (field === 'area') { if (w > 0 && a > 0) next.h = String(+(a / w).toFixed(2)); }
    else if (w > 0 && h > 0) next.area = String(+(w * h).toFixed(2));
    setForm(next);
  }

  return (
    <Modal label="Tạo nhà mới" onClose={onClose}>
      <form onSubmit={e => {
        e.preventDefault();
        startPlan(createPlan(TEMPLATES[form.key]!, Math.round(+form.w * 100), Math.round(+form.h * 100)));
        onDone();
      }}>
        <h1>Bắt đầu từ căn nhà của bạn</h1>
        <p>Chọn mẫu gần giống nhất rồi sửa kích thước. Các phòng sẽ co giãn theo.</p>
        <div className="templates">
          {Object.entries(TEMPLATES).map(([key, t]) => (
            <button type="button" key={key} aria-pressed={key === form.key} onClick={() => setForm(formOf(key))}>
              <svg viewBox={`-8 -8 ${t.w + 16} ${t.h + 16}`} aria-hidden="true">
                <g stroke="var(--ink)" strokeWidth={12}>
                  <rect width={t.w} height={t.h} fill="#fff" />
                  {t.rooms.map(([type, x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={ROOM_TYPES[type].color} />)}
                </g>
              </svg>
              {t.name}
            </button>
          ))}
        </div>
        <div className="fields">
          <label>Chiều rộng (m)<input type="number" min={2} max={50} step={0.01} required value={form.w} onChange={e => edit('w', e.target.value)} /></label>
          <label>Chiều dài (m)<input type="number" min={2} max={50} step={0.01} required value={form.h} onChange={e => edit('h', e.target.value)} /></label>
          <label>Diện tích (m²)<input type="number" min={4} max={2500} step="any" required value={form.area} onChange={e => edit('area', e.target.value)} /></label>
        </div>
        <div className="row">
          <button className="primary" type="submit">Tạo mặt bằng</button>
          {onClose && <button type="button" onClick={onClose}>Đóng</button>}
        </div>
      </form>
    </Modal>
  );
}
