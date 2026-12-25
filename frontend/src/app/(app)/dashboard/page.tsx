'use client';
import Link from 'next/link';
import { Analytics } from '@/components/dashboard/analytics';
import { DailyCard } from '@/components/dashboard/daily-card';
import { Hero } from '@/components/dashboard/hero';
import { Modes } from '@/components/dashboard/modes';
import { Overview } from '@/components/dashboard/overview';
import { TopPlayers } from '@/components/dashboard/top-players';
import { Warmup } from '@/components/dashboard/warmup';
import { HistoryList } from '@/components/history-list';
import { Missions } from '@/components/missions';
import { useProfile } from '@/lib/queries';
import { useMe } from '@/lib/use-me';

export default function Dashboard() {
  const me = useMe().data!, profile = useProfile(me.username, true);
  return <div className="grid gap-8 lg:gap-10">
    <Overview me={me} profile={profile.data} failed={!!profile.error} />
    <div className="grid gap-4 lg:grid-cols-[1.75fr_1fr]"><Hero /><DailyCard /></div>
    <Modes me={me} profile={profile.data} />
    <div className="grid items-start gap-4 lg:grid-cols-[1.75fr_1fr]"><div id="nhiem-vu" className="grid scroll-mt-24 gap-4"><Missions /><Warmup /></div><TopPlayers me={me.username} /></div>
    <section><h2 className="mb-4 text-2xl font-bold">Phong độ của bạn</h2><Analytics profile={profile.data} /></section>
    <section><div className="mb-4 flex items-baseline justify-between"><h2 className="text-2xl font-bold">Ván gần đây</h2><Link href={`/profile/${me.username}`} className="text-sm font-semibold text-violet-soft underline-offset-4 hover:underline">Xem tất cả</Link></div><HistoryList limit={5} /></section>
  </div>;
}
