'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Flame, Loader2, LogOut, WifiOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Loading } from '@/components/bits';
import { Confirm } from '@/components/confirm';
import { QuestionBoard, TimerBar } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { useArena } from '@/lib/arena';
import { play } from '@/lib/sound';
import { num, type MatchPlayer, type MatchState } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

function Fighter({ p, right, showLast }: { p: MatchPlayer; right?: boolean; showLast: boolean }) {
  return <div className={cn('flex min-w-0 items-center gap-2.5', right && 'flex-row-reverse text-right')}><Avatar name={p.avatar} className={cn('size-11 text-2xl sm:size-14 sm:text-3xl', right ? 'bg-bad/25' : 'bg-electric/25')} /><div className="min-w-0"><p className="truncate text-sm font-semibold">{p.displayName}</p><p className="font-display text-2xl leading-tight font-bold tabular-nums sm:text-3xl">{num(p.score)}</p>
    <p className="flex h-5 items-center gap-1 text-xs text-muted-foreground" style={{ justifyContent: right ? 'end' : 'start' }}>{!p.online ? <><WifiOff className="size-3.5 text-warn" />Mất kết nối</> : showLast && p.last ? <span className={p.last.correct ? 'font-semibold text-good' : 'font-semibold text-bad'}>{p.last.correct ? `+${num(p.last.points)}` : p.last.choice === null ? 'Hết giờ' : 'Sai'}</span> : p.answered ? <><Check className="size-3.5 text-good" />Đã trả lời</> : p.combo > 1 ? <><Flame className="size-3.5 text-warn" />{p.combo} câu liền</> : null}</p></div></div>;
}
function Board({ match }: { match: MatchState }) {
  const { send } = useArena(), router = useRouter(), client = useQueryClient(), [picked, setPicked] = useState<{ index: number; choice: number } | null>(null), { index, phase } = match;
  const left = useCountdown(match.remainingMs, `${match.id}:${index}:${phase}`), mine = match.myChoice ?? (picked?.index === index ? picked.choice : null);
  const choose = useCallback(async (choice: number) => { setPicked({ index, choice }); if (!await send('match:answer', { index, choice })) setPicked(null); }, [index, send]);
  useEffect(() => { if (phase === 'ended') { void client.invalidateQueries({ queryKey: ['me'] }); router.replace(`/arena/results/${match.id}`); } }, [phase, match.id, client, router]);
  const last = match.me.last?.correct;
  useEffect(() => { if (phase === 'countdown') play('start'); else if (phase === 'reveal') play(last ? 'right' : 'wrong'); }, [phase, index, last]);
  const { rival } = match;
  if (!rival) return <Loading />;
  if (phase === 'countdown') return <section className="grid min-h-[80dvh] content-center justify-items-center gap-10 text-center"><div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3">{[match.me, rival].map((p, i) => <div key={i} style={{ order: i * 2 }} className="grid animate-rise justify-items-center gap-2"><Avatar name={p.avatar} className={cn('size-20 text-5xl [--n:16px] sm:size-28 sm:text-7xl', i ? 'bg-bad/25' : 'bg-electric/25')} /><p className="max-w-32 truncate text-lg font-semibold">{p.displayName}</p><p className="text-sm text-muted-foreground">{p.tier}, {num(p.rating)} điểm</p></div>)}<span className="order-1 font-display text-3xl font-bold text-muted-foreground">VS</span></div><h1 className="text-muted-foreground">Trận đấu bắt đầu sau</h1><p key={Math.ceil(left / 1000)} role="timer" className="animate-pop font-display text-8xl font-bold text-violet-soft">{Math.max(1, Math.ceil(left / 1000))}</p></section>;
  return <div className="grid gap-5"><header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"><Fighter p={match.me} showLast={phase === 'reveal'} /><div className="text-center"><p className="font-display text-lg font-bold">{index + 1}/{match.total}</p><Confirm title="Bỏ cuộc?" text="Bạn sẽ bị xử thua trận này và không nhận được XP." action="Bỏ cuộc" onConfirm={() => void send('room:leave')}><Button variant="ghost" size="sm" className="text-muted-foreground"><LogOut />Bỏ cuộc</Button></Confirm></div><Fighter p={rival} right showLast={phase === 'reveal'} /></header>
    {!rival.online && <p role="status" className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-center text-sm">{rival.displayName} mất kết nối. Nếu không quay lại trong ít giây nữa, bạn sẽ thắng.</p>}
    {match.question && <><TimerBar left={left} limit={match.question.limitMs} paused={phase !== 'question'} /><QuestionBoard question={match.question} choice={mine} reveal={match.reveal} rivalChoice={rival.last?.choice} rivalName={rival.displayName} onChoose={choose} /></>}
    <div aria-live="polite" className="min-h-14 text-center">{match.reveal ? <p className="animate-rise">{match.reveal.explanation}</p> : phase === 'saving' ? <p className="flex items-center justify-center gap-2"><Loader2 className="size-5 animate-spin" />Đang tính kết quả</p> : phase === 'question' && mine !== null ? <p className="text-muted-foreground">Đã khóa đáp án. Đang chờ {rival.displayName}.</p> : null}</div></div>;
}
export default function MatchPage() {
  const { state, online, clear } = useArena(), router = useRouter(), match = state?.match;
  useEffect(() => { if (!state) return; if (!match || match.phase === 'waiting') router.replace('/arena'); else if (match.phase === 'cancelled') { toast(match.note ?? 'Trận đấu đã bị hủy'); clear(); } }, [state, match, router, clear]);
  if (!match) return <Loading />;
  return <>{!online && <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Bạn đang mất kết nối, hệ thống đang nối lại.</p>}<Board match={match} /></>;
}
