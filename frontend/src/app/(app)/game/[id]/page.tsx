'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Flame, Heart, X } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Failed, Loading } from '@/components/bits';
import { Confirm } from '@/components/confirm';
import { QuestionBoard, TimerBar } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { play } from '@/lib/sound';
import { num, type Game } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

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
  const next = useCallback(() => { if (over) { void client.invalidateQueries({ queryKey: ['me'] }); router.replace(`/results/${id}`); } else mutate({ path: 'next' }); }, [over, client, router, id, mutate]);
  useEffect(() => {
    if (!game?.reveal || isPending) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement).closest('button,a,[role=alertdialog]')) next(); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [game?.reveal, isPending, next]);
  useEffect(() => { if (game?.status === 'ABANDONED') router.replace('/play'); else if (game?.status === 'FINISHED' && !game.reveal) router.replace(`/results/${id}`); }, [game, router, id]);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!game?.question) return <Loading />;
  const { question, reveal } = game;
  return <div className="grid gap-5">
    <header className="flex items-center gap-4"><Confirm title="Dừng ván này?" text={game.mode === 'SOLO' ? 'Ván chơi đơn bỏ giữa chừng sẽ không được tính điểm.' : 'Ván sẽ kết thúc với số điểm bạn đang có.'} action="Dừng ván" onConfirm={() => mutate({ path: 'quit' })}><Button variant="ghost" size="icon" aria-label="Dừng ván"><X /></Button></Confirm>
      <p className="flex-1 font-semibold">Câu {index + 1}{game.total && <span className="text-muted-foreground"> trên {game.total}</span>}</p>
      {game.mode === 'ENDLESS' && <span role="img" aria-label={`Còn ${game.lives} mạng`} className="flex gap-1">{[0, 1, 2].map(i => <Heart key={i} className={cn('size-5 transition-colors', i < game.lives ? 'fill-bad text-bad' : 'text-input')} />)}</span>}
      {game.combo > 1 && <span key={game.combo} className="flex animate-pop items-center gap-1 font-display font-bold text-warn"><Flame aria-hidden className="size-5" />{game.combo} câu liền</span>}
      <p className="font-display text-2xl font-bold tabular-nums"><span className="sr-only">Điểm </span>{num(game.score)}</p></header>
    <TimerBar left={left} limit={question.limitMs} paused={!asking} />
    <QuestionBoard question={question} choice={reveal ? reveal.choice : picked} reveal={reveal} disabled={isPending} onChoose={answer} />
    <div aria-live="polite">{reveal && <div className="flex animate-rise flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4"><div className="min-w-60 flex-1"><p className={cn('font-display text-lg font-bold', reveal.correct ? 'text-good' : 'text-bad')}>{reveal.correct ? `Chính xác! +${num(reveal.points)}` : reveal.choice === null ? 'Hết giờ' : 'Chưa đúng'}</p><p className="mt-1">{reveal.explanation}</p></div><Button size="lg" onClick={next} disabled={isPending}>{over ? 'Xem kết quả' : 'Câu tiếp theo'}<ArrowRight /></Button></div>}</div>
    {!reveal && <p className="text-center text-sm text-muted-foreground max-sm:hidden">Bấm phím 1 đến {question.options.length} để chọn nhanh</p>}
  </div>;
}
