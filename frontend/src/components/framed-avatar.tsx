import { CalendarCheck, CircuitBoard, Crown, Flame, Heart, type LucideIcon } from 'lucide-react';
import { Avatar } from './bits';
import { TIERS, tierIndex } from '@/lib/rank';
import { cn } from '@/lib/utils';

const FRAME: Record<string, { from: string; to: string; icon: LucideIcon }> = {
  circuit: { from: '#5ff0ff', to: '#1f5fe0', icon: CircuitBoard }, flame: { from: '#ffd27a', to: '#f0441f', icon: Flame }, heart: { from: '#ff9db0', to: '#c42350', icon: Heart },
  calendar: { from: '#b9f7d8', to: '#0f9b78', icon: CalendarCheck }, crown: { from: '#fff0b8', to: '#d18a12', icon: Crown },
};
// Ảnh đại diện có khung. Khung hạng lấy màu theo bậc; các khung khác có thêm biểu tượng ở góc.
export function FramedAvatar({ player, className, fx = true }: { player: { avatar: string; frame: string; tier: string }; className?: string; fx?: boolean }) {
  const own = FRAME[player.frame], tier = TIERS[tierIndex(player.tier)]!, from = own?.from ?? tier.light, to = own?.to ?? tier.dark, I = own?.icon;
  return <span aria-hidden className={cn('relative grid size-20 shrink-0', className)} style={{ filter: fx ? `drop-shadow(0 0 14px color-mix(in srgb, ${from} 38%, transparent))` : undefined }}>
    <span className={cn('notch relative grid overflow-hidden p-[4%] [--n:17%]', fx && 'sheen-loop')} style={{ background: `linear-gradient(135deg, ${from}, ${to} 55%, ${from})` }}><Avatar name={player.avatar} className="size-full text-[length:inherit] [--n:16%]" /></span>
    {I && <span className="absolute -right-[4%] -bottom-[4%] grid size-[32%] place-items-center rounded-full border-2 border-card text-background" style={{ background: from }}><I className="size-[62%]" /></span>}</span>;
}
