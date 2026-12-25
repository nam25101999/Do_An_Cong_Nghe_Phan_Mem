'use client';
import { Bot, Copy, Loader2, Swords, Users, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FramedAvatar } from '@/components/framed-avatar';
import { useFriends } from '@/components/friends';
import { ModeInfo } from '@/components/mode-info';
import { Loading, PageHead } from '@/components/bits';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { keepLevel, lastLevel, useArena } from '@/lib/arena';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const BOTS = [['EASY', 'Máy dễ'], ['NORMAL', 'Máy vừa'], ['HARD', 'Máy khó']] as const;
function Waited({ from, at }: { from: number; at: number }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(performance.now()), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((from + now - at) / 1000));
  return <span className="font-display text-5xl font-bold tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}
// Bạn bè đang trực tuyến, để mời thẳng vào phòng đang mở.
function InviteFriends() {
  const list = useFriends().data?.friends.filter(f => f.online) ?? [], { send } = useArena(), [sent, setSent] = useState<string[]>([]);
  if (!list.length) return <p className="text-sm text-muted-foreground">Bạn bè đang trực tuyến sẽ hiện ở đây để bạn mời nhanh. <Link href="/friends" className="font-semibold text-violet-soft underline underline-offset-4">Mở danh sách bạn bè</Link></p>;
  return <section className="panel w-full text-left"><h2 className="border-b px-4 py-3 font-semibold">Mời bạn đang trực tuyến</h2><ul className="divide-y">{list.slice(0, 6).map(f => <li key={f.username} className="flex items-center gap-3 px-4 py-2.5"><FramedAvatar player={f} fx={false} className="size-10 text-xl" /><span className="min-w-0 flex-1 truncate font-semibold">{f.displayName}</span><Button size="sm" variant="outline" onClick={async () => { if (await send('room:invite', { username: f.username })) setSent(s => [...s, f.username]); }}>{sent.includes(f.username) ? 'Mời lại' : 'Mời'}</Button></li>)}</ul></section>;
}
export default function ArenaPage() {
  const { state, receivedAt, online, send, clear } = useArena(), me = useMe().data!, router = useRouter(), [busy, setBusy] = useState(false), [code, setCode] = useState('');
  const match = state?.match, run = async (event: string, body?: unknown) => { setBusy(true); await send(event, body); setBusy(false); };
  // Mở từ đường dẫn mời ?ma=ABC123
  useEffect(() => { const c = new URLSearchParams(location.search).get('ma'); if (c) setCode(c.toUpperCase().slice(0, 6)); }, []);
  useEffect(() => { if (match?.phase === 'cancelled') { toast(match.note ?? 'Phòng đã đóng'); clear(); } else if (match && match.phase !== 'waiting' && match.phase !== 'ended') router.replace('/arena/match'); }, [match, clear, router]);
  // Đến từ thẻ “Phòng bạn bè”: cuộn tới đúng khối sau khi trang có nội dung.
  const ready = !!state;
  useEffect(() => { if (ready && location.hash === '#phong') document.getElementById('phong')?.scrollIntoView({ block: 'center' }); }, [ready]);
  if (!state) return online ? <Loading /> : <div role="status" className="grid justify-items-center gap-3 py-20"><Loader2 className="size-8 animate-spin text-electric" /><p>Đang kết nối đấu trường</p></div>;
  if (state.searching) return <section className="mx-auto grid max-w-md justify-items-center gap-5 py-14 text-center"><div className="relative grid size-32 place-items-center"><span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-primary/30 [animation-duration:2s]" /><span className="notch grid size-24 place-items-center bg-primary [--n:18px]"><Swords aria-hidden className="size-11" /></span></div><h1 className="text-2xl font-bold">Đang tìm đối thủ</h1><Waited from={state.searching.waitedMs} at={receivedAt} /><p className="text-muted-foreground">Ưu tiên người có điểm hạng gần {num(me.rating)}. Chờ càng lâu, phạm vi tìm càng rộng. Bạn có thể xem trang khác trong lúc chờ.</p><p className="text-sm text-muted-foreground">Chưa có ai vào? Đấu tập với máy trong lúc vắng người, hoặc hủy rồi tạo phòng mời bạn bè.</p><div className="flex flex-wrap justify-center gap-3"><Button size="lg" disabled={busy} onClick={() => run('practice:start', { level: lastLevel() })}><Bot />Đấu tập với máy</Button><Button size="lg" variant="outline" disabled={busy} onClick={() => run('queue:leave')}>Hủy tìm trận</Button></div></section>;
  // Trận giải đấu và trận với máy không có mã phòng, chỉ chờ bên kia kết nối.
  if (match?.phase === 'waiting' && !match.code) return <section role="status" className="grid justify-items-center gap-4 py-20 text-center"><Loader2 aria-hidden className="size-10 animate-spin text-electric" /><h1 className="text-2xl font-bold">Đang chờ đối thủ vào trận</h1><p className="text-muted-foreground">Trận bắt đầu ngay khi cả hai đã kết nối.</p></section>;
  if (match?.phase === 'waiting') {
    const link = `${location.origin}/arena?ma=${match.code}`, copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => toast.success(done), () => toast.error('Trình duyệt không cho sao chép, bạn chép tay nhé'));
    return <section className="mx-auto grid max-w-md justify-items-center gap-5 py-14 text-center"><h1 className="text-2xl font-bold">Phòng của bạn</h1><p className="text-muted-foreground">Gửi mã này cho bạn bè. Trận bắt đầu ngay khi họ vào.</p><p className="notch bg-raised px-8 py-5 font-display text-5xl font-bold tracking-[.18em] text-electric" aria-label={`Mã phòng ${match.code!.split('').join(' ')}`}>{match.code}</p><div className="flex flex-wrap justify-center gap-2"><Button onClick={() => copy(link, 'Đã chép đường dẫn mời')}><Copy />Chép đường dẫn mời</Button><Button variant="outline" onClick={() => copy(match.code!, 'Đã chép mã phòng')}>Chép mã</Button></div><InviteFriends /><Button variant="ghost" disabled={busy} onClick={() => run('room:leave')}>Đóng phòng</Button></section>;
  }
  return <><PageHead title="Đấu trường 1v1">7 câu, hai người cùng đề. Đúng và nhanh hơn thì nhiều điểm hơn.</PageHead>
    {!online && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Mất kết nối, đang thử lại.</p>}
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]"><section className="notch relative flex flex-col justify-center overflow-hidden bg-linear-to-br from-primary via-[#5a35d8] to-[#1f4fc4] p-7 [--n:22px] sm:p-10 lg:row-span-2"><Swords aria-hidden className="absolute -right-10 -bottom-12 size-72 text-white/10" /><div className="mb-5 flex items-center gap-4"><RankBadge fx tier={me.tier} className="size-20" /><p className="leading-tight"><span className="font-display text-2xl font-bold">Hạng {me.tier}</span><span className="block text-white/85">{num(me.rating)} điểm hạng</span></p></div><h2 className="text-4xl font-bold sm:text-5xl">Đấu hạng</h2><p className="mt-2 max-w-sm text-white/90">Gặp người có trình độ gần bạn. Thắng thì tăng điểm hạng, thua thì giảm.</p><Button size="lg" disabled={busy || !online} onClick={() => run('queue:join')} className="relative mt-7 h-13 self-start bg-none bg-white px-9 text-base text-[#3b1590] shadow-lift"><Swords />Tìm trận</Button></section>
      <section id="phong" className="panel grid scroll-mt-24 content-start gap-5 p-6"><div><h2 className="flex items-center gap-2.5 text-xl font-bold"><Users aria-hidden className="size-5 text-violet-soft" />Chơi với bạn bè</h2><p className="mt-1 text-muted-foreground">Có XP, không ảnh hưởng điểm hạng.</p></div><Button variant="outline" size="lg" disabled={busy || !online} onClick={() => run('room:create')}>Tạo phòng</Button>
        <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void run('room:join', { code }); }}><Label htmlFor="code">Mã phòng</Label><div className="flex gap-2"><Input id="code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={6} autoComplete="off" spellCheck={false} placeholder="ABC234" className="h-11 font-display text-lg tracking-widest uppercase" /><Button type="submit" className="h-11" disabled={busy || !online || code.trim().length < 6}>Vào phòng</Button></div></form></section>
      <section className="panel grid content-start gap-4 p-6"><div><h2 className="flex items-center gap-2.5 text-xl font-bold"><Bot aria-hidden className="size-5 text-good" />Luyện tập với máy</h2><p className="mt-1 text-muted-foreground">Vào trận ngay, không cần chờ người. Có XP, không đổi điểm hạng.</p></div><div role="group" aria-label="Chọn trình độ của máy" className="grid grid-cols-3 gap-2">{BOTS.map(([level, label]) => <Button key={level} variant="outline" className="h-11" disabled={busy || !online} onClick={() => { keepLevel(level); void run('practice:start', { level }); }}>{label}</Button>)}</div></section></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2"><section className="panel p-6"><h2 className="mb-4 text-xl font-bold">Đấu hạng hoạt động thế nào</h2><ModeInfo mode="ranked" tone="text-electric" /></section><section className="panel p-6"><h2 className="mb-4 text-xl font-bold">Phòng bạn bè hoạt động thế nào</h2><ModeInfo mode="room" tone="text-violet-soft" /></section></div>
    <p className="mt-5 text-muted-foreground">Muốn đấu nhiều vòng? <Link href="/tournaments" className="font-semibold text-violet-soft underline underline-offset-4">Xem các giải đấu</Link></p></>;
}
