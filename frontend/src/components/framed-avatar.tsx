import { CalendarCheck, CircuitBoard, Crown, Flame, Heart, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { Avatar } from './bits';
import { TIERS, tierIndex } from '@/lib/rank';
import { cn } from '@/lib/utils';

const FRAME: Record<string, { from: string; to: string; icon: LucideIcon }> = {
  circuit: { from: '#5ff0ff', to: '#1f5fe0', icon: CircuitBoard }, flame: { from: '#ffd27a', to: '#f0441f', icon: Flame }, heart: { from: '#ff9db0', to: '#c42350', icon: Heart },
  calendar: { from: '#b9f7d8', to: '#0f9b78', icon: CalendarCheck }, crown: { from: '#fff0b8', to: '#d18a12', icon: Crown },
};
// Ảnh đại diện có khung kim loại. Khung hạng lấy màu theo bậc và thêm chi tiết ở bậc cao; khung khác có biểu tượng ở đáy.
// fx=false: bản gọn cho danh sách, chỉ có viền.
export function FramedAvatar({ player, className, fx = true }: { player: { avatar: string; frame: string; tier: string }; className?: string; fx?: boolean }) {
  const id = useId(), own = FRAME[player.frame], i = own ? 3 : tierIndex(player.tier), tier = TIERS[tierIndex(player.tier)]!, from = own?.from ?? tier.light, to = own?.to ?? tier.dark, I = own?.icon, paint = `url(#${id})`;
  const side = <><path d="M9 38 3 50l6 12z" fill={paint} />{i > 2 && <path d="M8 26-4 18l4 18 8 6zM8 74l-8 6 2-13 6-6z" fill={paint} />}</>;
  return <span aria-hidden className={cn('relative grid size-20 shrink-0', className)}>
    <Avatar name={player.avatar} className="octa col-start-1 row-start-1 m-[7%] size-[86%]" />
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" style={fx ? { filter: `drop-shadow(0 0 7px color-mix(in srgb, ${from} 45%, transparent))` } : undefined}><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset=".18" stopColor={from} /><stop offset=".55" stopColor={to} /><stop offset="1" stopColor={from} /></linearGradient></defs>
      {fx && i > 0 && <>{side}<g transform="matrix(-1 0 0 1 100 0)">{side}</g></>}
      <path d="M20 5h60l15 15v60L80 95H20L5 80V20z" fill="none" stroke={paint} strokeWidth={fx ? 6 : 7} strokeLinejoin="bevel" />{fx && <path d="M21.500 10h57L90 21.500v57L78.500 90h-57L10 78.500v-57z" fill="none" stroke="#070816" strokeOpacity=".6" strokeWidth="1.500" />}
      {fx && <path d="M36-1h28l-6 11H42z" fill={paint} />}{fx && i > 1 && <><path d="m50-9 8 9-8 9-8-9z" fill={from} /><path d="m50-9 8 9H42z" fill="#fff" fillOpacity=".55" /></>}{fx && !I && <path d="M34 101h32l-7-11H41z" fill={paint} />}</svg>
    {I && <span className="hex absolute -bottom-[10%] left-1/2 grid size-[34%] -translate-x-1/2 place-items-center text-background" style={{ background: `linear-gradient(${from}, ${to})` }}><I className="size-[58%]" strokeWidth={2.6} /></span>}</span>;
}
