'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Award, CalendarDays, Crown, Flame, Gamepad2, Home, LogOut, Settings, ShieldCheck, Swords, Trophy, User, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Failed, Loading } from '@/components/bits';
import { Celebrate } from '@/components/celebrate';
import { Logo } from '@/components/logo';
import { Backdrop } from '@/components/particles';
import { RankBadge } from '@/components/rank-badge';
import { Notifications } from '@/components/notifications';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import { ArenaProvider, useArena } from '@/lib/arena';
import { num, type Me } from '@/lib/types';
import { useMe, useSetMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const NAV = [['/dashboard', 'Tổng quan', Home], ['/play', 'Chơi', Gamepad2], ['/arena', 'Đấu 1v1', Swords], ['/tournaments', 'Giải đấu', Crown], ['/leaderboard', 'Xếp hạng', Trophy], ['/daily', 'Hôm nay', CalendarDays], ['/achievements', 'Thành tựu', Award]] as const;

const TITLES = [...NAV.map(([href, label]) => [href, label] as const), ['/game', 'Đang chơi'], ['/results', 'Kết quả'], ['/endless', 'Sinh tồn'], ['/friends', 'Bạn bè'], ['/profile', 'Hồ sơ'], ['/settings', 'Cài đặt'], ['/admin', 'Quản trị']] as const;

// Mỗi khu có ánh sáng nền riêng: [màu chính, màu phụ].
const TONES: [string, string, string?][] = [['/arena', 'var(--electric)', 'var(--bad)'], ['/daily', 'var(--gold)'], ['/endless', 'var(--bad)', 'var(--primary)'], ['/tournaments', 'var(--cyan)', 'var(--primary)'], ['/leaderboard', 'var(--gold)', 'var(--primary)'], ['/achievements', 'var(--gold)', 'var(--neon)'], ['/play', 'var(--good)'], ['/friends', 'var(--neon)', 'var(--cyan)']];
const DOCK = [NAV[0], NAV[2], NAV[1], NAV[3], NAV[4]] as const; // thanh dưới của điện thoại: nút Chơi nằm giữa

// Vạch sáng trượt tới mục đang mở.
function NavBar({ on }: { on: (href: string) => boolean }) {
  const list = useRef<HTMLElement>(null), [beam, setBeam] = useState<{ x: number; w: number } | null>(null), active = NAV.find(([href]) => on(href))?.[0];
  useEffect(() => {
    const el = list.current!, measure = () => { const a = el.querySelector<HTMLElement>('[aria-current=page]'); setBeam(a ? { x: a.offsetLeft, w: a.offsetWidth } : null); };
    measure(); const o = new ResizeObserver(measure); o.observe(el); void document.fonts.ready.then(measure); return () => o.disconnect();
  }, [active]);
  return <nav ref={list} aria-label="Chính" className="relative hidden h-full flex-1 justify-center md:flex">{NAV.map(([href, label, I]) => <Link key={href} href={href} title={label} aria-label={label} aria-current={on(href) ? 'page' : undefined} className={cn('group title relative flex h-full items-center gap-2 px-3.5 text-lg font-bold! text-muted-foreground transition-colors hover:text-foreground 2xl:px-4.5', on(href) && 'text-foreground')}><I aria-hidden className={cn('size-5 transition-colors group-hover:text-violet-soft xl:hidden 2xl:block 2xl:size-4.5', on(href) && 'text-violet-soft')} /><span className="max-xl:hidden">{label}</span></Link>)}
    {beam && <span aria-hidden className="pointer-events-none absolute bottom-0 left-0 transition-[transform,width] duration-300 ease-out" style={{ width: beam.w, transform: `translateX(${beam.x}px)` }}><span className="absolute inset-x-1 bottom-0 h-14 bg-linear-to-t from-primary/35 to-transparent [clip-path:polygon(14%_0,86%_0,100%_100%,0_100%)]" /><span className="beam absolute inset-x-1 bottom-0 h-0.75" /></span>}</nav>;
}
// Thẻ người chơi trên thanh đầu: ảnh nằm trong vòng XP, cấp ở góc, hạng bên cạnh.
function PlayerPlate({ me }: { me: Me }) {
  const p = Math.min(1, (me.xp - me.levelXp) / (me.nextLevelXp - me.levelXp)), c = 2 * Math.PI * 23;
  return <><span className="relative grid size-13 shrink-0 place-items-center"><svg viewBox="0 0 52 52" role="progressbar" aria-label="Tiến độ lên cấp" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} className="absolute inset-0 size-full! -rotate-90"><circle cx="26" cy="26" r="23" fill="none" stroke="var(--raised)" strokeWidth="4" /><circle cx="26" cy="26" r="23" fill="none" stroke="var(--neon)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} className="transition-[stroke-dasharray] duration-700" /></svg><Avatar name={me.avatar} className="size-9 rounded-full [clip-path:none]!" /><span aria-hidden className="hex absolute -right-1 -bottom-1 grid h-6 w-5.5 place-items-center bg-linear-to-b from-neon to-primary font-display text-sm leading-none font-bold text-white">{me.level}</span></span>
    <span className="sr-only">Tài khoản của bạn: </span><span className="hidden max-w-32 text-left sm:block"><span className="block truncate font-display text-lg leading-tight font-bold">{me.displayName}</span><span className="flex items-center gap-1.5 text-xs font-normal text-muted-foreground"><RankBadge tier={me.tier} className="size-5!" />{num(me.rating)}<span className="sr-only"> điểm hạng, cấp {me.level}</span></span></span></>;
}
// Thanh báo khi đang tìm trận hoặc có trận mà người chơi ở trang khác.
function ArenaNotice() {
  const { state } = useArena(), path = usePathname(), router = useRouter(), match = state?.match, active = !!match && !['ended', 'cancelled'].includes(match.phase);
  const live = active && match.phase !== 'waiting';
  // Tải sẵn trang trận đấu, để mạng chậm cũng không mất thời gian trả lời câu đầu.
  useEffect(() => router.prefetch('/arena/match'), [router]);
  // Từ trang đấu trường thì thay luôn trang đó, để nút quay lại không đưa về màn chờ.
  useEffect(() => { if (live && path !== '/arena/match') router[path === '/arena' ? 'replace' : 'push']('/arena/match'); }, [live, path, router]);
  if (path.startsWith('/arena') || !(state?.searching || active)) return null;
  return <div className="relative border-b border-primary/50 bg-linear-to-r from-primary/35 via-primary/15 to-electric/30"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-sm"><span className="flex items-center gap-2.5"><span aria-hidden className="size-2 animate-ping rounded-full bg-cyan" />{state?.searching ? 'Đang tìm đối thủ cho bạn' : `Phòng ${match?.code} đang chờ người vào`}</span><Link href="/arena" className="font-semibold underline underline-offset-4">Mở</Link></div></div>;
}
function Shell({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe(), path = usePathname(), router = useRouter(), setMe = useSetMe(), focus = path.startsWith('/game/') || path === '/arena/match';
  useEffect(() => { document.title = `${TITLES.find(([href]) => path.startsWith(href))?.[1] ?? 'Đấu trường trí tuệ'} · Brain Arena`; }, [path]);
  if (!me) return null;
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }); setMe(null); router.replace('/'); } catch (e) { toast.error((e as Error).message); } };
  const on = (href: string) => path === href || path.startsWith(`${href}/`);
  const [, tone, second] = TONES.find(([href]) => path.startsWith(href)) ?? ['', 'var(--primary)'];
  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:p-3">Đến nội dung chính</a>
    <Backdrop tone={path.startsWith('/arena/match') ? 'var(--electric)' : tone} second={second} still={path !== '/dashboard'} />
    {!focus && <header className="sticky top-0 z-30 bg-background/92 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-linear-to-r after:from-transparent after:via-input after:to-transparent"><div className="mx-auto flex h-18 max-w-[88rem] items-center gap-3 px-4 sm:gap-5 lg:px-6"><Logo href="/dashboard" compact />
      <NavBar on={on} />
      <div className="ml-auto flex items-center gap-1 sm:gap-2"><span className="well flex h-10 items-center gap-1 rounded-lg px-2.5 font-display text-lg font-bold" title="Số ngày chơi liên tiếp"><Flame aria-hidden className={cn('size-5', me.streak ? 'fill-gold/35 text-gold' : 'text-muted-foreground')} />{me.streak}<span className="sr-only"> ngày chơi liên tiếp</span></span><Notifications key={me.id} user={me.username} />
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-15 gap-3 px-1.5 has-[>svg]:px-1.5"><PlayerPlate me={me} /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60"><DropdownMenuItem asChild><Link href={`/profile/${me.username}`}><User />Hồ sơ</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/friends"><Users />Bạn bè</Link></DropdownMenuItem><DropdownMenuItem asChild className="md:hidden"><Link href="/daily"><CalendarDays />Thử thách hôm nay</Link></DropdownMenuItem><DropdownMenuItem asChild className="md:hidden"><Link href="/achievements"><Award />Thành tựu</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/settings"><Settings />Cài đặt</Link></DropdownMenuItem>{me.role === 'ADMIN' && <DropdownMenuItem asChild><Link href="/admin"><ShieldCheck />Quản trị</Link></DropdownMenuItem>}<DropdownMenuSeparator /><DropdownMenuItem onSelect={logout}><LogOut />Đăng xuất</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div></header>}
    <ArenaNotice />
    <main id="main" key={path} style={{ ['--tone' as string]: tone }} className={cn('mx-auto w-full animate-page px-4 lg:px-6', focus ? 'max-w-5xl py-4 sm:py-6' : 'max-w-[84rem] py-6 pb-32 sm:py-9 md:pb-16')}>{children}</main>
    <Celebrate me={me} hold={focus} />
    {!focus && <nav aria-label="Chính" className="fixed inset-x-0 bottom-0 z-30 bg-deep/97 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--border),0_-18px_40px_-10px_var(--background)] md:hidden"><div className="grid grid-cols-5">{DOCK.map(([href, label, I], i) => i === 2
      ? <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined} className="relative grid justify-items-center content-end pb-1.5 text-[11px] font-semibold"><span aria-hidden className="hex absolute -top-5 grid h-15 w-13 place-items-center bg-linear-to-b from-[#c09bff] to-electric"><span className="hex grid h-13.5 w-11.5 place-items-center bg-linear-to-b from-primary to-[#4a21b8]"><I className="size-6 text-white" /></span></span>{label}</Link>
      : <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined} className={cn('relative grid min-h-15 content-center justify-items-center gap-1 px-0.5 text-[11px] text-muted-foreground transition-colors active:bg-raised', on(href) && 'font-semibold text-foreground')}>{on(href) && <span aria-hidden className="beam absolute inset-x-3 top-0 h-0.5" />}<I aria-hidden className={cn('size-5', on(href) && 'text-violet-soft')} />{label}</Link>)}</div></nav>}
  </>;
}
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: me, error, isPending, refetch } = useMe(), router = useRouter(), path = usePathname(), client = useQueryClient();
  useEffect(() => { if (!isPending && !error && !me) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [me, error, isPending, path, router]);
  // Phiên hết hạn giữa chừng: kiểm tra lại để đưa về trang đăng nhập.
  useEffect(() => client.getQueryCache().subscribe(e => { if (e.type === 'updated' && e.action.type === 'error' && (e.action.error as { status?: number }).status === 401 && e.query.queryKey[0] !== 'me') void client.invalidateQueries({ queryKey: ['me'] }); }), [client]);
  if (error && !me) return <main className="mx-auto max-w-lg p-6 pt-24"><Failed error={error} retry={() => void refetch()} /></main>;
  if (!me) return <main className="mx-auto max-w-7xl p-6 pt-24"><Loading /></main>;
  return <ArenaProvider key={me.id}><Shell>{children}</Shell></ArenaProvider>;
}
