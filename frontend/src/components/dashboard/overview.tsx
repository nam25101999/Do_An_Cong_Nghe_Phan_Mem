'use client';
import { Flame, Swords, Target } from 'lucide-react';
import Link from 'next/link';
import { Avatar, Bar } from '../bits';
import { CountUp } from '../count-up';
import { RankBadge } from '../rank-badge';
import { Skeleton } from '../ui/skeleton';
import { num, percent, type Me, type Profile } from '@/lib/types';

function Fact({ icon: I, label, value, hint, tone }: { icon: typeof Flame; label: string; value: React.ReactNode; hint: string; tone: string }) {
  return <div className="min-w-0"><dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><I aria-hidden className={`size-4 shrink-0 ${tone}`} />{label}</dt><dd className="mt-1 font-display text-2xl leading-none font-bold tabular-nums sm:text-3xl">{value}</dd><dd className="mt-1.5 text-xs text-muted-foreground">{hint}</dd></div>;
}
export function Overview({ me, profile: p, failed }: { me: Me; profile?: Profile; failed: boolean }) {
  const s = p?.stats, matches = s ? s.wins + s.losses + s.draws : 0, next = p?.tierInfo.next;
  return <section aria-label="Hồ sơ của bạn" className="panel grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
    <div className="flex items-center gap-4 sm:gap-6"><Link href={`/profile/${me.username}`} aria-label="Xem hồ sơ của bạn" className="shrink-0"><span className="notch block bg-linear-to-br from-primary to-electric p-0.5 [--n:18px]"><Avatar name={me.avatar} className="size-20 text-5xl [--n:17px] sm:size-28 sm:text-7xl" /></span></Link>
      <div className="min-w-0 flex-1"><h1 className="truncate text-2xl font-bold sm:text-4xl">{me.displayName}</h1>
        <div className="mt-2 flex items-center gap-2.5"><RankBadge tier={me.tier} className="size-9 sm:size-11" /><p className="leading-tight"><span className="font-semibold">Hạng {me.tier}</span><span className="block text-sm text-muted-foreground">{num(me.rating)} điểm{next && <span className="max-sm:hidden">, còn {num(next.at - me.rating)} là lên {next.name}</span>}</span></p></div>
        <div className="mt-4 max-w-md"><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">Cấp {me.level}</span><span className="text-muted-foreground tabular-nums">{num(me.xp - me.levelXp)} / {num(me.nextLevelXp - me.levelXp)} XP</span></div><Bar label="Tiến độ lên cấp" value={me.xp - me.levelXp} max={me.nextLevelXp - me.levelXp} className="bg-linear-to-r from-primary to-electric" /></div></div></div>
    {s ? <dl className="grid grid-cols-3 gap-4 border-t pt-5 sm:gap-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10"><Fact icon={Target} tone="text-good" label="Thắng" value={percent(s.wins, matches)} hint={matches ? `${num(s.wins)} trên ${num(matches)} trận hạng` : 'Chưa đấu hạng'} /><Fact icon={Swords} tone="text-electric" label="Đã chơi" value={<CountUp value={s.gamesPlayed} />} hint="ván, mọi chế độ" /><Fact icon={Flame} tone="text-gold" label="Chuỗi" value={me.streak} hint={`ngày, dài nhất ${s.longestStreak}`} /></dl>
      : failed ? <p className="text-sm text-muted-foreground">Chưa tải được số liệu của bạn.</p> : <Skeleton className="h-20 w-full lg:w-80" />}
  </section>;
}
