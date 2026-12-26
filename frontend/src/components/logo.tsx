import Link from 'next/link';
import { useId } from 'react';
import { cn } from '@/lib/utils';

function Emblem() {
  const id = useId();
  return <svg viewBox="0 0 48 48" aria-hidden className="size-10 shrink-0 drop-shadow-[0_0_10px_rgb(139_69_255/.65)]"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c09bff" /><stop offset=".5" stopColor="#8b45ff" /><stop offset="1" stopColor="#42a5ff" /></linearGradient></defs>
    <path d="M24 1 44 12.500v23L24 47 4 35.500v-23z" fill={`url(#${id})`} /><path d="M24 5.500 40 14.700v18.600L24 42.500 8 33.300V14.700z" fill="#0d1022" />
    {/* Nửa trái là nếp não, nửa phải là mạch điện, tia chớp ở giữa. */}
    <g fill="none" stroke={`url(#${id})`} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c-4-1-7 2-6 5-4 1-4 6-1 8-1 4 2 7 6 7" /><path d="M29 14h4v5h3M32 25h4M29 34h4v-5" /></g><path d="M26.500 11 18 26h5l-2 11 9.500-15H25z" fill="#fff" /></svg>;
}
// compact: màn hình nhỏ chỉ hiện biểu tượng để nhường chỗ cho điều hướng.
export const Logo = ({ href = '/', compact }: { href?: string; compact?: boolean }) => <Link href={href} aria-label="Brain Arena" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"><Emblem /><span className={cn('title text-[1.35rem] leading-none tracking-wide', compact && 'max-[379px]:hidden md:max-xl:hidden')}>Brain<span className="text-neon"> Arena</span></span></Link>;
