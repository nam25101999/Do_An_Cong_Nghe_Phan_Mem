'use client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Lightbulb, X } from 'lucide-react';
import { useState } from 'react';
import { Figure } from '../bits';
import { Skeleton } from '../ui/skeleton';
import { api } from '@/lib/api';
import type { Question, Reveal } from '@/lib/types';
import { cn } from '@/lib/utils';

// Câu đố khởi động trong ngày, trả lời ngay trên trang tổng quan; không tính điểm.
export function Warmup() {
  const { data, error } = useQuery({ queryKey: ['sample'], queryFn: () => api<{ question: Question }>('/sample') }), [picked, setPicked] = useState<number | null>(null);
  const check = useMutation({ mutationFn: (choice: number) => api<Reveal & { correct: boolean }>('/sample', { body: { choice } }), onError: () => setPicked(null) }), r = check.data;
  if (error) return null;
  if (!data) return <Skeleton className="h-60" />;
  const q = data.question;
  return <section className="panel p-6"><h2 className="flex items-center gap-2 text-xl font-bold"><Lightbulb aria-hidden className="size-5 text-gold" />Câu đố khởi động</h2><p className="mt-3 mb-4 text-lg font-semibold">{q.text}</p>{q.figure && <div className="mb-4"><Figure value={q.figure} /></div>}
    <div className="grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => { const right = r?.correctChoice === i, wrong = !!r && picked === i && !right; return <button key={i} type="button" disabled={picked !== null} onClick={() => { setPicked(i); check.mutate(i); }} className={cn('flex min-h-11 items-center justify-between gap-2 rounded-md border bg-background/40 px-3.5 py-2 text-left font-semibold transition-colors enabled:hover:border-electric', picked === i && !r && 'border-primary bg-primary/20', right && 'border-good bg-good/15', wrong && 'animate-shake border-bad bg-bad/15')}>{o}{right ? <Check aria-label="Đáp án đúng" className="size-4 text-good" /> : wrong ? <X aria-label="Bạn chọn sai" className="size-4 text-bad" /> : null}</button>; })}</div>
    <div aria-live="polite">{r && <p className="mt-4 animate-rise text-sm"><strong className={r.correct ? 'text-good' : 'text-bad'}>{r.correct ? 'Chính xác! ' : 'Chưa đúng. '}</strong>{r.explanation}</p>}{check.error && <p className="mt-4 text-sm text-bad">{check.error.message}</p>}</div></section>;
}
