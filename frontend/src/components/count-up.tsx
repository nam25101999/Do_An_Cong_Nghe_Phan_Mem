'use client';
import { useEffect, useRef, useState } from 'react';
import { num } from '@/lib/types';

// Số chạy từ giá trị cũ đến giá trị mới. Chỉ là hiệu ứng nhìn; trình đọc màn hình đọc thẳng số cuối.
export function CountUp({ value, from, ms = 500, className }: { value: number; from?: number; ms?: number; className?: string }) {
  const [shown, setShown] = useState(from ?? value), last = useRef(from ?? value);
  useEffect(() => {
    const start = last.current, delta = value - start; last.current = value;
    if (!delta || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    let frame = 0; const began = performance.now();
    const step = (now: number) => { const p = Math.min(1, (now - began) / ms); setShown(Math.round(start + delta * (1 - (1 - p) ** 3))); if (p < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); setShown(value); };
  }, [value, ms]);
  return <span className={className}><span aria-hidden>{num(shown)}</span><span className="sr-only">{num(value)}</span></span>;
}
