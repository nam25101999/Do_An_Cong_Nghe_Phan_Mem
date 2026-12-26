'use client';
import { SectionHead } from '@/components/bits';
import { Analytics } from '@/components/dashboard/analytics';
import { Hero } from '@/components/dashboard/hero';
import { Modes } from '@/components/dashboard/modes';
import { Overview } from '@/components/dashboard/overview';
import { Showcase } from '@/components/dashboard/showcase';
import { TopPlayers } from '@/components/dashboard/top-players';
import { Warmup } from '@/components/dashboard/warmup';
import { FriendActivity } from '@/components/friends';
import { HistoryList } from '@/components/history-list';
import { Missions } from '@/components/missions';
import { Reveal } from '@/components/motion';
import { useProfile } from '@/lib/queries';
import { useMe } from '@/lib/use-me';

const SPLIT = 'grid items-start gap-x-6 gap-y-12 lg:grid-cols-2';
// Thứ tự: chơi ngay, mình là ai, chơi gì, rồi mới đến thành tích và số liệu.
export default function Dashboard() {
  const me = useMe().data!, profile = useProfile(me.username, true);
  const played = !!profile.data?.stats.gamesPlayed; // chưa chơi ván nào thì các khối số liệu toàn số 0, không có gì để xem
  return <div className="grid gap-12 lg:gap-16">
    <div className="grid gap-8 lg:gap-4"><Hero /><Reveal order={1}><Overview me={me} profile={profile.data} failed={!!profile.error} /></Reveal></div>
    <Reveal order={2}><Modes me={me} profile={profile.data} /></Reveal>
    <Reveal order={3} id="nhiem-vu" className="scroll-mt-24"><Missions /></Reveal>
    <Reveal order={4} className={SPLIT}><TopPlayers me={me.username} /><section><SectionHead title="Ván gần đây" href={`/profile/${me.username}`} link="Xem tất cả" /><HistoryList limit={6} /></section></Reveal>
    {played && <Reveal order={5}><SectionHead title="Phong độ của bạn" /><Analytics profile={profile.data} /></Reveal>}
    <Reveal order={5} className={SPLIT}><Showcase /><div className="grid gap-12"><section><SectionHead title="Bạn bè" href="/friends" link="Danh sách" /><FriendActivity invite limit={4} /></section><Warmup /></div></Reveal>
  </div>;
}
