'use client';
import { Bot, Copy, Loader2, Swords, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FramedAvatar } from '@/components/framed-avatar';
import { useFriends } from '@/components/friends';
import { ModeInfo } from '@/components/mode-info';
import { Avatar, Loading, PageHead, SectionHead } from '@/components/bits';
import { DuelArt, RoomArt } from '@/components/mode-art';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { keepLevel, lastLevel, useArena } from '@/lib/arena';
import { TIERS, tierIndex } from '@/lib/rank';
import { num } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useMe } from '@/lib/use-me';

const BOTS = [['EASY', 'Máy dễ'], ['NORMAL', 'Máy vừa'], ['HARD', 'Máy khó']] as const;
function Waited({ from, at }: { from: number; at: number }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(performance.now()), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((from + now - at) / 1000));
  return <span className="font-display text-7xl leading-none font-extrabold tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}
// Bạn bè đang trực tuyến, để mời thẳng vào phòng đang mở.
function InviteFriends() {
  const list = useFriends().data?.friends.filter(f => f.online) ?? [], { send } = useArena(), [sent, setSent] = useState<string[]>([]);
  if (!list.length) return <p className="text-sm text-muted-foreground">Bạn bè đang trực tuyến sẽ hiện ở đây để bạn mời nhanh. <Link href="/friends" className="font-semibold text-violet-soft underline underline-offset-4">Mở danh sách bạn bè</Link></p>;
  return <section className="panel w-full text-left"><h2 className="border-b px-4 py-3 font-display text-xl font-bold">Mời bạn đang trực tuyến</h2><ul className="divide-y">{list.slice(0, 6).map(f => <li key={f.username} className="flex items-center gap-3 px-4 py-2.5"><FramedAvatar player={f} fx={false} className="size-10" /><span className="min-w-0 flex-1 truncate font-semibold">{f.displayName}</span><Button size="sm" variant="outline" onClick={async () => { if (await send('room:invite', { username: f.username })) setSent(s => [...s, f.username]); }}>{sent.includes(f.username) ? 'Mời lại' : 'Mời'}</Button></li>)}</ul></section>;
}
export default function ArenaPage() {
  const { state, receivedAt, online, send, clear } = useArena(), me = useMe().data!, [busy, setBusy] = useState(false), [code, setCode] = useState('');
  const match = state?.match, run = async (event: string, body?: unknown) => { setBusy(true); await send(event, body); setBusy(false); };
  // Mở từ đường dẫn mời ?ma=ABC123
  useEffect(() => { const c = new URLSearchParams(location.search).get('ma'); if (c) setCode(c.toUpperCase().slice(0, 6)); }, []);
  useEffect(() => { if (match?.phase === 'cancelled') { toast(match.note ?? 'Phòng đã đóng'); clear(); } }, [match, clear]); // vào trận thì khung chung của ứng dụng tự chuyển trang
  // Đến từ thẻ “Phòng bạn bè”: cuộn tới đúng khối sau khi trang có nội dung.
  const ready = !!state;
  useEffect(() => { if (ready && location.hash === '#phong') document.getElementById('phong')?.scrollIntoView({ block: 'center' }); }, [ready]);
  if (!state) return online ? <Loading /> : <div role="status" className="grid justify-items-center gap-3 py-20"><Loader2 className="size-8 animate-spin text-electric" /><p>Đang kết nối đấu trường</p></div>;
  if (state.searching) return <section className="mx-auto grid max-w-2xl justify-items-center gap-5 py-6 text-center"><h1 className="title text-5xl sm:text-7xl">Đang tìm đối thủ</h1>
    <div className="relative my-2 grid size-72 place-items-center sm:size-84"><span aria-hidden className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_15%,color-mix(in_srgb,var(--electric)_55%,transparent)_15%_15.6%)] mask-radial-from-60% mask-radial-to-100%" /><span aria-hidden className="absolute inset-0 animate-scan rounded-full bg-[conic-gradient(from_0deg,transparent_62%,color-mix(in_srgb,var(--cyan)_60%,transparent))] mask-radial-from-99% mask-radial-to-100%" /><span aria-hidden className="absolute inset-[30%] animate-ping rounded-full border-2 border-cyan/60 [animation-duration:2.4s]" /><FramedAvatar player={me} className="size-28 sm:size-32" /></div>
    <Waited from={state.searching.waitedMs} at={receivedAt} /><p className="max-w-md text-muted-foreground">Ưu tiên người có điểm hạng gần {num(me.rating)}. Chờ càng lâu, phạm vi tìm càng rộng. Bạn có thể xem trang khác trong lúc chờ.</p><div className="flex flex-wrap justify-center gap-3"><Button size="xl" disabled={busy} onClick={() => run('practice:start', { level: lastLevel() })}><Bot />Đấu tập với máy</Button><Button size="xl" variant="outline" disabled={busy} onClick={() => run('queue:leave')}>Hủy tìm trận</Button></div><p className="max-w-md text-sm text-muted-foreground">Chưa có ai vào? Đấu tập với máy trong lúc vắng người, hoặc hủy rồi tạo phòng mời bạn bè.</p></section>;
  // Trận giải đấu và trận với máy không có mã phòng, chỉ chờ bên kia kết nối.
  if (match?.phase === 'waiting' && !match.code) return <section role="status" className="grid justify-items-center gap-5 py-20 text-center"><Loader2 aria-hidden className="size-14 animate-spin text-cyan" /><h1 className="title text-5xl">Đang chờ đối thủ vào trận</h1><p className="text-muted-foreground">Trận bắt đầu ngay khi cả hai đã kết nối.</p></section>;
  if (match?.phase === 'waiting') {
    const link = `${location.origin}/arena?ma=${match.code}`, copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => toast.success(done), () => toast.error('Trình duyệt không cho sao chép, bạn chép tay nhé'));
    return <section className="mx-auto grid max-w-3xl gap-6 [--tone:var(--neon)]"><div className="text-center"><h1 className="title text-5xl sm:text-7xl">Phòng của bạn</h1><p className="mt-2 text-muted-foreground">Gửi mã này cho bạn bè. Trận bắt đầu ngay khi họ vào.</p></div>
      <div className="plate grid items-center gap-8 px-5 py-9 [--c:34px] sm:px-10"><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"><div className="grid justify-items-center gap-3 text-center"><FramedAvatar player={me} className="size-24 sm:size-32" /><p className="mt-1 max-w-full truncate font-display text-xl font-bold">{me.displayName}</p></div><span aria-hidden className="title text-4xl text-gold italic sm:text-6xl">VS</span><div className="grid justify-items-center gap-3 text-center"><span aria-hidden className="octa well grid size-24 animate-breathe place-items-center font-display text-6xl font-bold text-muted-foreground sm:size-32">?</span><p className="mt-1 font-display text-xl font-bold text-muted-foreground">Đang chờ</p></div></div>
        <div className="grid justify-items-center gap-4"><p className="well rounded-xl py-3 pr-5 pl-8 font-display text-6xl leading-none font-extrabold tracking-[.22em] text-cyan shadow-[inset_0_0_0_1px_var(--cyan),0_0_30px_-8px_var(--cyan)] sm:text-7xl" aria-label={`Mã phòng ${match.code!.split('').join(' ')}`}>{match.code}</p><div className="flex flex-wrap justify-center gap-2"><Button size="lg" onClick={() => copy(link, 'Đã chép đường dẫn mời')}><Copy />Chép đường dẫn mời</Button><Button size="lg" variant="outline" onClick={() => copy(match.code!, 'Đã chép mã phòng')}>Chép mã</Button></div></div></div>
      <InviteFriends /><Button variant="ghost" className="justify-self-center" disabled={busy} onClick={() => run('room:leave')}>Đóng phòng</Button></section>;
  }
  const mine = tierIndex(me.tier);
  return <><PageHead title="Đấu trường 1v1">7 câu, hai người cùng đề. Đúng và nhanh hơn thì nhiều điểm hơn.</PageHead>
    {!online && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Mất kết nối, đang thử lại.</p>}
    <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]"><section className="plate relative flex min-h-130 flex-col p-6 [--c:38px] [--tone:var(--electric)] sm:p-10 lg:row-span-2"><span aria-hidden className="cut absolute inset-px overflow-hidden"><span className="absolute top-0 bottom-28 -right-[18%] w-[95%] opacity-90 max-sm:-right-1/4 max-sm:bottom-1/3 max-sm:w-[125%] max-sm:opacity-45"><DuelArt /></span><span className="absolute inset-0 bg-linear-to-r from-deep from-20% via-deep/60 via-46% to-transparent to-70%" /></span>
        <div className="relative"><h2 className="title text-5xl sm:text-7xl">Đấu hạng</h2><p className="mt-2 max-w-sm text-muted-foreground">Gặp người có trình độ gần bạn. Thắng thì tăng điểm hạng, thua thì giảm.</p>
          <div className="mt-8 flex items-center gap-5"><RankBadge fx tier={me.tier} className="size-28 sm:size-36" /><p className="leading-tight"><span className="title block text-4xl">Hạng {me.tier}</span><span className="font-display text-2xl font-bold text-cyan">{num(me.rating)}</span><span className="text-muted-foreground"> điểm hạng</span></p></div></div>
        <Button variant="cta" size="xl" disabled={busy || !online} onClick={() => run('queue:join')} className="mt-8 h-18 min-w-64 self-start text-3xl max-sm:w-full"><Swords className="size-7!" />Tìm trận</Button>
        <ol aria-label="Các bậc hạng" className="relative mt-auto grid grid-cols-6 gap-1 pt-9">{TIERS.map((t, i) => <li key={t.name} aria-current={i === mine ? 'step' : undefined} className={cn('grid justify-items-center gap-1 rounded-lg py-2 text-center text-xs', i === mine ? 'well font-semibold' : i > mine && 'text-muted-foreground')}><RankBadge tier={t.name} className={cn('size-9 sm:size-11', i > mine && 'opacity-55 grayscale-60')} /><span>{t.name}</span><span className="text-muted-foreground tabular-nums">{num(t.min)}</span></li>)}</ol></section>
      <section id="phong" className="plate grid scroll-mt-24 content-center gap-4 p-6 [--c:26px] [--tone:var(--neon)]"><span aria-hidden className="absolute -top-2 right-2 h-32 w-42 mask-radial-from-30% mask-radial-to-70%"><RoomArt /></span><div className="relative pr-28"><h2 className="title text-3xl">Chơi với bạn bè</h2><p className="mt-1 text-sm text-muted-foreground">Có XP, không ảnh hưởng điểm hạng.</p></div><Button size="lg" className="relative" disabled={busy || !online} onClick={() => run('room:create')}>Tạo phòng</Button>
        <form className="grid gap-2 border-t pt-4" onSubmit={e => { e.preventDefault(); void run('room:join', { code }); }}><Label htmlFor="code">Mã phòng</Label><div className="flex gap-2"><Input id="code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={6} autoComplete="off" spellCheck={false} placeholder="ABC234" className="h-12 font-display text-2xl! font-bold tracking-[.2em] uppercase" /><Button type="submit" variant="outline" className="h-12" disabled={busy || !online || code.trim().length < 6}>Vào phòng</Button></div></form></section>
      <section className="plate grid content-center gap-5 p-6 [--c:26px] [--tone:var(--good)]"><div className="flex items-center gap-4"><Avatar name="robot" className="size-15" /><div><h2 className="title text-3xl">Luyện tập với máy</h2><p className="text-sm text-muted-foreground">Vào trận ngay, không cần chờ. Có XP, không đổi điểm hạng.</p></div></div><div role="group" aria-label="Chọn trình độ của máy" className="grid grid-cols-3 gap-2">{BOTS.map(([level, label], i) => <Button key={level} variant="outline" className="grid h-20 content-center gap-2.5 px-1" disabled={busy || !online} onClick={() => { keepLevel(level); void run('practice:start', { level }); }}><span aria-hidden className="flex gap-1">{[0, 1, 2].map(k => <span key={k} className={cn('h-1.5 w-5 -skew-x-24 rounded-[1px]', k <= i ? 'bg-good' : 'bg-input')} />)}</span>{label}</Button>)}</div></section></div>
    <div className="mt-12 grid gap-x-10 gap-y-10 lg:grid-cols-2"><section><SectionHead title="Luật đấu hạng" /><ModeInfo mode="ranked" tone="text-electric" /></section><section className="[--tone:var(--neon)]"><SectionHead title="Luật phòng bạn bè" /><ModeInfo mode="room" tone="text-violet-soft" /></section></div>
    <p className="mt-8 text-muted-foreground">Muốn đấu nhiều vòng? <Link href="/tournaments" className="font-semibold text-violet-soft underline underline-offset-4">Xem các giải đấu</Link></p></>;
}
