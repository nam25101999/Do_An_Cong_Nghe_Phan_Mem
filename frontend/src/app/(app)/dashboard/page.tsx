'use client';
import Link from 'next/link';
import { Analytics } from '@/components/dashboard/analytics';
import { DailyCard } from '@/components/dashboard/daily-card';
import { Hero } from '@/components/dashboard/hero';
import { Modes } from '@/components/dashboard/modes';
import { Overview } from '@/components/dashboard/overview';
import { Showcase } from '@/components/dashboard/showcase';
import { TopPlayers } from '@/components/dashboard/top-players';
import { Warmup } from '@/components/dashboard/warmup';
import { WeekStats } from '@/components/dashboard/week-stats';
import { FriendActivity } from '@/components/friends';
import { HistoryList } from '@/components/history-list';
import { Missions } from '@/components/missions';
import { Reveal } from '@/components/motion';
import { useProfile } from '@/lib/queries';
import { useMe } from '@/lib/use-me';

const Head = ({ title, href, link }: { title: string; href?: string; link?: string }) => <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-2xl font-bold">{title}</h2>{href && <Link href={href} className="text-sm font-semibold whitespace-nowrap text-violet-soft underline-offset-4 hover:underline">{link}</Link>}</div>;
const SPLIT = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-4';
// Thứ tự: mình là ai, chơi gì ngay, rồi mới đến thành tích và số liệu.
export default function Dashboard() {
  const me = useMe().data!, profile = useProfile(me.username, true);
  const played = !!profile.data?.stats.gamesPlayed; // chưa chơi ván nào thì các khối số liệu toàn số 0, không có gì để xem
  return <div className="grid gap-8 lg:gap-10">
    <Reveal><Overview me={me} profile={profile.data} failed={!!profile.error} /></Reveal>
    <Reveal order={1} className="grid gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]"><Hero /><DailyCard /></Reveal>
    <Reveal order={2}><Modes me={me} profile={profile.data} /></Reveal>
    <Reveal order={3} id="nhiem-vu" className="scroll-mt-24"><Missions /></Reveal>
    <Reveal order={4} className={SPLIT}><section><Head title="Ván gần đây" href={`/profile/${me.username}`} link="Xem tất cả" /><HistoryList limit={5} /><div className="mt-4"><Warmup /></div></section><TopPlayers me={me.username} /></Reveal>
    {played && <Reveal order={5}><Head title="Bảy ngày qua" /><WeekStats /></Reveal>}
    <Reveal order={5} className={SPLIT}><Showcase /><section className="panel p-6"><Head title="Bạn bè" href="/friends" link="Danh sách" /><FriendActivity invite limit={6} /></section></Reveal>
    {played && <Reveal order={5}><Head title="Phong độ của bạn" /><Analytics profile={profile.data} /></Reveal>}
  </div>;
}
