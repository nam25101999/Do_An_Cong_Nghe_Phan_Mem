'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Flame, Loader2, LogOut, WifiOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loading } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { m } from '@/components/motion';
import { RankBadge } from '@/components/rank-badge';
import { Confirm } from '@/components/confirm';
import { CountUp } from '@/components/count-up';
import { ProgressDots } from '@/components/progress-dots';
import { QuestionBoard, TimerRing } from '@/components/question-board';
import { ComboBurst, Vignette } from '@/components/stage-fx';
import { Button } from '@/components/ui/button';
import { useArena } from '@/lib/arena';
import { play } from '@/lib/sound';
import { num, type MatchPlayer, type MatchState } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

function Fighter({ p, right, showLast }: { p: MatchPlayer; right?: boolean; showLast: boolean }) {
  return <div className={cn('plate flex min-w-0 items-center gap-2 px-2.5 py-3 [--c:14px] max-sm:flex-col max-sm:text-center sm:gap-4 sm:px-4', right ? '[--tone:var(--bad)] sm:flex-row-reverse sm:text-right' : '[--tone:var(--electric)]')}><FramedAvatar player={p} fx={false} className={cn('size-12 sm:size-20', !p.online && 'opacity-45 grayscale')} /><div className="w-full min-w-0 flex-1"><p className="truncate text-sm font-semibold sm:text-base">{p.displayName}</p><p className="font-display text-3xl leading-none font-extrabold tabular-nums sm:text-5xl"><CountUp value={p.score} /></p>
    <p className={cn('mt-1 flex h-5 items-center gap-1 text-xs whitespace-nowrap text-muted-foreground max-sm:justify-center sm:text-sm', right && 'sm:justify-end')}>{!p.online ? <><WifiOff className="size-3.5 text-warn" />Mất kết nối</> : showLast && p.last ? <span className={cn('font-display text-lg leading-none font-bold', p.last.correct ? 'text-good' : 'text-bad')}>{p.last.correct ? `+${num(p.last.points)}` : p.last.choice === null ? 'Hết giờ' : 'Sai'}</span> : p.answered ? <><Check className="size-3.5 text-good" />Đã trả lời</> : p.combo > 1 ? <><Flame className="size-3.5 text-warn" />{p.combo} câu liền</> : null}</p></div></div>;
}
// Thanh so kè: phần xanh là điểm của mình, phần đỏ là của đối thủ.
function ScoreShare({ mine, theirs }: { mine: number; theirs: number }) {
  const share = mine + theirs ? (mine / (mine + theirs)) * 100 : 50;
  return <div aria-hidden className="well flex h-4 -skew-x-24 gap-1 overflow-hidden rounded-[3px] p-0.75"><div className="bg-linear-to-r from-[#1d50c8] to-electric shadow-[inset_0_2px_0_rgb(255_255_255/.35)] transition-[width] duration-700 ease-out" style={{ width: `${Math.min(96, Math.max(4, share))}%` }} /><div className="flex-1 bg-linear-to-l from-[#b01c40] to-bad shadow-[inset_0_2px_0_rgb(255_255_255/.35)]" /></div>;
}
// Nền chia đôi xanh và đỏ của màn hình đối đầu.
const Split = () => <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-background"><div className="absolute inset-0 animate-[appear_.4s_ease-out_both] bg-radial-[at_15%_45%] from-[#2560d8] to-[#0b1a4a] to-75% [clip-path:polygon(0_0,calc(56%-3px)_0,calc(44%-3px)_100%,0_100%)]" /><div className="absolute inset-0 animate-[appear_.4s_ease-out_both] bg-radial-[at_85%_45%] from-[#c22348] to-[#3a0b20] to-75% [clip-path:polygon(calc(56%+3px)_0,100%_0,100%_100%,calc(44%+3px)_100%)]" /><div className="hexgrid absolute inset-0" /></div>;
function Board({ match }: { match: MatchState }) {
  const { send } = useArena(), router = useRouter(), client = useQueryClient(), [picked, setPicked] = useState<{ index: number; choice: number } | null>(null), { index, phase } = match;
  const left = useCountdown(match.remainingMs, `${match.id}:${index}:${phase}`), mine = match.myChoice ?? (picked?.index === index ? picked.choice : null);
  const choose = useCallback(async (choice: number) => { setPicked({ index, choice }); if (!await send('match:answer', { index, choice })) setPicked(null); }, [index, send]);
  useEffect(() => { if (phase === 'ended') { void client.invalidateQueries({ queryKey: ['me'] }); void client.invalidateQueries({ queryKey: ['notifications'] }); router.replace(`/arena/results/${match.id}`); } }, [phase, match.id, client, router]);
  const last = match.me.last?.correct;
  useEffect(() => { if (phase === 'countdown') play('start'); else if (phase === 'reveal') play(last ? 'right' : 'wrong'); }, [phase, index, last]);
  const { rival } = match, bot = match.type === 'PRACTICE';
  if (!rival) return <Loading />;
  if (phase === 'countdown') return <section className="grid min-h-[88dvh] content-center justify-items-center gap-8 overflow-hidden text-center"><Split /><h1 className="font-display text-2xl font-bold">Trận đấu bắt đầu sau</h1><div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-8">{[match.me, rival].map((p, i) => <m.div key={i} style={{ order: i * 2 }} initial={{ opacity: 0, x: i ? 120 : -120 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} className="grid min-w-0 justify-items-center gap-1"><FramedAvatar player={p} className="mb-4 size-26 sm:size-48" /><p className="title w-full truncate text-2xl sm:text-5xl">{p.displayName}</p>{bot && i ? <p className="text-sm text-white">Máy, không phải người thật</p> : <p className="flex flex-wrap items-center justify-center gap-x-2 text-white"><RankBadge tier={p.tier} className="size-9" />{num(p.rating)} điểm</p>}</m.div>)}
    <div className="order-1 grid justify-items-center"><m.span initial={{ scale: 4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.25 }} className="title text-6xl text-gold italic drop-shadow-[0_4px_0_rgb(110_50_0)] sm:text-9xl">VS</m.span></div></div>
    <p key={Math.ceil(left / 1000)} role="timer" className="hex grid h-32 w-28 animate-pop place-items-center bg-background font-display text-8xl leading-none font-extrabold">{Math.max(1, Math.ceil(left / 1000))}</p></section>;
  const hot = phase === 'question' && left < 5000 && mine === null;
  return <div className="relative grid gap-4 sm:gap-6"><Vignette tone={phase === 'reveal' ? (last ? 'var(--good)' : 'var(--bad)') : hot ? 'var(--bad)' : null} pulse={hot} /><header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-5"><Fighter p={match.me} showLast={phase === 'reveal'} /><div className="grid justify-items-center gap-1"><TimerRing left={left} limit={match.question?.limitMs ?? 1} paused={phase !== 'question'} /><Confirm title="Bỏ cuộc?" text="Bạn sẽ bị xử thua trận này và không nhận được XP." action="Bỏ cuộc" onConfirm={() => void send('room:leave')}><Button variant="ghost" size="sm" className="text-muted-foreground"><LogOut />Bỏ cuộc</Button></Confirm></div><Fighter p={rival} right showLast={phase === 'reveal'} /></header>
    <div className="grid gap-3"><ScoreShare mine={match.me.score} theirs={rival.score} /><p className="sr-only">Câu {index + 1} trên {match.total}</p><ProgressDots index={index} total={match.total} last={phase === 'question' ? null : last ?? null} /></div>
    {!rival.online && <p role="status" className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-center text-sm">{rival.displayName} mất kết nối. Nếu không quay lại trong ít giây nữa, bạn sẽ thắng.</p>}
    {phase === 'reveal' && last && match.me.combo > 1 && <ComboBurst key={index} combo={match.me.combo} />}
    {match.question && <QuestionBoard key={`${match.id}:${index}`} question={match.question} choice={mine} reveal={match.reveal} rivalChoice={rival.last?.choice} rivalName={rival.displayName} onChoose={choose} />}
    <div aria-live="polite" className="min-h-14 text-center">{match.reveal ? <p className="plate mx-auto max-w-3xl animate-rise p-5" style={{ ['--tone' as string]: last ? 'var(--good)' : 'var(--bad)' }}>{match.reveal.explanation}</p> : phase === 'saving' ? <p className="flex items-center justify-center gap-2"><Loader2 className="size-5 animate-spin" />Đang tính kết quả</p> : phase === 'question' && mine !== null ? <p className="text-muted-foreground">Đã khóa đáp án. Đang chờ {rival.displayName}.</p> : null}</div></div>;
}
export default function MatchPage() {
  const { state, online, clear } = useArena(), router = useRouter(), match = state?.match;
  useEffect(() => { if (!state) return; if (!match || match.phase === 'waiting') router.replace('/arena'); else if (match.phase === 'cancelled') { toast(match.note ?? 'Trận đấu đã bị hủy'); clear(); } }, [state, match, router, clear]);
  if (!match) return <Loading />;
  return <>{!online && <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Bạn đang mất kết nối, hệ thống đang nối lại.</p>}<Board match={match} /></>;
}
