'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Avatar, Failed, Loading, UnlockedList } from '@/components/bits';
import { ReviewList } from '@/components/review-list';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { MODE, num, type MatchResult, type Side } from '@/lib/types';
import { cn } from '@/lib/utils';

const TITLE = { WIN: ['Chiến thắng!', 'text-good'], LOSE: ['Thua trận', 'text-bad'], DRAW: ['Hòa', 'text-warn'] } as const;
function Column({ s, total }: { s: Side; total: number }) {
  return <Link href={`/profile/${s.player.username}`} className={cn('grid justify-items-center gap-1.5 rounded-lg p-4 text-center hover:bg-raised', s.result === 'WIN' && 'bg-good/10')}><Avatar name={s.player.avatar} className="size-16 text-4xl" /><p className="max-w-full truncate font-semibold">{s.player.displayName}</p><p className="animate-pop font-display text-4xl font-bold tabular-nums">{num(s.score)}</p><p className="text-sm text-muted-foreground">{s.forfeited ? 'Đã bỏ cuộc' : `Đúng ${s.correctCount} trên ${total} câu`}</p></Link>;
}
export default function MatchResultPage() {
  const { id } = useParams<{ id: string }>(), { data: r, error } = useQuery({ queryKey: ['match', id], queryFn: () => api<MatchResult>(`/matches/${id}/result`) });
  if (error) return <Failed error={error} />;
  if (!r) return <Loading />;
  const [title, color] = TITLE[r.me.result], delta = r.me.ratingAfter - r.me.ratingBefore;
  return <div className="mx-auto grid max-w-3xl gap-8"><section className="text-center"><p className="text-muted-foreground">{MODE[r.type]}</p><h1 className={cn('mt-1 animate-pop text-5xl font-bold', color)}>{title}</h1>{r.rival.forfeited && <p className="mt-2">{r.rival.player.displayName} đã rời trận.</p>}</section>
    <section className="panel grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-3"><Column s={r.me} total={r.total} /><span className="font-display text-xl font-bold text-muted-foreground">VS</span><Column s={r.rival} total={r.total} /></section>
    <p className="text-center font-display text-lg font-semibold">{r.type === 'RANKED' && <><span className={delta > 0 ? 'text-good' : delta < 0 ? 'text-bad' : ''}>{delta > 0 ? `+${delta}` : delta} điểm hạng</span><span className="text-muted-foreground"> ({num(r.me.ratingBefore)} → {num(r.me.ratingAfter)}) </span></>}<span className="text-violet-soft">+{num(r.me.xpEarned)} XP</span></p>
    <UnlockedList items={r.unlocked} /><div className="flex flex-wrap justify-center gap-3"><Button asChild size="lg"><Link href="/arena">Đấu trận nữa</Link></Button><Button asChild size="lg" variant="outline"><Link href="/dashboard">Về tổng quan</Link></Button></div>{!!r.answers.length && <ReviewList answers={r.answers} />}</div>;
}
