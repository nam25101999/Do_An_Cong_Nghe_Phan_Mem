'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Flame, Loader2, LogOut, WifiOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Loading } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { m } from '@/components/motion';
import { RankBadge } from '@/components/rank-badge';
import { Confirm } from '@/components/confirm';
import { CountUp } from '@/components/count-up';
import { ProgressDots } from '@/components/progress-dots';
import { QuestionBoard, TimerRing } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { useArena } from '@/lib/arena';
import { play } from '@/lib/sound';
import { num, type MatchPlayer, type MatchState } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

function Fighter({ p, right, showLast }: { p: MatchPlayer; right?: boolean; showLast: boolean }) {
  return <div className={cn('flex min-w-0 items-center gap-2.5', right && 'flex-row-reverse text-right')}><Avatar name={p.avatar} className={cn('size-11 text-2xl sm:size-16 sm:text-4xl', right ? 'bg-none bg-bad/30' : 'bg-none bg-electric/30')} /><div className="min-w-0"><p className="truncate text-sm font-semibold">{p.displayName}</p><p className="font-display text-2xl leading-tight font-bold tabular-nums sm:text-3xl"><CountUp value={p.score} /></p>
    <p className="flex h-5 items-center gap-1 text-xs text-muted-foreground" style={{ justifyContent: right ? 'end' : 'start' }}>{!p.online ? <><WifiOff className="size-3.5 text-warn" />Mất kết nối</> : showLast && p.last ? <span className={p.last.correct ? 'font-semibold text-good' : 'font-semibold text-bad'}>{p.last.correct ? `+${num(p.last.points)}` : p.last.choice === null ? 'Hết giờ' : 'Sai'}</span> : p.answered ? <><Check className="size-3.5 text-good" />Đã trả lời</> : p.combo > 1 ? <><Flame className="size-3.5 text-warn" />{p.combo} câu liền</> : null}</p></div></div>;
}
// Thanh so kè: phần xanh là điểm của mình, phần đỏ là của đối thủ.
function ScoreShare({ mine, theirs }: { mine: number; theirs: number }) {
  const share = mine + theirs ? (mine / (mine + theirs)) * 100 : 50;
  return <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full"><div className="bg-electric transition-[width] duration-700 ease-out" style={{ width: `${Math.min(96, Math.max(4, share))}%` }} /><div className="flex-1 bg-bad" /></div>;
}
function Board({ match }: { match: MatchState }) {
  const { send } = useArena(), router = useRouter(), client = useQueryClient(), [picked, setPicked] = useState<{ index: number; choice: number } | null>(null), { index, phase } = match;
  const left = useCountdown(match.remainingMs, `${match.id}:${index}:${phase}`), mine = match.myChoice ?? (picked?.index === index ? picked.choice : null);
  const choose = useCallback(async (choice: number) => { setPicked({ index, choice }); if (!await send('match:answer', { index, choice })) setPicked(null); }, [index, send]);
  useEffect(() => { if (phase === 'ended') { void client.invalidateQueries({ queryKey: ['me'] }); void client.invalidateQueries({ queryKey: ['notifications'] }); router.replace(`/arena/results/${match.id}`); } }, [phase, match.id, client, router]);
  const last = match.me.last?.correct;
  useEffect(() => { if (phase === 'countdown') play('start'); else if (phase === 'reveal') play(last ? 'right' : 'wrong'); }, [phase, index, last]);
  const { rival } = match, bot = match.type === 'PRACTICE';
  if (!rival) return <Loading />;
  if (phase === 'countdown') return <section className="grid min-h-[80dvh] content-center justify-items-center gap-10 overflow-hidden text-center"><div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3">{[match.me, rival].map((p, i) => <m.div key={i} style={{ order: i * 2 }} initial={{ opacity: 0, x: i ? 90 : -90 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} className="grid justify-items-center gap-2"><FramedAvatar player={p} className="size-20 text-5xl sm:size-28 sm:text-7xl" /><p className="max-w-32 truncate text-lg font-semibold">{p.displayName}</p>{bot && i ? <p className="text-sm text-muted-foreground">Máy, không phải người thật</p> : <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><RankBadge tier={p.tier} className="size-7" />{num(p.rating)} điểm</p>}</m.div>)}<m.span initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.25 }} className="notch order-1 bg-gold px-3 py-1.5 font-display text-2xl font-bold text-background [--n:7px]">VS</m.span></div><h1 className="text-muted-foreground">Trận đấu bắt đầu sau</h1><p key={Math.ceil(left / 1000)} role="timer" className="animate-pop font-display text-8xl font-bold text-violet-soft">{Math.max(1, Math.ceil(left / 1000))}</p></section>;
  return <div className="grid gap-5"><header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"><Fighter p={match.me} showLast={phase === 'reveal'} /><div className="grid justify-items-center"><TimerRing left={left} limit={match.question?.limitMs ?? 1} paused={phase !== 'question'} /><Confirm title="Bỏ cuộc?" text="Bạn sẽ bị xử thua trận này và không nhận được XP." action="Bỏ cuộc" onConfirm={() => void send('room:leave')}><Button variant="ghost" size="sm" className="text-muted-foreground"><LogOut />Bỏ cuộc</Button></Confirm></div><Fighter p={rival} right showLast={phase === 'reveal'} /></header>
    <div className="grid gap-3"><ScoreShare mine={match.me.score} theirs={rival.score} /><p className="sr-only">Câu {index + 1} trên {match.total}</p><ProgressDots index={index} total={match.total} last={phase === 'question' ? null : last ?? null} /></div>
    {!rival.online && <p role="status" className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-center text-sm">{rival.displayName} mất kết nối. Nếu không quay lại trong ít giây nữa, bạn sẽ thắng.</p>}
    {match.question && <QuestionBoard key={`${match.id}:${index}`} question={match.question} choice={mine} reveal={match.reveal} rivalChoice={rival.last?.choice} rivalName={rival.displayName} onChoose={choose} />}
    <div aria-live="polite" className="min-h-14 text-center">{match.reveal ? <p className="mx-auto max-w-prose animate-rise rounded-lg border bg-card p-3.5">{match.reveal.explanation}</p> : phase === 'saving' ? <p className="flex items-center justify-center gap-2"><Loader2 className="size-5 animate-spin" />Đang tính kết quả</p> : phase === 'question' && mine !== null ? <p className="text-muted-foreground">Đã khóa đáp án. Đang chờ {rival.displayName}.</p> : null}</div></div>;
}
export default function MatchPage() {
  const { state, online, clear } = useArena(), router = useRouter(), match = state?.match;
  useEffect(() => { if (!state) return; if (!match || match.phase === 'waiting') router.replace('/arena'); else if (match.phase === 'cancelled') { toast(match.note ?? 'Trận đấu đã bị hủy'); clear(); } }, [state, match, router, clear]);
  if (!match) return <Loading />;
  return <>{!online && <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Bạn đang mất kết nối, hệ thống đang nối lại.</p>}<Board match={match} /></>;
}
