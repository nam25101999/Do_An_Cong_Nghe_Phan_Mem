import { useId } from 'react';
import { TIERS, tierIndex } from '@/lib/rank';
import { cn } from '@/lib/utils';

// Huy hiệu hạng: khiên vát góc, số vạch tăng theo bậc, hai bậc cao nhất có viên đá ở giữa.
export function RankBadge({ tier, className, fx }: { tier: string; className?: string; fx?: boolean }) {
  const id = useId(), i = tierIndex(tier), t = TIERS[i]!, bars = (i % 3) + 1;
  return <svg viewBox="0 0 48 54" role="img" aria-label={`Hạng ${t.name}`} className={cn('size-12 shrink-0', className)} style={fx ? { filter: `drop-shadow(0 0 ${6 + i * 2}px color-mix(in srgb, ${t.light} ${30 + i * 8}%, transparent))` } : undefined}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t.light} /><stop offset="1" stopColor={t.dark} /></linearGradient>{fx && <clipPath id={`${id}c`}><path d="M9 3h36v30L24 51 3 33V9z" /></clipPath>}</defs>
    <path d="M9 3h36v30L24 51 3 33V9z" fill={`url(#${id})`} /><path d="M11 7h30v24L24 45.500 7 31V11z" fill="#11162d" fillOpacity=".82" />
    {i >= 3 && <path d="m24 11 5 5-5 6-5-6z" fill={t.light} />}
    {Array.from({ length: bars }, (_, k) => <path key={k} d={`M14 ${(i >= 3 ? 27 : 24) + k * 5}l10 5 10-5`} fill="none" stroke={t.light} strokeWidth="2.800" strokeLinejoin="round" strokeLinecap="round" transform={`translate(0 ${-(bars - 1) * 2.5})`} />)}
    {fx && <g clipPath={`url(#${id}c)`}><path d="M-24-6h11L-1 60h-11z" fill="#fff" fillOpacity=".35" className="badge-glint" /></g>}
  </svg>;
}
