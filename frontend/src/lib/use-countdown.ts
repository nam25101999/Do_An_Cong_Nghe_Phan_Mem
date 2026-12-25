'use client';
import { useEffect, useRef, useState } from 'react';

// Đếm lùi theo số mili giây máy chủ báo, không phụ thuộc đồng hồ của máy người chơi.
export function useCountdown(remainingMs: number | null, key: string, onEnd?: () => void) {
  const [left, setLeft] = useState(remainingMs ?? 0), end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (remainingMs === null) return;
    const deadline = performance.now() + remainingMs;
    const tick = () => { const now = Math.max(0, deadline - performance.now()); setLeft(now); if (!now) { clearInterval(timer); end.current?.(); } };
    const timer = setInterval(tick, 100);
    tick();
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đặt lại đồng hồ khi sang câu mới
  }, [key]);
  return left;
}
