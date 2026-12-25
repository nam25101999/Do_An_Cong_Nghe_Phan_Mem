'use client';
import { useEffect, useState } from 'react';

const two = (n: number) => String(n).padStart(2, '0');
// Đồng hồ đếm ngược đến một thời điểm, dạng giờ : phút : giây.
export function Countdown({ at, label, onEnd }: { at: string; label: string; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now()), s = Math.max(0, Math.ceil((Date.parse(at) - now) / 1000)), parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!s) onEnd(); }, [s, onEnd]);
  return <div className="flex items-center gap-2.5"><span className="text-sm text-muted-foreground">{label}</span><span role="timer" aria-live="off" aria-label={`${label} ${parts[0]} giờ ${parts[1]} phút`} className="flex gap-1 font-display font-bold tabular-nums">{parts.map((p, i) => <span key={i} className="rounded-sm bg-background/70 px-1.5 py-0.5 ring-1 ring-border">{two(p)}</span>)}</span></div>;
}
