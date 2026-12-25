import { useState } from 'react';
import { toast } from '../../../shared/toast';
import { areaM2, clamp } from '../model/geometry';
import { MAX_ROOM, MIN_ROOM } from '../model/plan';
import type { Size } from '../model/types';

interface FieldProps { label: string; value: string; numeric?: boolean; maxLength?: number; onCommit: (text: string) => void }

// Chỉ áp dụng khi rời ô hoặc nhấn Enter, để gõ dở "1" của "15" không làm nhảy bản vẽ.
export function Field({ label, value, numeric, maxLength, onCommit }: FieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft);
    setDraft(null);
  };
  return (
    <label>{label}
      <input type={numeric ? 'number' : 'text'} step="any" maxLength={maxLength} value={draft ?? value}
        onChange={e => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setDraft(null); }} />
    </label>
  );
}

interface NumberProps { label: string; value: number; min: number; max: number; unit: string; onCommit: (v: number) => void }
export function NumberField({ value, min, max, unit, onCommit, label }: NumberProps) {
  return <Field label={`${label} (${unit})`} value={String(value)} numeric onCommit={text => {
    const v = parseFloat(text);
    if (!(v > 0)) return toast('Kích thước phải là số lớn hơn 0');
    const ok = clamp(v, min, max);
    if (ok !== v) toast(`${label} từ ${min} đến ${max} ${unit}`);
    onCommit(ok);
  }} />;
}

export function SizeFields({ size, onChange }: { size: Size; onChange: (s: Partial<Size>) => void }) {
  const limits = { min: MIN_ROOM / 100, max: MAX_ROOM / 100, unit: 'm' };
  const cm = (m: number) => Math.round(m * 100);
  return (
    <>
      <NumberField label="Chiều rộng" value={size.w / 100} {...limits} onCommit={v => onChange({ w: cm(v) })} />
      <NumberField label="Chiều dài" value={size.h / 100} {...limits} onCommit={v => onChange({ h: cm(v) })} />
      <Field label="Diện tích (m²), sửa sẽ đổi chiều dài" value={String(+areaM2(size).toFixed(2))} numeric onCommit={text => {
        const h = Math.round(parseFloat(text) * 10000 / size.w);
        if (!(h > 0)) return toast('Diện tích phải là số lớn hơn 0');
        const ok = clamp(h, MIN_ROOM, MAX_ROOM);
        if (ok !== h) toast(`Chiều dài từ ${limits.min} đến ${limits.max} m`);
        onChange({ h: ok });
      }} />
    </>
  );
}
