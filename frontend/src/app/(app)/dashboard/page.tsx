'use client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Swords } from 'lucide-react';
import Link from 'next/link';
import { Avatar, Bar, Failed, Loading, Stat } from '@/components/bits';
import { HistoryList } from '@/components/history-list';
import { Missions } from '@/components/missions';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, percent, type Daily, type Profile } from '@/lib/types';
import { useMe } from '@/lib/use-me';

export default function Dashboard() {
  const me = useMe().data!, profile = useQuery({ queryKey: ['profile', me.username], queryFn: () => api<Profile>('/players/me'), staleTime: 0 }), daily = useQuery({ queryKey: ['daily'], queryFn: () => api<Daily>('/daily'), staleTime: 0 });
  const p = profile.data, s = p?.stats;
  return <div className="grid gap-8">
    <section className="flex flex-wrap items-center gap-5"><Avatar name={me.avatar} className="size-16 text-4xl" /><div className="min-w-52 flex-1"><h1 className="text-3xl font-bold">Chào {me.displayName}</h1><p className="mt-1 mb-2 text-muted-foreground">Cấp {me.level}, còn {num(me.nextLevelXp - me.xp)} XP nữa là lên cấp</p><Bar label="Tiến độ lên cấp" value={me.xp - me.levelXp} max={me.nextLevelXp - me.levelXp} className="bg-violet-soft" /></div></section>
    <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="notch relative overflow-hidden bg-primary p-6 [--n:20px] sm:p-8"><Swords aria-hidden className="absolute -right-6 -bottom-8 size-48 text-white/10" /><h2 className="text-3xl font-bold">Đấu 1v1</h2><p className="mt-2 max-w-sm text-white/90">{p ? `Bạn đang ở hạng ${p.tier} với ${num(p.rating)} điểm.${p.tierInfo.next ? ` Còn ${num(p.tierInfo.next.at - p.rating)} điểm nữa là lên hạng ${p.tierInfo.next.name}.` : ''}` : 'Tìm một đối thủ ngang sức với bạn.'}</p><Button asChild size="lg" className="mt-5 bg-white text-[#3b1590] hover:bg-white/90"><Link href="/arena">Vào đấu trường<ArrowRight /></Link></Button></div>
      <div className="panel flex flex-col p-6"><h2 className="text-xl font-semibold">Thử thách hôm nay</h2>{daily.data ? <><p className="mt-2 mb-5 flex-1 text-muted-foreground">{daily.data.mine?.status === 'FINISHED' ? `Bạn được ${num(daily.data.mine.score)} điểm, đúng ${daily.data.mine.correctCount} trên ${daily.data.total} câu.` : `${daily.data.total} câu chung cho mọi người. ${daily.data.players ? `${num(daily.data.players)} người đã hoàn thành.` : 'Chưa ai hoàn thành, hãy là người đầu tiên.'}`}</p><Button asChild variant="outline" className="self-start"><Link href="/daily">{daily.data.mine?.status === 'FINISHED' ? 'Xem bảng điểm' : daily.data.mine ? 'Chơi tiếp' : 'Tham gia'}</Link></Button></> : daily.error ? <p className="mt-2 text-muted-foreground">{daily.error.message}</p> : <div className="mt-3"><Loading rows={1} /></div>}</div>
    </section>
    <Missions />
    {profile.error ? <Failed error={profile.error} retry={() => void profile.refetch()} /> : s ? <section className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Chuỗi ngày" value={s.streak} hint={`Dài nhất ${s.longestStreak} ngày`} /><Stat label="Tỉ lệ đúng" value={percent(s.correctAnswers, s.totalAnswers)} hint={`${num(s.correctAnswers)} câu đúng`} /><Stat label="Chuỗi đúng dài nhất" value={s.bestCombo} /><Stat label="Đấu hạng" value={`${s.wins} / ${s.losses}`} hint="Thắng / thua" /></section> : <Loading rows={1} />}
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">Ván gần đây</h2><Link href={`/profile/${me.username}`} className="text-sm font-semibold text-violet-soft underline underline-offset-4">Xem tất cả</Link></div><HistoryList limit={5} /></section>
  </div>;
}
