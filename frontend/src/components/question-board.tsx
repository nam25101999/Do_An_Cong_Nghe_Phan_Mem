'use client';
import { Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { DifficultyTag, Figure } from './bits';
import { cn } from '@/lib/utils';
import type { Question, Reveal } from '@/lib/types';

interface Props { question: Question; choice: number | null; reveal: Reveal | null; rivalChoice?: number | null; rivalName?: string; disabled?: boolean; onChoose: (i: number) => void }
// Bảng câu hỏi dùng chung cho chơi đơn và đấu 1v1. Phím 1–6 hoặc A–F để chọn.
export function QuestionBoard({ question, choice, reveal, rivalChoice, rivalName, disabled, onChoose }: Props) {
  const locked = disabled || choice !== null || !!reveal;
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1 || document.querySelector('[role=alertdialog]')) return;
      const i = '123456'.includes(e.key) ? Number(e.key) - 1 : 'abcdef'.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < question.options.length) onChoose(i);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [locked, question, onChoose]);
  return <div key={question.text + (question.figure ?? '')} className="grid animate-rise gap-5">
    <div className="flex items-center gap-2 text-sm text-muted-foreground"><DifficultyTag value={question.difficulty} />{question.category}</div>
    <h1 className="text-xl leading-snug font-semibold sm:text-2xl">{question.text}</h1>
    {question.figure && <Figure value={question.figure} />}
    <div className="grid gap-2.5 sm:grid-cols-2">
      {question.options.map((option, i) => {
        const right = reveal?.correctChoice === i, wrong = !!reveal && choice === i && !right;
        return <button key={i} type="button" aria-disabled={locked} aria-pressed={choice === i} onClick={() => { if (!locked) onChoose(i); }}
          className={cn('group flex min-h-14 items-center gap-3 rounded-lg border-2 bg-card p-2.5 text-left font-semibold transition-colors', !locked && 'hover:border-electric hover:bg-raised active:scale-[.99]', locked && 'cursor-default',
            choice === i && !reveal && 'border-primary bg-primary/25', right && 'border-good bg-good/15', wrong && 'animate-shake border-bad bg-bad/15', reveal && !right && !wrong && 'opacity-60')}>
          <span className={cn('notch grid size-9 shrink-0 place-items-center bg-raised font-display text-violet-soft [--n:7px]', right && 'bg-good text-background', wrong && 'bg-bad text-background')}>{right ? <Check aria-label="Đáp án đúng" className="size-5" /> : wrong ? <X aria-label="Bạn chọn sai" className="size-5" /> : 'ABCDEF'[i]}</span>
          <span className="min-w-0 flex-1 break-words">{option}</span>
          {reveal && rivalChoice === i && <span className="rounded-sm bg-raised px-2 py-0.5 text-xs font-normal">{rivalName}</span>}
        </button>;
      })}
    </div>
  </div>;
}
export function TimerBar({ left, limit, paused }: { left: number; limit: number; paused?: boolean }) {
  if (paused) return <div aria-hidden className="h-7 content-center"><div className="h-2 rounded-sm bg-raised" /></div>;
  const p = Math.min(100, (left / limit) * 100), color = left < 5000 ? 'bg-bad' : left < 10_000 ? 'bg-warn' : 'bg-electric';
  return <div className="flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-sm bg-raised"><div className={cn('h-full rounded-sm transition-[width] duration-100 ease-linear', color)} style={{ width: `${p}%` }} /></div>
    <span role="timer" aria-label={`Còn ${Math.ceil(left / 1000)} giây`} className={cn('w-8 text-right font-display text-xl font-bold tabular-nums', left < 5000 && 'text-bad')}>{Math.ceil(left / 1000)}</span></div>;
}
