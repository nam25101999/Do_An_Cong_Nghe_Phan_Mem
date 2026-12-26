'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Flame, Heart, X } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Failed, Loading } from '@/components/bits';
import { Confirm } from '@/components/confirm';
import { CountUp } from '@/components/count-up';
import { ProgressDots } from '@/components/progress-dots';
import { QuestionBoard, TimerRing } from '@/components/question-board';
import { ComboBurst, Vignette } from '@/components/stage-fx';
import { Button } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { play } from '@/lib/sound';
import { MODE, num, type Game } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

// Lời giải vừa hiện thì cuộn vừa đủ để thấy cả đáp án đúng lẫn nút sang câu trên màn hình thấp.
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });
export default function GamePage() {
  const { id } = useParams<{ id: string }>(), router = useRouter(), client = useQueryClient(), key = ['game', id];
  const { data: game, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<Game>(`/games/${id}`), staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false });
  const [picked, setPicked] = useState<number | null>(null);
  const put = (g: Game) => { if (g.reveal) play(g.reveal.correct ? 'right' : 'wrong'); client.setQueryData(key, g); setPicked(null); };
  const act = useMutation({
    mutationFn: ({ path, body }: { path: string; body?: unknown }) => api<Game>(`/games/${id}/${path}`, { method: 'POST', body: body ?? {} }), onSuccess: put,
    // Trạng thái lệch với máy chủ (ví dụ đang mở hai tab): lấy lại trạng thái thật.
    onError: e => { setPicked(null); if (e instanceof ApiError && e.status === 409) void refetch(); else toast.error(e.message); },
  });
  const { mutate, isPending } = act, index = game?.index ?? 0, asking = !!game?.question && !game.reveal && game.status === 'ACTIVE';
  const answer = useCallback((choice: number | null) => { setPicked(choice); mutate({ path: 'answer', body: { index, choice } }); }, [mutate, index]);
  const left = useCountdown(asking ? game!.question!.remainingMs : null, `${id}:${index}:${asking}`, () => { if (asking && picked === null && !isPending) answer(null); });
  const over = game && game.status !== 'ACTIVE';
  const next = useCallback(() => { if (over) { void client.invalidateQueries({ queryKey: ['me'] }); void client.invalidateQueries({ queryKey: ['notifications'] }); router.replace(`/results/${id}`); } else mutate({ path: 'next' }); }, [over, client, router, id, mutate]);
  useEffect(() => {
    if (!game?.reveal || isPending) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement).closest('button,a,[role=alertdialog]')) next(); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [game?.reveal, isPending, next]);
  useEffect(() => { if (game?.status === 'ABANDONED') router.replace('/play'); else if (game?.status === 'FINISHED' && !game.reveal) router.replace(`/results/${id}`); }, [game, router, id]);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!game?.question) return <Loading />;
  const { question, reveal } = game;
  const hot = asking && left < 5000, edge = 'flex min-w-0 items-center gap-2 sm:gap-3';
  return <div className="relative grid gap-4 sm:gap-6 md:pt-[5vh]"><Vignette tone={reveal ? (reveal.correct ? 'var(--good)' : 'var(--bad)') : hot ? 'var(--bad)' : null} pulse={hot} />
    <header className="grid gap-4"><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <div className={edge}><Confirm title="Dừng ván này?" text={game.mode === 'SOLO' ? 'Ván chơi đơn bỏ giữa chừng sẽ không được tính điểm.' : 'Ván sẽ kết thúc với số điểm bạn đang có.'} action="Dừng ván" onConfirm={() => mutate({ path: 'quit' })}><Button variant="outline" size="icon-lg" aria-label="Dừng ván"><X className="size-5!" /></Button></Confirm>
        <div className="min-w-0"><p className="font-display text-xl leading-tight font-bold sm:text-2xl">Câu {index + 1}{game.total && <span className="text-muted-foreground max-sm:block max-sm:text-base max-sm:leading-tight"> trên {game.total}</span>}</p>
          {game.mode === 'ENDLESS' ? <span role="img" aria-label={`Còn ${game.lives} mạng`} className="mt-1 flex gap-1">{[0, 1, 2].map(i => <Heart key={i} className={cn('size-5 transition-all duration-300 sm:size-6', i < game.lives ? 'fill-bad text-bad drop-shadow-[0_0_6px_var(--bad)]' : 'scale-85 text-input')} />)}</span> : <p className="truncate text-sm text-muted-foreground max-sm:hidden">{MODE[game.mode]}</p>}</div></div>
      <TimerRing left={left} limit={question.limitMs} paused={!asking} />
      <div className="relative grid justify-items-end"><p className="font-display text-3xl leading-none font-extrabold tabular-nums sm:text-5xl"><span className="sr-only">Điểm </span><CountUp value={game.score} /></p>
        {game.combo > 1 ? <span key={game.combo} className="mt-1.5 flex animate-pop items-center gap-1 font-display text-lg leading-none font-bold whitespace-nowrap text-gold"><Flame aria-hidden className="size-5 fill-gold/35" />{game.combo} câu liền</span> : <span aria-hidden className="mt-1.5 text-sm leading-tight text-muted-foreground">điểm</span>}
        {reveal?.correct && <span key={index} aria-hidden className="absolute top-full right-0 mt-1 animate-[points_1.4s_ease-out_both] font-display text-2xl font-extrabold whitespace-nowrap text-good drop-shadow-[0_0_10px_var(--good)]">+{num(reveal.points)}</span>}</div></div>
      {game.total && <ProgressDots index={index} total={game.total} last={reveal ? reveal.correct : null} />}</header>
    {reveal?.correct && game.combo > 1 && <ComboBurst key={index} combo={game.combo} />}
    <QuestionBoard key={index} question={question} choice={reveal ? reveal.choice : picked} reveal={reveal} disabled={isPending} onChoose={answer} />
    <div aria-live="polite">{reveal && <div ref={intoView} className="plate flex animate-rise flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 sm:p-6" style={{ ['--tone' as string]: reveal.correct ? 'var(--good)' : 'var(--bad)' }}><div className="min-w-60 flex-1"><p className="title text-2xl text-tone sm:text-3xl">{reveal.correct ? 'Chính xác!' : reveal.choice === null ? 'Hết giờ' : 'Chưa đúng'}</p><p className="mt-1">{reveal.explanation}</p></div><Button variant="cta" size="xl" className="max-sm:w-full" onClick={next} disabled={isPending}>{over ? 'Xem kết quả' : 'Câu tiếp theo'}<ArrowRight /></Button></div>}</div>
    {!reveal && left <= question.limitMs && <p className="text-center text-sm text-muted-foreground max-md:hidden">Bấm phím 1 đến {question.options.length} để chọn nhanh</p>}
  </div>;
}
