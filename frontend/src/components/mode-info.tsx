import { Gauge, Gift, ScrollText } from 'lucide-react';
import { MODE_INFO, type ModeKey } from '@/lib/modes';
import { cn } from '@/lib/utils';

// Luật chơi, độ khó và phần thưởng của một chế độ.
export function ModeInfo({ mode, tone, className }: { mode: ModeKey; tone: string; className?: string }) {
  const i = MODE_INFO[mode], Head = ({ icon: I, children }: { icon: typeof Gift; children: string }) => <dt className="flex items-center gap-2 font-semibold"><I aria-hidden className={cn('size-4.5 shrink-0', tone)} />{children}</dt>;
  return <dl className={cn('grid gap-x-8 gap-y-5 text-sm', className)}>
    <div><Head icon={ScrollText}>Luật chơi</Head><dd className="mt-2"><ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground marker:text-input">{i.rules.map(r => <li key={r}>{r}</li>)}</ul></dd></div>
    <div><Head icon={Gauge}>Độ khó</Head><dd className="mt-2 text-muted-foreground">{i.level}</dd></div>
    <div><Head icon={Gift}>Phần thưởng</Head><dd className="mt-2 text-muted-foreground">{i.reward} Cần đúng ít nhất một câu.</dd></div></dl>;
}
