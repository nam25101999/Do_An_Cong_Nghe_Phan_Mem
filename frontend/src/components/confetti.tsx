'use client';
import { useState } from 'react';

const COLORS = ['var(--primary)', 'var(--electric)', 'var(--good)', 'var(--gold)', 'var(--bad)'];
export function Confetti() {
  const [bits] = useState(() => Array.from({ length: 44 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.7, time: 1.8 + Math.random() * 1.4, turn: Math.random() * 720 - 360, color: COLORS[i % 5] })));
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden">{bits.map((b, i) => <span key={i} className="absolute -top-4 h-3.5 w-2 rounded-[1px]" style={{ left: `${b.left}%`, background: b.color, animation: `fall ${b.time}s ${b.delay}s cubic-bezier(.3,.4,.7,1) both`, ['--turn' as string]: `${b.turn}deg` }} />)}</div>;
}
