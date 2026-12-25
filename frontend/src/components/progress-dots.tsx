import { cn } from '@/lib/utils';

// Tiến độ ván: mỗi vạch là một câu. now đổi màu theo kết quả câu vừa trả lời.
export function ProgressDots({ index, total, last }: { index: number; total: number; last: boolean | null }) {
  return <div role="progressbar" aria-label="Tiến độ ván" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={total} className="flex gap-1">{Array.from({ length: total }, (_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full bg-raised transition-colors duration-300', i < index && 'bg-violet-soft/60', i === index && (last === null ? 'animate-breathe bg-electric' : last ? 'bg-good' : 'bg-bad'))} />)}</div>;
}
