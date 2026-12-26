import { useId } from 'react';
import { TIERS, tierIndex } from '@/lib/rank';
import { cn } from '@/lib/utils';

const CREST = ['m24 30 8 5 8-5', 'm24 26 8 5 8-5M24 34l8 5 8-5', 'm24 22 8 5 8-5M24 29l8 5 8-5M24 36l8 5 8-5'];
// Huy hiệu hạng: khiên lục giác có khối. Bậc càng cao càng thêm cánh; ba bậc đầu dùng vạch, ba bậc sau dùng đá quý, ngôi sao và vương miện.
export function RankBadge({ tier, className, fx }: { tier: string; className?: string; fx?: boolean }) {
  const id = useId(), i = tierIndex(tier), t = TIERS[i]!, wing = `url(#${id}w)`, feathers = ['M13 20 1 10l4 14 8 5Z', 'M13 28 0 24l6 12 9 2Z', 'M14 37 5 38l7 8 8-1Z'].slice(0, Math.max(0, i - 1));
  const half = <g fill={wing}>{feathers.map(d => <path key={d} d={d} />)}</g>;
  return <svg viewBox="0 0 64 64" role="img" aria-label={`Hạng ${t.name}`} className={cn('size-12 shrink-0', className)} style={fx ? { filter: `drop-shadow(0 0 ${5 + i * 2}px color-mix(in srgb, ${t.light} ${35 + i * 8}%, transparent))` } : undefined}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset=".25" stopColor={t.light} /><stop offset="1" stopColor={t.dark} /></linearGradient><linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={t.light} /><stop offset="1" stopColor={t.dark} /></linearGradient>{fx && <clipPath id={`${id}c`}><path d="m32 5 21 11v24L32 60 11 40V16z" /></clipPath>}</defs>
    {half}<g transform="matrix(-1 0 0 1 64 0)">{half}</g>
    <path d="m32 5 21 11v24L32 60 11 40V16z" fill={`url(#${id})`} /><path d="M32 10 16 18.500V38l16 15.500z" fill={`color-mix(in srgb, ${t.dark} 55%, #0d1022)`} /><path d="m32 10 16 8.500V38L32 53.500z" fill={`color-mix(in srgb, ${t.dark} 28%, #0d1022)`} />
    {i < 3 ? <path d={CREST[i]} fill="none" stroke={`url(#${id})`} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /> : i === 3 ? <><path d="m32 18 10 11-10 16-10-16z" fill={t.light} /><path d="m32 18 10 11H22z" fill="#fff" fillOpacity=".55" /><path d="M32 29v16l10-16z" fill={t.dark} fillOpacity=".55" /></>
      : i === 4 ? <><path d="M24 19h16l6 9-14 18-14-18z" fill={t.light} /><path d="M24 19h16l6 9H18z" fill="#fff" fillOpacity=".5" /><path d="m27 28 5 18 5-18z" fill="#fff" fillOpacity=".55" /><path d="m37 28-5 18 14-18z" fill={t.dark} fillOpacity=".6" /></>
        : <><path d="m18 22 7 7 7-12 7 12 7-7-4 20H22z" fill={t.light} /><path d="m32 17 7 12 7-7-4 20H32z" fill={t.dark} fillOpacity=".45" /><path d="m32 28 4 5-4 6-4-6z" fill="#ffc857" /><path d="M23 45h18v3H23z" fill={t.light} /></>}
    {fx && <g clipPath={`url(#${id}c)`}><path d="M-30-6h11L4 70H-9z" fill="#fff" fillOpacity=".4" className="badge-glint" /></g>}
  </svg>;
}
