'use client';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { DailyArt, DuelArt, EndlessArt, RoomArt } from '../mode-art';
import { MODE_INFO, type ModeKey } from '@/lib/modes';
import { useArena } from '@/lib/arena';
import { useDaily, useUnfinished } from '@/lib/queries';
import { num, type Me, type Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

function Card({ mode, art, name, text, status, action, href, tone }: { mode: ModeKey; art: React.ReactNode; name: string; text: string; status: string; action: string; href: string; tone: string }) {
  const info = MODE_INFO[mode];
  const body = <><span className="mb-4 block rounded-lg bg-background/45 py-3 transition-transform duration-200 group-hover:scale-[1.03] max-sm:row-span-5 max-sm:mb-0 max-sm:grid max-sm:place-items-center max-sm:px-2 max-sm:[&_svg]:h-auto max-sm:[&_svg]:w-full">{art}</span><span className="font-display text-xl font-bold">{name}</span><span className="mt-1 mb-4 flex-1 text-sm max-sm:mb-2 text-muted-foreground">{text}</span><span className="mb-3 flex flex-wrap gap-1.5 text-xs max-sm:mb-2"><span className="rounded-sm bg-background/60 px-2 py-1">{info.level}</span><span className="rounded-sm bg-background/60 px-2 py-1 text-violet-soft">{info.short}</span></span><span className="mb-3 text-sm font-semibold max-sm:mb-2">{status}</span><span className={cn('flex items-center gap-1.5 border-t pt-3 max-sm:pt-2 text-sm font-semibold', tone)}>{action}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span></>;
  const className = 'panel lift group flex h-full w-full flex-col p-4 text-left max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)] max-sm:gap-x-4 active:scale-[.99]';
  return <li><Link href={href} className={className}>{body}</Link></li>;
}
export function Modes({ me, profile }: { me: Me; profile?: Profile }) {
  const daily = useDaily().data, run = useUnfinished().data?.game, { state } = useArena(), room = state?.match?.phase === 'waiting' ? state.match.code : null, best = profile?.stats.bestEndless, endless = run?.mode === 'ENDLESS' ? run : null;
  return <section><h2 className="mb-4 text-2xl font-bold">Chế độ chơi</h2><ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <Card mode="daily" art={<DailyArt />} tone="text-gold" name="Thử thách ngày" text="Một đề chung mỗi ngày. So điểm với tất cả mọi người." href="/daily" action={daily?.mine?.status === 'FINISHED' ? 'Xem bảng điểm' : 'Vào đề hôm nay'} status={!daily ? 'Đang tải' : daily.mine?.status === 'FINISHED' ? `Đã xong: ${num(daily.mine.score)} điểm` : daily.mine ? 'Đang chơi dở' : 'Hôm nay chưa chơi'} />
    <Card mode="ranked" art={<DuelArt />} tone="text-electric" name="Đấu 1v1" text="7 câu, hai người cùng đề. Thắng để tăng điểm hạng." href="/arena" action={state?.searching ? 'Đang tìm trận' : 'Tìm đối thủ'} status={`Hạng ${me.tier}, ${num(me.rating)} điểm`} />
    <Card mode="endless" art={<EndlessArt />} tone="text-bad" name="Sinh tồn" text="Ba mạng, câu hỏi khó dần. Trụ càng lâu càng nhiều điểm." href={endless ? `/game/${endless.id}` : '/endless'} action={endless ? 'Chơi tiếp' : 'Vào sinh tồn'} status={endless ? `Đang dở: ${num(endless.score)} điểm, còn ${endless.lives} mạng` : best ? `Kỷ lục: ${num(best)} câu đúng` : 'Chưa có kỷ lục'} />
    <Card mode="room" art={<RoomArt />} tone="text-violet-soft" name="Phòng bạn bè" text="Tạo phòng, gửi mã và đấu với người bạn chọn." href="/arena#phong" action={room ? 'Mở phòng' : 'Tạo hoặc vào phòng'} status={room ? `Phòng ${room} đang chờ` : 'Có XP, không đổi điểm hạng'} />
  </ul></section>;
}
