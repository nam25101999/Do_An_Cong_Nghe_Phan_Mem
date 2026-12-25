'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FramedAvatar } from '@/components/framed-avatar';
import { FriendButton } from '@/components/friends';
import { Bar, Empty, Failed, Icon, Loading, Stat } from '@/components/bits';
import { Analytics } from '@/components/dashboard/analytics';
import { HistoryList } from '@/components/history-list';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/lib/queries';
import { num, percent } from '@/lib/types';

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>(), { data: p, error, refetch } = useProfile(username);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!p) return <Loading rows={4} />;
  const s = p.stats, next = p.tierInfo.next;
  return <div className="grid gap-8"><section className="panel flex flex-wrap items-center gap-5 p-5 sm:p-7"><FramedAvatar player={p} className="size-24 text-6xl sm:size-32 sm:text-7xl" /><div className="min-w-56 flex-1"><h1 className="text-3xl font-bold break-words">{p.displayName}</h1><p className="text-muted-foreground">@{p.username}, tham gia {new Date(p.joinedAt).toLocaleDateString('vi-VN')}</p><p className="mt-1.5 font-semibold">Cấp {p.level}, {num(p.xp)} XP</p></div>{p.isMe && <Button asChild variant="outline"><Link href="/settings">Sửa hồ sơ</Link></Button>}{p.relation && <FriendButton username={p.username} relation={p.relation} />}</section>
    <section className="panel p-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-3 text-xl font-semibold"><RankBadge fx tier={p.tier} className="size-12" />Hạng {p.tier}</h2><p className="font-display text-2xl font-bold">{num(p.rating)} <span className="font-sans text-sm font-normal text-muted-foreground">điểm hạng</span></p></div>{next ? <><Bar label="Tiến độ lên hạng" value={p.rating - p.tierInfo.min} max={next.at - p.tierInfo.min} /><p className="mt-2 text-sm text-muted-foreground">Còn {num(next.at - p.rating)} điểm là lên hạng {next.name}</p></> : <p className="text-muted-foreground">Hạng cao nhất.</p>}</section>
    <section className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Số ván" value={num(s.gamesPlayed)} /><Stat label="Tỉ lệ đúng" value={percent(s.correctAnswers, s.totalAnswers)} hint={`${num(s.correctAnswers)} trên ${num(s.totalAnswers)} câu`} /><Stat label="Đấu hạng" value={`${s.wins} / ${s.losses} / ${s.draws}`} hint="Thắng / thua / hòa" /><Stat label="Chuỗi ngày" value={s.streak} hint={`Dài nhất ${s.longestStreak} ngày`} /><Stat label="Chuỗi đúng dài nhất" value={s.bestCombo} /><Stat label="Kỷ lục sinh tồn" value={s.bestEndless} hint="Câu đúng trong một ván" /><Stat label="Ván hoàn hảo" value={s.perfectGames} /><Stat label="Thử thách ngày" value={s.dailyCompleted} /></section>
    {p.isMe && <Analytics profile={p} />}
    <div className="grid gap-8 lg:grid-cols-2"><section><h2 className="mb-3 text-xl font-semibold">Tỉ lệ đúng theo chủ đề</h2>{p.byCategory.length ? <ul className="panel grid gap-4 p-5">{p.byCategory.map(c => <li key={c.name}><p className="mb-1.5 flex justify-between"><span>{c.name}</span><span className="text-muted-foreground">{percent(c.correct, c.total)} của {num(c.total)} câu</span></p><Bar label={`Tỉ lệ đúng ${c.name}`} value={c.correct} max={c.total} /></li>)}</ul> : <Empty title="Chưa có dữ liệu" />}</section>
      <section><h2 className="mb-3 text-xl font-semibold">Thành tựu</h2>{p.achievements.length ? <ul className="flex flex-wrap gap-2">{p.achievements.map(a => <li key={a.code} className="panel flex items-center gap-2 px-3 py-2"><Icon name={a.icon} className="text-warn" />{a.name}</li>)}</ul> : <Empty title="Chưa mở thành tựu nào" />}</section></div>
    {p.isMe && <section><h2 className="mb-3 text-xl font-semibold">Lịch sử</h2><HistoryList /></section>}</div>;
}
