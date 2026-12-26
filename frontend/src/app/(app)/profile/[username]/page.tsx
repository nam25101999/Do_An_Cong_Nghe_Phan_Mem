'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FramedAvatar } from '@/components/framed-avatar';
import { FriendButton } from '@/components/friends';
import { Bar, Empty, Failed, Loading, Medallion, SectionHead, Stat } from '@/components/bits';
import { Analytics, CategoryBars } from '@/components/dashboard/analytics';
import { HistoryList } from '@/components/history-list';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/lib/queries';
import { TIERS, tierIndex } from '@/lib/rank';
import { num, percent } from '@/lib/types';

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>(), { data: p, error, refetch } = useProfile(username);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!p) return <Loading rows={4} />;
  const s = p.stats, next = p.tierInfo.next, tier = TIERS[tierIndex(p.tier)]!;
  return <div className="grid gap-12"><section className="plate grid gap-6 p-5 [--c:40px] sm:p-9" style={{ ['--tone' as string]: tier.light }}><div className="flex flex-wrap items-center gap-x-9 gap-y-6"><span className="relative mt-3 shrink-0"><FramedAvatar player={p} className="size-32 sm:size-48" /><span aria-hidden className="hex absolute -bottom-3 left-1/2 grid h-13 w-11.5 -translate-x-1/2 place-items-center bg-linear-to-b from-neon to-[#4a21b8] font-display text-2xl leading-none font-extrabold">{p.level}</span></span>
        <div className="min-w-60 flex-1"><h1 className="font-display text-4xl leading-tight font-extrabold break-words sm:text-6xl">{p.displayName}</h1><p className="text-muted-foreground">@{p.username}, tham gia {new Date(p.joinedAt).toLocaleDateString('vi-VN')}</p><p className="mt-1.5 font-semibold">Cấp {p.level}, {num(p.xp)} XP</p><div className="mt-4 flex flex-wrap gap-2">{p.isMe && <Button asChild variant="outline"><Link href="/settings">Sửa hồ sơ</Link></Button>}{p.relation && <FriendButton username={p.username} relation={p.relation} />}</div></div>
        <div className="well flex w-full items-center gap-4 rounded-xl p-5 lg:w-auto lg:min-w-96"><RankBadge fx tier={p.tier} className="size-24" /><div className="min-w-0 flex-1"><h2 className="title text-3xl">Hạng {p.tier}</h2><p className="mb-2 font-display text-xl font-bold">{num(p.rating)} <span className="font-sans text-sm font-normal text-muted-foreground">điểm hạng</span></p>{next ? <><Bar label="Tiến độ lên hạng" value={p.rating - p.tierInfo.min} max={next.at - p.tierInfo.min} className="bg-gold" /><p className="mt-2 text-sm text-muted-foreground">Còn {num(next.at - p.rating)} điểm là lên hạng {next.name}</p></> : <p className="text-muted-foreground">Hạng cao nhất.</p>}</div></div></div></section>
    <section><SectionHead title="Chỉ số" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Số ván" value={num(s.gamesPlayed)} /><Stat label="Tỉ lệ đúng" value={percent(s.correctAnswers, s.totalAnswers)} hint={`${num(s.correctAnswers)} trên ${num(s.totalAnswers)} câu`} /><Stat label="Đấu hạng" value={`${s.wins} / ${s.losses} / ${s.draws}`} hint="Thắng / thua / hòa" /><Stat label="Chuỗi ngày" value={s.streak} hint={`Dài nhất ${s.longestStreak} ngày`} /><Stat label="Chuỗi đúng dài nhất" value={s.bestCombo} /><Stat label="Kỷ lục sinh tồn" value={s.bestEndless} hint="Câu đúng trong một ván" /><Stat label="Ván hoàn hảo" value={s.perfectGames} /><Stat label="Thử thách ngày" value={s.dailyCompleted} /></div></section>
    <section><SectionHead title="Phong độ" />{p.isMe ? <Analytics profile={p} /> : <CategoryBars profile={p} />}</section>
    <section className="[--tone:var(--gold)]"><SectionHead title="Thành tựu" />{p.achievements.length ? <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 lg:grid-cols-8">{p.achievements.map(a => <li key={a.code} className="grid content-start justify-items-center gap-2 text-center"><Medallion icon={a.icon} on className="h-22 w-19" /><span className="font-display leading-tight font-bold sm:text-lg">{a.name}</span></li>)}</ul> : <Empty title="Chưa mở thành tựu nào" />}</section>
    {p.isMe && <section><SectionHead title="Lịch sử" /><HistoryList /></section>}</div>;
}
