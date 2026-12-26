'use client';
import { ArrowRight, Gauge, Gift } from 'lucide-react';
import Link from 'next/link';
import { Countdown } from '../countdown';
import { DailyArt, DuelArt, EndlessArt, PracticeArt, RoomArt, TrophyArt } from '../mode-art';
import { SectionHead } from '../bits';
import { MODE_INFO } from '@/lib/modes';
import { useArena } from '@/lib/arena';
import { useDaily, useUnfinished } from '@/lib/queries';
import { num, type Me, type Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CardProps { art: React.ReactNode; tone: string; name: string; text: string; level: string; reward: string; status: string; action: string; href: string; className?: string; big?: boolean; wide?: boolean; extra?: React.ReactNode }
// Thẻ chế độ: hình minh họa phủ kín, chữ đứng trên nền tối dần ở đáy. big là thẻ chính, wide là dải ngang.
function Card({ art, tone, name, text, level, reward, status, action, href, className, big, wide, extra }: CardProps) {
  return <li className={cn('min-w-0', className)} style={{ ['--tone' as string]: tone }}><Link href={href} className={cn('plate lift group flex h-full flex-col justify-end active:scale-[.99]', big ? 'min-h-112 [--c:34px]' : wide ? 'min-h-60 max-sm:min-h-96 [--c:26px]' : 'min-h-88 sm:min-h-100')}>
    <span aria-hidden className="cut absolute inset-px overflow-hidden"><span className={cn('absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-106', big ? 'bottom-20 max-sm:bottom-44' : wide ? 'max-sm:bottom-40 sm:right-6 sm:left-auto sm:w-84' : 'bottom-44')}>{art}</span><span className={cn('absolute inset-0', wide ? 'bg-linear-to-t from-deep via-deep/80 via-45% to-transparent sm:bg-linear-to-r sm:from-deep sm:via-deep/75 sm:via-45%' : 'bg-linear-to-t from-deep via-deep/88 to-transparent', big ? 'via-36%' : !wide && 'via-44% to-64%')} /></span>
    <span className={cn('relative flex flex-col', big ? 'p-6 sm:p-8' : 'p-5', wide && 'sm:my-auto sm:max-w-[58%] sm:p-8')}>
      <span className={cn('title leading-none', big ? 'text-5xl sm:text-6xl' : wide ? 'text-4xl sm:text-5xl' : 'text-3xl')}>{name}</span>
      <span className={cn('mt-2 text-muted-foreground', big || wide ? 'max-w-md' : 'text-sm')}>{text}</span>
      <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs"><span className="flex items-center gap-1.5"><Gauge aria-hidden className="size-3.5 text-tone" />{level}</span><span className="flex items-center gap-1.5"><Gift aria-hidden className="size-3.5 text-tone" />{reward}</span></span>
      {extra}<span className={cn('mt-4 flex items-center justify-between gap-3', big && 'mt-5')}><span className="text-sm font-semibold">{status}</span><span className={cn('flex shrink-0 items-center gap-1.5 bg-[color-mix(in_srgb,var(--tone)_20%,var(--background))] font-display text-lg leading-none font-bold text-tone transition-colors [clip-path:polygon(9px_0,100%_0,calc(100%-9px)_100%,0_100%)] group-hover:bg-tone group-hover:text-background', big ? 'px-7 py-3.5 text-xl' : 'px-4.5 py-2.5')}>{action}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span></span></span></Link></li>;
}
export function Modes({ me, profile, solo = true }: { me: Me; profile?: Profile; solo?: boolean }) {
  const { data: daily, refetch } = useDaily(), run = useUnfinished().data?.game, { state } = useArena(), room = state?.match?.phase === 'waiting' ? state.match.code : null, best = profile?.stats.bestEndless, endless = run?.mode === 'ENDLESS' ? run : null, info = MODE_INFO, done = daily?.mine?.status === 'FINISHED';
  return <section><SectionHead title="Chế độ chơi" /><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <Card big className="sm:col-span-2 lg:row-span-2" tone="var(--electric)" art={<DuelArt />} name="Đấu hạng 1v1" text="7 câu, hai người cùng đề. Đúng và nhanh hơn thì thắng, điểm hạng đổi ngay sau trận." level={info.ranked.level} reward={info.ranked.short} href="/arena" action={state?.searching ? 'Đang tìm' : 'Tìm trận'} status={`Hạng ${me.tier}, ${num(me.rating)} điểm`} />
    <Card tone="var(--gold)" art={<DailyArt />} name="Thử thách ngày" text="Một đề chung mỗi ngày, mỗi người một lượt." level={info.daily.level} reward={info.daily.short} href="/daily" action={done ? 'Bảng điểm' : daily?.mine ? 'Chơi tiếp' : 'Vào đề'} status={!daily ? 'Đang tải' : done ? `${num(daily.mine!.score)} điểm` : daily.mine ? 'Đang chơi dở' : 'Chưa chơi'} extra={daily && <span className="mt-3"><Countdown at={daily.nextAt} label="Đề mới sau" onEnd={refetch} /></span>} />
    <Card tone="var(--bad)" art={<EndlessArt />} name="Sinh tồn" text="Ba mạng, câu hỏi khó dần. Trụ càng lâu càng nhiều điểm." level={info.endless.level} reward={info.endless.short} href={endless ? `/game/${endless.id}` : '/endless'} action={endless ? 'Chơi tiếp' : 'Thử sức'} status={endless ? `Còn ${endless.lives} mạng` : best ? `Kỷ lục ${num(best)} câu` : 'Chưa có kỷ lục'} />
    {solo && <Card tone="var(--good)" art={<PracticeArt />} name="Luyện tập" text="Tự chọn chủ đề và độ khó, có giải thích từng câu." level="Tự chọn" reward="Điểm ÷ 10 + 20 XP" href="/play" action="Chọn đề" status="10 câu" />}
    <Card className={cn(!solo && 'sm:col-span-2')} tone="var(--neon)" art={<RoomArt />} name="Phòng riêng" text="Tạo phòng, gửi mã và đấu với người bạn chọn." level={info.room.level} reward={info.room.short} href="/arena#phong" action={room ? 'Mở phòng' : 'Tạo phòng'} status={room ? `Phòng ${room}` : 'Không đổi hạng'} />
    <Card wide className="sm:col-span-2 lg:col-span-4" tone="var(--cyan)" art={<TrophyArt />} name="Giải đấu" text="Đấu loại trực tiếp, thua một trận là dừng. Người cuối cùng trụ lại nâng cúp." level="Dễ đến Chuyên gia" reward="Vô địch 500 XP" href="/tournaments" action="Xem giải" status="Không ảnh hưởng điểm hạng" />
  </ul></section>;
}
