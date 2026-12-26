'use client';
import { BookOpen, Brain, BrainCircuit, Calculator, CalendarDays, ChevronRight, Crown, Eye, Flame, Gamepad2, Heart, Infinity as InfinityIcon, Medal, Puzzle, Rocket, Shield, Star, Swords, TriangleAlert, Trophy, Zap, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { AvatarArt } from '@/components/avatar-art';
import { m } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { DIFFICULTY, type Difficulty, type Unlocked } from '@/lib/types';

const ICONS: Record<string, LucideIcon> = { memory: BrainCircuit, brain: Brain, puzzle: Puzzle, calculator: Calculator, eye: Eye, book: BookOpen, swords: Swords, gamepad: Gamepad2, medal: Medal, flame: Flame, zap: Zap, star: Star, calendar: CalendarDays, heart: Heart, infinity: InfinityIcon, trophy: Trophy, crown: Crown, shield: Shield, rocket: Rocket };
export function Icon({ name, className }: { name: string; className?: string }) { const I = ICONS[name] ?? Star; return <I aria-hidden className={cn('size-5', className)} />; }

export function Avatar({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden className={cn('octa grid size-10 shrink-0 overflow-hidden', className)}><AvatarArt name={name} /></span>;
}
// Đầu trang: tên trang kiểu bảng đấu trường, hình minh họa riêng (nếu có) tan dần vào nền. Màu nhấn lấy từ --tone.
export function PageHead({ title, children, action, art }: { title: string; children?: React.ReactNode; action?: React.ReactNode; art?: React.ReactNode }) {
  return <header className={cn('relative mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4', art && 'sm:min-h-44 sm:pt-4')}>
    {art && <div aria-hidden className="pointer-events-none absolute -top-10 right-0 -z-10 h-64 w-96 max-w-full opacity-90 mask-radial-from-40% mask-radial-to-72% max-sm:hidden">{art}</div>}
    <div className={cn('min-w-0', art && 'self-center sm:max-w-[62%]')}><h1 className="title text-4xl sm:text-6xl">{title}</h1><span aria-hidden className="mt-2 block h-1 w-20 -skew-x-24 bg-linear-to-r from-tone to-transparent" />{children && <p className="mt-3 max-w-prose text-muted-foreground">{children}</p>}{art && action && <div className="mt-5">{action}</div>}</div>{!art && action && <div className="max-w-full">{action}</div>}</header>;
}
export function SectionHead({ title, href, link, note, className }: { title: string; href?: string; link?: string; note?: React.ReactNode; className?: string }) {
  return <div className={cn('mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1', className)}><h2 className="title tick text-2xl sm:text-3xl">{title}</h2>{note}{href && <Link href={href} className="group flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-violet-soft hover:text-foreground">{link}<ChevronRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}</div>;
}
export function Loading({ rows = 3 }: { rows?: number }) {
  return <div role="status" aria-label="Đang tải" className="grid gap-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>;
}
export function Failed({ error, retry }: { error: Error; retry?: () => void }) {
  return <div role="alert" className="plate grid justify-items-center gap-3 p-8 text-center [--tone:var(--bad)]"><TriangleAlert aria-hidden className="size-9 text-bad" /><p>{error.message}</p>{retry && <Button variant="outline" onClick={retry}>Thử lại</Button>}</div>;
}
// Ba lục giác rỗng: dấu hiệu chung cho chỗ chưa có dữ liệu.
const EmptyArt = () => <svg viewBox="0 0 96 48" aria-hidden className="h-12 w-24"><g fill="none" stroke="var(--input)" strokeWidth="2"><path d="m22 14 12 7v14l-12 7-12-7V21z" strokeDasharray="4 4" /><path d="m74 14 12 7v14l-12 7-12-7V21z" strokeDasharray="4 4" /></g><path d="m48 4 16 9v19l-16 9-16-9V13z" fill="var(--raised)" stroke="var(--tone)" strokeWidth="2" /><path d="M43 19a5 5 0 1 1 7 5q-2 1-2 3M48 31v.500" fill="none" stroke="var(--foreground)" strokeWidth="2.500" strokeLinecap="round" /></svg>;
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="well grid justify-items-center gap-3 rounded-xl px-6 py-9 text-center"><EmptyArt /><p className="font-display text-xl font-bold">{title}</p>{children}</div>;
}
export function DifficultyTag({ value }: { value: Difficulty }) { const d = DIFFICULTY[value]; return <span className={cn('rounded-sm border bg-background/55 px-2 py-0.5 text-xs font-semibold', d.className)}>{d.label}</span>; }
export function Stat({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: string; className?: string }) {
  return <div className="panel relative overflow-hidden p-4 sm:p-5"><span aria-hidden className="absolute inset-y-3 left-0 w-0.75 rounded-r bg-tone" /><p className="text-sm text-muted-foreground">{label}</p><p className={cn('mt-0.5 font-display text-3xl font-bold tabular-nums', className)}>{value}</p>{hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}</div>;
}
export function Bar({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const p = max ? Math.min(100, (value / max) * 100) : 0;
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} className="well h-2.5 -skew-x-18 overflow-hidden rounded-[3px]"><div className={cn('h-full bg-electric shadow-[inset_0_1px_0_rgb(255_255_255/.45)] transition-[width] duration-700 ease-out', className)} style={{ width: `${p}%` }} /></div>;
}
// Hình đố dạng lưới ký hiệu: ô cách nhau bằng dấu cách, hàng cách nhau bằng "/".
export function Figure({ value }: { value: string }) {
  return <div role="img" aria-label={`Hình: ${value.replaceAll('/', ', hàng tiếp theo:')}`} className="mx-auto grid w-fit gap-1.5 font-mono">
    {value.split('/').map((row, y) => <div key={y} className="flex justify-center gap-1.5">{row.trim().split(/\s+/).map((cell, x) =>
      <span key={x} className={cn('grid h-11 min-w-11 place-items-center rounded-md px-2 text-2xl sm:h-14 sm:min-w-14 sm:text-3xl', /^[+=×−]$/.test(cell) ? 'min-w-6 px-0 text-muted-foreground sm:min-w-8' : cell === '?' ? 'border-2 border-dashed border-cyan font-bold text-cyan' : 'bg-linear-to-b from-input/70 to-raised shadow-[inset_0_1px_0_rgb(255_255_255/.14)]')}>{cell}</span>)}</div>)}
  </div>;
}
export function UnlockedList({ items }: { items: Unlocked[] }) {
  if (!items.length) return null;
  return <section className="grid gap-3 [--tone:var(--gold)]"><h2 className="title tick text-2xl">Thành tựu vừa mở</h2><div className="grid gap-3 sm:grid-cols-2">{items.map((u, i) =>
    <m.div key={u.code} initial={{ opacity: 0, scale: 0.7, rotateX: 60 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.25 + i * 0.15 }} className="plate flex items-center gap-4 p-4"><Medallion icon={u.icon} on burst={i} className="size-16" /><div className="min-w-0 flex-1"><p className="font-display text-xl leading-tight font-bold">{u.name}</p><p className="text-sm text-muted-foreground">{u.description}</p></div><span className="font-display text-lg font-bold whitespace-nowrap text-gold">+{u.xpReward} XP</span></m.div>)}</div></section>;
}
// Huy chương thành tựu: lục giác hai lớp có khối. on: đã mở; burst: vòng sáng lan ra lúc vừa mở, số là thứ tự.
export function Medallion({ icon, on, burst, className }: { icon: string; on?: boolean; burst?: number; className?: string }) {
  return <span className={cn('relative grid size-16 shrink-0 place-items-center', on && 'drop-shadow-[0_0_12px_rgb(255_200_87/.35)]', className)}>
    {burst !== undefined && <m.span aria-hidden initial={{ opacity: 0.9, scale: 0.4 }} animate={{ opacity: 0, scale: 2 }} transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 + burst * 0.15 }} className="absolute inset-0 rounded-full border-2 border-gold" />}
    <span className={cn('hex absolute inset-0', on ? 'bg-linear-to-br from-[#fff3cf] via-gold to-[#a8650f]' : 'bg-input')} /><span className={cn('hex absolute inset-[7%]', on ? 'bg-linear-to-b from-[#8a4f0c] to-[#3d1f08]' : 'bg-deep')} /><span className={cn('hex absolute inset-[15%]', on ? 'sheen-loop bg-linear-to-br from-[#ffe9b0] to-[#e39a22]' : 'bg-raised')} />
    <Icon name={icon} className={cn('relative size-[42%]', on ? 'text-[#3d1f08]' : 'text-muted-foreground')} /></span>;
}
