'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Avatar, Failed, Loading, UnlockedList } from '@/components/bits';
import { CountUp } from '@/components/count-up';
import { RankBadge } from '@/components/rank-badge';
import { Confetti } from '@/components/confetti';
import { ReviewList } from '@/components/review-list';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { lastLevel, useArena } from '@/lib/arena';
import { play } from '@/lib/sound';
import { MODE, num, type MatchResult, type Side } from '@/lib/types';
import { cn } from '@/lib/utils';

const TITLE = { WIN: ['Chiến thắng!', 'text-good', 'var(--good)'], LOSE: ['Thua trận', 'text-bad', 'var(--bad)'], DRAW: ['Hòa', 'text-gold', 'var(--gold)'] } as const;
function Column({ s, total, bot, tone }: { s: Side; total: number; bot?: boolean; tone: string }) {
  const body = <><Avatar name={s.player.avatar} className={cn('size-20 bg-none text-5xl [--n:14px] sm:size-24 sm:text-6xl', tone)} /><p className="max-w-full truncate font-semibold">{s.player.displayName}</p><p className="font-display text-4xl font-bold tabular-nums sm:text-5xl"><CountUp value={s.score} from={0} ms={900} /></p><p className="text-sm text-muted-foreground">{s.forfeited ? 'Đã bỏ cuộc' : `Đúng ${s.correctCount} trên ${total} câu`}</p></>;
  const className = 'grid min-w-0 justify-items-center gap-1.5 rounded-lg p-3 text-center sm:p-4';
  return bot ? <div className={className}>{body}</div> : <Link href={`/profile/${s.player.username}`} className={cn(className, 'transition-colors hover:bg-raised')}>{body}</Link>;
}
// Phòng riêng thì mời đối thủ đấu lại; trận với máy thì vào ngay ván mới cùng trình độ.
function Rematch({ id, rival, bot }: { id: string; rival: string; bot: boolean }) {
  const { send, offer, online } = useArena(), [asked, setAsked] = useState(false), invited = offer === id;
  useEffect(() => { if (!asked) return; const t = setTimeout(() => setAsked(false), 30_000); return () => clearTimeout(t); }, [asked]);
  const go = async () => { setAsked(true); if (!await (bot ? send('practice:start', { level: lastLevel() }) : send('match:rematch', { matchId: id }))) setAsked(false); };
  return <Button size="lg" disabled={!online || (asked && !invited)} onClick={() => void go()}><RotateCcw />{asked && !invited ? (bot ? 'Đang vào trận' : `Đang chờ ${rival}`) : bot ? 'Đấu lại với máy' : invited ? `${rival} mời đấu lại, vào luôn` : 'Đấu lại'}</Button>;
}
export default function MatchResultPage() {
  const { id } = useParams<{ id: string }>(), { data: r, error } = useQuery({ queryKey: ['match', id], queryFn: () => api<MatchResult>(`/matches/${id}/result`) });
  const router = useRouter(), { send } = useArena(), outcome = r?.me.result;
  useEffect(() => { if (outcome) play(outcome === 'LOSE' ? 'lose' : 'win'); }, [outcome]);
  const again = async () => { if (await send('queue:join')) router.push('/arena'); };
  if (error) return <Failed error={error} />;
  if (!r) return <Loading />;
  const [title, color, glow] = TITLE[r.me.result], delta = r.me.ratingAfter - r.me.ratingBefore, bot = r.type === 'PRACTICE';
  return <div className="mx-auto grid max-w-3xl gap-8">{r.me.result === 'WIN' && <Confetti />}
    <section className="relative isolate overflow-hidden rounded-xl border bg-card px-3 py-8 text-center sm:px-8" style={{ borderColor: `color-mix(in srgb, ${glow} 45%, var(--border))` }}>
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `radial-gradient(34rem 18rem at 50% 0%, color-mix(in srgb, ${glow} 26%, transparent), transparent 75%)` }} />
      {r.me.result === 'WIN' && <div aria-hidden className="absolute top-20 left-1/2 -z-10 size-[44rem] -translate-1/2"><div className="size-full animate-spin-slow opacity-15" style={{ background: `repeating-conic-gradient(${glow} 0 10deg, transparent 10deg 30deg)`, maskImage: 'radial-gradient(closest-side, #000, transparent)' }} /></div>}
      <p className="text-muted-foreground">{MODE[r.type]}</p><h1 className={cn('mt-1 animate-pop text-5xl font-bold sm:text-6xl', color)}>{title}</h1><p className="mt-2">{r.rival.forfeited ? `${r.rival.player.displayName} đã rời trận.` : r.me.forfeited ? 'Bạn đã rời trận nên bị xử thua.' : r.me.result === 'DRAW' ? 'Hai bên ngang tài ngang sức.' : Math.abs(r.me.score - r.rival.score) < 200 ? 'Sát nút! Chênh lệch chỉ bằng một câu trả lời nhanh.' : r.me.result === 'WIN' ? `Bạn hơn ${num(r.me.score - r.rival.score)} điểm.` : 'Xem lại đáp án bên dưới rồi gỡ nhé.'}</p>
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-4"><Column s={r.me} total={r.total} tone="bg-electric/30" /><span className="notch bg-raised px-2.5 py-1.5 font-display text-lg font-bold text-muted-foreground [--n:6px]">VS</span><Column s={r.rival} total={r.total} bot={bot} tone="bg-bad/30" /></div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{r.type === 'RANKED' && <p className="flex items-center gap-2.5 rounded-lg bg-background/60 px-4 py-2.5"><RankBadge tier={r.me.player.tier} className="size-9" /><span className="text-left leading-tight"><span className={cn('block font-display text-lg font-bold', delta > 0 ? 'text-good' : delta < 0 ? 'text-bad' : '')}>{delta > 0 ? `+${delta}` : delta} điểm hạng</span><span className="text-sm text-muted-foreground">{num(r.me.ratingBefore)} → {num(r.me.ratingAfter)}</span></span></p>}<p className="rounded-lg bg-background/60 px-4 py-3.5 font-display text-lg font-bold text-violet-soft">+{num(r.me.xpEarned)} XP</p></div>
      {bot && <p className="mt-4 text-sm text-muted-foreground">Trận với máy không đổi điểm hạng và không tính vào bảng xếp hạng.</p>}</section>
    <UnlockedList items={r.unlocked} /><div className="flex flex-wrap justify-center gap-3">{r.type === 'TOURNAMENT' ? <Button asChild size="lg"><Link href="/tournaments">Về giải đấu</Link></Button> : r.type === 'RANKED' ? <Button size="lg" onClick={() => void again()}>Tìm trận mới</Button> : <Rematch id={id} rival={r.rival.player.displayName} bot={bot} />}<Button asChild size="lg" variant="outline"><Link href={bot || r.type === 'PRIVATE' ? '/arena' : '/dashboard'}>{bot || r.type === 'PRIVATE' ? 'Về đấu trường' : 'Về tổng quan'}</Link></Button></div>{!!r.answers.length && <ReviewList answers={r.answers} />}</div>;
}
