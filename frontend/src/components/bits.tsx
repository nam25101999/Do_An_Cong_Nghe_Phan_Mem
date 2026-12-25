'use client';
import { BookOpen, Brain, BrainCircuit, Calculator, CalendarDays, Crown, Eye, Flame, Gamepad2, Heart, Infinity as InfinityIcon, Medal, Puzzle, Rocket, Shield, Star, Swords, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { m } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { DIFFICULTY, type Difficulty, type Unlocked } from '@/lib/types';

const ICONS: Record<string, LucideIcon> = { memory: BrainCircuit, brain: Brain, puzzle: Puzzle, calculator: Calculator, eye: Eye, book: BookOpen, swords: Swords, gamepad: Gamepad2, medal: Medal, flame: Flame, zap: Zap, star: Star, calendar: CalendarDays, heart: Heart, infinity: InfinityIcon, trophy: Trophy, crown: Crown, shield: Shield, rocket: Rocket };
export function Icon({ name, className }: { name: string; className?: string }) { const I = ICONS[name] ?? Star; return <I aria-hidden className={cn('size-5', className)} />; }

export const AVATARS: Record<string, [string, string]> = { fox: ['🦊', 'Cáo'], owl: ['🦉', 'Cú'], tiger: ['🐯', 'Hổ'], panda: ['🐼', 'Gấu trúc'], whale: ['🐳', 'Cá voi'], dragon: ['🐲', 'Rồng'], cat: ['🐱', 'Mèo'], robot: ['🤖', 'Rô-bốt'], lion: ['🦁', 'Sư tử'], wolf: ['🐺', 'Sói'], unicorn: ['🦄', 'Kỳ lân'], octopus: ['🐙', 'Bạch tuộc'], eagle: ['🦅', 'Đại bàng'], shark: ['🦈', 'Cá mập'], turtle: ['🐢', 'Rùa'], bee: ['🐝', 'Ong'] };
export function Avatar({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden className={cn('notch grid size-10 shrink-0 place-items-center bg-linear-to-br from-input to-raised text-xl [--n:8px]', className)}>{(AVATARS[name] ?? AVATARS.fox)![0]}</span>;
}
export function PageHead({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>{children && <p className="mt-1.5 max-w-prose text-muted-foreground">{children}</p>}</div>{action}</header>;
}
export function Loading({ rows = 3 }: { rows?: number }) {
  return <div role="status" aria-label="Đang tải" className="grid gap-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>;
}
export function Failed({ error, retry }: { error: Error; retry?: () => void }) {
  return <div role="alert" className="panel grid justify-items-center gap-3 p-8 text-center"><p>{error.message}</p>{retry && <Button variant="outline" onClick={retry}>Thử lại</Button>}</div>;
}
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="grid justify-items-center gap-3 rounded-lg border border-dashed p-8 text-center"><p className="font-semibold">{title}</p>{children}</div>;
}
export function DifficultyTag({ value }: { value: Difficulty }) { const d = DIFFICULTY[value]; return <span className={cn('rounded-sm border px-2 py-0.5 text-xs font-semibold', d.className)}>{d.label}</span>; }
export function Stat({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: string; className?: string }) {
  return <div className="panel p-4 sm:p-5"><p className="text-sm text-muted-foreground">{label}</p><p className={cn('mt-1 font-display text-2xl font-bold tabular-nums', className)}>{value}</p>{hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}</div>;
}
export function Bar({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const p = max ? Math.min(100, (value / max) * 100) : 0;
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-background/80 ring-1 ring-border ring-inset"><div className={cn('h-full rounded-full bg-electric transition-[width] duration-700 ease-out', className)} style={{ width: `${p}%` }} /></div>;
}
// Hình đố dạng lưới ký hiệu: ô cách nhau bằng dấu cách, hàng cách nhau bằng "/".
export function Figure({ value }: { value: string }) {
  return <div role="img" aria-label={`Hình: ${value.replaceAll('/', ', hàng tiếp theo:')}`} className="mx-auto grid w-fit gap-1.5 font-mono">
    {value.split('/').map((row, y) => <div key={y} className="flex justify-center gap-1.5">{row.trim().split(/\s+/).map((cell, x) =>
      <span key={x} className={cn('grid h-11 min-w-11 place-items-center rounded-md px-2 text-2xl sm:h-14 sm:min-w-14 sm:text-3xl', /^[+=×−]$/.test(cell) ? 'min-w-6 px-0 text-muted-foreground sm:min-w-8' : cell === '?' ? 'border-2 border-dashed border-electric font-bold text-electric' : 'bg-raised')}>{cell}</span>)}</div>)}
  </div>;
}
export function UnlockedList({ items }: { items: Unlocked[] }) {
  if (!items.length) return null;
  return <section className="grid gap-2"><h2 className="text-lg font-semibold">Thành tựu vừa mở</h2><div className="grid gap-2 sm:grid-cols-2">{items.map((u, i) =>
    <m.div key={u.code} initial={{ opacity: 0, scale: 0.7, rotateX: 60 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.25 + i * 0.15 }} className="sheen relative flex items-center gap-3 overflow-hidden rounded-lg border border-gold/45 bg-gold/10 p-3.5"><span className="relative grid size-13 shrink-0 place-items-center"><m.span aria-hidden initial={{ opacity: 0.9, scale: 0.4 }} animate={{ opacity: 0, scale: 2 }} transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 + i * 0.15 }} className="absolute inset-0 rounded-full border-2 border-gold" /><span className="notch grid size-13 place-items-center bg-linear-to-br from-gold to-[#d98f1c] text-background [--n:10px]"><Icon name={u.icon} className="size-7" /></span></span><div className="min-w-0 flex-1"><p className="font-semibold">{u.name}</p><p className="text-sm text-muted-foreground">{u.description}</p></div><span className="font-display text-sm font-bold whitespace-nowrap text-warn">+{u.xpReward} XP</span></m.div>)}</div></section>;
}
