'use client';
import { Crosshair, Flame, Gamepad2, Trophy } from 'lucide-react';
import Link from 'next/link';
import { Bar } from '../bits';
import { CountUp } from '../count-up';
import { FramedAvatar } from '../framed-avatar';
import { RankBadge } from '../rank-badge';
import { Skeleton } from '../ui/skeleton';
import { XpProgress } from '../xp-progress';
import { num, percent, type Me, type Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Fact({ icon: I, label, value, hint, tone }: { icon: typeof Flame; label: string; value: React.ReactNode; hint: string; tone: string }) {
  return <div className={cn('well relative overflow-hidden rounded-lg p-3.5 sm:p-4', tone)}><I aria-hidden className="absolute -right-3 -bottom-3 size-20 text-tone opacity-14" /><dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><I aria-hidden className="size-4 shrink-0 text-tone" />{label}</dt><dd className="mt-1.5 font-display text-4xl leading-none font-bold tabular-nums">{value}</dd><dd className="mt-1.5 text-xs text-muted-foreground">{hint}</dd></div>;
}
// Thẻ đấu thủ: khung hạng, cấp, tiến độ và chỉ số thi đấu.
export function Overview({ me, profile: p, failed }: { me: Me; profile?: Profile; failed: boolean }) {
  const s = p?.stats, matches = s ? s.wins + s.losses + s.draws : 0, next = p?.tierInfo.next;
  return <section aria-label="Hồ sơ của bạn" className="plate grid gap-6 p-5 [--c:30px] [--tone:var(--neon)] sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-9">
    <div className="flex items-center gap-5 sm:gap-8"><Link href={`/profile/${me.username}`} aria-label={`Cấp ${me.level}, xem hồ sơ của bạn`} className="relative mt-2 shrink-0"><FramedAvatar player={me} className="size-24 sm:size-40" /><span aria-hidden className="hex absolute -bottom-3 left-1/2 grid h-10 w-9 -translate-x-1/2 place-items-center bg-linear-to-b from-neon to-[#4a21b8] font-display text-xl leading-none font-extrabold sm:h-12 sm:w-11 sm:text-2xl">{me.level}</span></Link>
      <div className="min-w-0 flex-1"><h2 className="truncate font-display text-3xl leading-tight font-extrabold sm:text-5xl">{me.displayName}</h2>
        <div className="mt-2 flex items-center gap-3"><RankBadge fx tier={me.tier} className="size-12 sm:size-14" /><div className="min-w-0 flex-1 leading-tight"><p className="flex flex-wrap items-baseline gap-x-2"><span className="font-display text-xl font-bold sm:text-2xl">Hạng {me.tier}</span><span className="text-sm text-muted-foreground">{num(me.rating)} điểm</span></p>{p && next && <><div className="mt-1.5 max-w-56"><Bar label={`Tiến độ lên hạng ${next.name}`} value={me.rating - p.tierInfo.min} max={next.at - p.tierInfo.min} className="bg-gold" /></div><p className="mt-1 text-xs text-muted-foreground">Còn {num(next.at - me.rating)} điểm lên {next.name}</p></>}</div></div>
        <div className="mt-4 max-w-lg max-sm:hidden"><XpProgress me={me} /></div></div></div><div className="sm:hidden"><XpProgress me={me} /></div>
    {s ? <dl className="grid grid-cols-2 gap-3"><Fact icon={Trophy} tone="[--tone:var(--gold)]" label="Tỉ lệ thắng" value={percent(s.wins, matches)} hint={matches ? `${num(s.wins)} thắng, ${num(s.losses)} thua, ${num(s.draws)} hòa` : 'Chưa đấu hạng'} /><Fact icon={Crosshair} tone="[--tone:var(--good)]" label="Độ chính xác" value={percent(s.correctAnswers, s.totalAnswers)} hint={`${num(s.totalAnswers)} câu đã trả lời`} /><Fact icon={Gamepad2} tone="[--tone:var(--electric)]" label="Đã chơi" value={<CountUp value={s.gamesPlayed} />} hint="ván, mọi chế độ" /><Fact icon={Flame} tone="[--tone:var(--bad)]" label="Chuỗi ngày" value={me.streak} hint={`dài nhất ${s.longestStreak} ngày`} /></dl>
      : failed ? <p className="text-sm text-muted-foreground">Chưa tải được số liệu của bạn.</p> : <Skeleton className="h-52" />}
  </section>;
}
