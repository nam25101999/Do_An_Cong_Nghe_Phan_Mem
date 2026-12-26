import { Check, Clock, X } from 'lucide-react';
import { DifficultyTag, Figure, SectionHead } from './bits';
import { ReportButton } from './report-button';
import { num, type Review } from '@/lib/types';

export function ReviewList({ answers }: { answers: Review[] }) {
  return <section className="grid gap-2"><SectionHead title="Xem lại đáp án" className="mb-2" />
    {answers.map((a, i) => <details key={i} className="panel group overflow-hidden" style={{ ['--tone' as string]: a.correct ? 'var(--good)' : a.choice === null ? 'var(--gold)' : 'var(--bad)' }}>
      <summary className="flex cursor-pointer items-center gap-3 border-l-4 border-tone p-4">{a.correct ? <Check aria-label="Đúng" className="size-5 shrink-0 text-good" /> : a.choice === null ? <Clock aria-label="Hết giờ" className="size-5 shrink-0 text-warn" /> : <X aria-label="Sai" className="size-5 shrink-0 text-bad" />}
        <span className="min-w-0 flex-1">{i + 1}. {a.text}</span><span className="font-display text-xl font-bold tabular-nums">{num(a.points)}</span></summary>
      <div className="grid gap-3 border-t p-4">{a.figure && <Figure value={a.figure} />}
        <p><span className="text-muted-foreground">Đáp án đúng: </span><strong className="text-good">{a.options[a.answerIndex]}</strong></p>
        {!a.correct && <p><span className="text-muted-foreground">Bạn chọn: </span>{a.choice === null ? 'chưa kịp trả lời' : a.options[a.choice]}</p>}
        <p className="max-w-prose">{a.explanation}</p><div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><DifficultyTag value={a.difficulty} />{a.category}<span>{(a.timeMs / 1000).toFixed(1).replace('.', ',')} giây</span><ReportButton id={a.id} text={a.text} /></div></div>
    </details>)}</section>;
}
