'use client';
import { Copy, Loader2, Swords, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loading, PageHead } from '@/components/bits';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useArena } from '@/lib/arena';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

function Waited({ from, at }: { from: number; at: number }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(performance.now()), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((from + now - at) / 1000));
  return <span className="font-display text-5xl font-bold tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}
export default function ArenaPage() {
  const { state, receivedAt, online, send, clear } = useArena(), me = useMe().data!, router = useRouter(), [busy, setBusy] = useState(false), [code, setCode] = useState('');
  const match = state?.match, run = async (event: string, body?: unknown) => { setBusy(true); await send(event, body); setBusy(false); };
  // Mở từ đường dẫn mời ?ma=ABC123
  useEffect(() => { const c = new URLSearchParams(location.search).get('ma'); if (c) setCode(c.toUpperCase().slice(0, 6)); }, []);
  useEffect(() => { if (match?.phase === 'cancelled') { toast(match.note ?? 'Phòng đã đóng'); clear(); } else if (match && match.phase !== 'waiting' && match.phase !== 'ended') router.replace('/arena/match'); }, [match, clear, router]);
  if (!state) return online ? <Loading /> : <div role="status" className="grid justify-items-center gap-3 py-20"><Loader2 className="size-8 animate-spin text-electric" /><p>Đang kết nối đấu trường</p></div>;
  if (state.searching) return <section className="mx-auto grid max-w-md justify-items-center gap-5 py-14 text-center"><div className="relative grid size-32 place-items-center"><span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-primary/30 [animation-duration:2s]" /><span className="notch grid size-24 place-items-center bg-primary [--n:18px]"><Swords aria-hidden className="size-11" /></span></div><h1 className="text-2xl font-bold">Đang tìm đối thủ</h1><Waited from={state.searching.waitedMs} at={receivedAt} /><p className="text-muted-foreground">Ưu tiên người có điểm hạng gần {num(me.rating)}. Chờ càng lâu, phạm vi tìm càng rộng. Bạn có thể xem trang khác trong lúc chờ.</p><p className="text-sm text-muted-foreground">Chưa có ai vào? Hủy rồi tạo phòng mời bạn bè, hoặc <Link href="/play" className="font-semibold text-violet-soft underline underline-offset-4">xem các cách chơi một mình</Link>.</p><Button size="lg" variant="outline" disabled={busy} onClick={() => run('queue:leave')}>Hủy tìm trận</Button></section>;
  if (match?.phase === 'waiting') {
    const link = `${location.origin}/arena?ma=${match.code}`, copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => toast.success(done), () => toast.error('Trình duyệt không cho sao chép, bạn chép tay nhé'));
    return <section className="mx-auto grid max-w-md justify-items-center gap-5 py-14 text-center"><h1 className="text-2xl font-bold">Phòng của bạn</h1><p className="text-muted-foreground">Gửi mã này cho bạn bè. Trận bắt đầu ngay khi họ vào.</p><p className="notch bg-raised px-8 py-5 font-display text-5xl font-bold tracking-[.18em] text-electric" aria-label={`Mã phòng ${match.code!.split('').join(' ')}`}>{match.code}</p><div className="flex flex-wrap justify-center gap-2"><Button onClick={() => copy(link, 'Đã chép đường dẫn mời')}><Copy />Chép đường dẫn mời</Button><Button variant="outline" onClick={() => copy(match.code!, 'Đã chép mã phòng')}>Chép mã</Button></div><Button variant="ghost" disabled={busy} onClick={() => run('room:leave')}>Đóng phòng</Button></section>;
  }
  return <><PageHead title="Đấu trường 1v1">7 câu, hai người cùng đề. Đúng và nhanh hơn thì nhiều điểm hơn.</PageHead>
    {!online && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3"><WifiOff aria-hidden className="size-5 text-warn" />Mất kết nối, đang thử lại.</p>}
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]"><section className="notch relative overflow-hidden bg-primary p-7 [--n:22px] sm:p-10"><Swords aria-hidden className="absolute -right-8 -bottom-10 size-60 text-white/10" /><h2 className="text-3xl font-bold">Đấu hạng</h2><p className="mt-2 max-w-sm text-white/90">Bạn có {num(me.rating)} điểm, hạng {me.tier}. Thắng thì tăng điểm hạng, thua thì giảm.</p><Button size="lg" disabled={busy || !online} onClick={() => run('queue:join')} className="mt-6 h-12 bg-white px-8 text-base text-[#3b1590] hover:bg-white/90">Tìm trận</Button></section>
      <section className="panel grid content-start gap-5 p-6"><div><h2 className="text-xl font-semibold">Chơi với bạn bè</h2><p className="mt-1 text-muted-foreground">Có XP, không ảnh hưởng điểm hạng.</p></div><Button variant="outline" size="lg" disabled={busy || !online} onClick={() => run('room:create')}>Tạo phòng</Button>
        <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void run('room:join', { code }); }}><Label htmlFor="code">Mã phòng</Label><div className="flex gap-2"><Input id="code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={6} autoComplete="off" spellCheck={false} placeholder="ABC234" className="h-11 font-display text-lg tracking-widest uppercase" /><Button type="submit" className="h-11" disabled={busy || !online || code.trim().length < 6}>Vào phòng</Button></div></form></section></div>
    <p className="mt-5 text-muted-foreground">Muốn đấu nhiều vòng? <Link href="/tournaments" className="font-semibold text-violet-soft underline underline-offset-4">Xem các giải đấu</Link></p></>;
}
