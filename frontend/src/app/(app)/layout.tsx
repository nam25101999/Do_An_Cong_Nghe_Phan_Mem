'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Award, CalendarDays, Crown, Flame, Home, LogOut, Play, Settings, ShieldCheck, Swords, Trophy, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { Avatar, Bar, Failed, Loading } from '@/components/bits';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import { ArenaProvider, useArena } from '@/lib/arena';
import { useMe, useSetMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const NAV = [['/dashboard', 'Tổng quan', Home], ['/play', 'Chơi', Play], ['/arena', 'Đấu 1v1', Swords], ['/tournaments', 'Giải đấu', Crown], ['/leaderboard', 'Xếp hạng', Trophy], ['/daily', 'Hôm nay', CalendarDays], ['/achievements', 'Thành tựu', Award]] as const;

const TITLES = [...NAV.map(([href, label]) => [href, label] as const), ['/game', 'Đang chơi'], ['/results', 'Kết quả'], ['/profile', 'Hồ sơ'], ['/settings', 'Cài đặt'], ['/admin', 'Quản trị']] as const;

// Thanh báo khi đang tìm trận hoặc có trận mà người chơi ở trang khác.
function ArenaNotice() {
  const { state } = useArena(), path = usePathname(), router = useRouter(), match = state?.match, active = !!match && !['ended', 'cancelled'].includes(match.phase);
  const live = active && match.phase !== 'waiting';
  useEffect(() => { if (live && path !== '/arena/match') router.push('/arena/match'); }, [live, path, router]);
  if (path.startsWith('/arena') || !(state?.searching || active)) return null;
  return <div className="border-b border-primary/50 bg-primary/20"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-sm"><span>{state?.searching ? 'Đang tìm đối thủ cho bạn' : `Phòng ${match?.code} đang chờ người vào`}</span><Link href="/arena" className="font-semibold underline underline-offset-4">Mở</Link></div></div>;
}
function Shell({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe(), path = usePathname(), router = useRouter(), setMe = useSetMe(), focus = path.startsWith('/game/') || path === '/arena/match';
  useEffect(() => { document.title = `${TITLES.find(([href]) => path.startsWith(href))?.[1] ?? 'Đấu trường trí tuệ'} · Brain Arena`; }, [path]);
  if (!me) return null;
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }); setMe(null); router.replace('/'); } catch (e) { toast.error((e as Error).message); } };
  const on = (href: string) => path === href || path.startsWith(`${href}/`);
  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:p-3">Đến nội dung chính</a>
    {!focus && <header className="sticky top-0 z-30 border-b bg-background/95"><div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4"><Logo href="/dashboard" />
      <nav aria-label="Chính" className="ml-2 hidden gap-1 lg:flex">{NAV.map(([href, label]) => <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined} className={cn('rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground', on(href) && 'bg-raised text-foreground')}>{label}</Link>)}</nav>
      <div className="ml-auto flex items-center gap-3"><span className="flex items-center gap-1 font-display font-bold" title="Số ngày chơi liên tiếp"><Flame aria-hidden className={cn('size-5', me.streak ? 'text-warn' : 'text-muted-foreground')} />{me.streak}<span className="sr-only"> ngày chơi liên tiếp</span></span>
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-12 gap-2.5 px-1.5" aria-label="Tài khoản của bạn"><Avatar name={me.avatar} className="size-9" /><span className="hidden w-24 text-left sm:block"><span className="block truncate text-sm">{me.displayName}</span><span className="mb-1 block text-xs font-normal text-muted-foreground">Cấp {me.level}</span><Bar label="Tiến độ lên cấp" value={me.xp - me.levelXp} max={me.nextLevelXp - me.levelXp} className="bg-violet-soft" /></span></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52"><DropdownMenuItem asChild><Link href={`/profile/${me.username}`}><User />Hồ sơ</Link></DropdownMenuItem><DropdownMenuItem asChild className="lg:hidden"><Link href="/daily"><CalendarDays />Thử thách hôm nay</Link></DropdownMenuItem><DropdownMenuItem asChild className="lg:hidden"><Link href="/achievements"><Award />Thành tựu</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/settings"><Settings />Cài đặt</Link></DropdownMenuItem>{me.role === 'ADMIN' && <DropdownMenuItem asChild><Link href="/admin"><ShieldCheck />Quản trị</Link></DropdownMenuItem>}<DropdownMenuSeparator /><DropdownMenuItem onSelect={logout}><LogOut />Đăng xuất</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div></header>}
    <ArenaNotice />
    <main id="main" className={cn('mx-auto w-full px-4', focus ? 'max-w-3xl py-4 sm:py-8' : 'max-w-6xl py-8 pb-28 lg:pb-12')}>{children}</main>
    {!focus && <nav aria-label="Chính" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">{NAV.slice(0, 5).map(([href, label, I]) => <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined} className={cn('grid justify-items-center gap-1 px-0.5 py-2.5 text-[11px] text-muted-foreground', on(href) && 'font-semibold text-violet-soft')}><I aria-hidden className="size-5" />{label}</Link>)}</nav>}
  </>;
}
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: me, error, isPending, refetch } = useMe(), router = useRouter(), path = usePathname(), client = useQueryClient();
  useEffect(() => { if (!isPending && !error && !me) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [me, error, isPending, path, router]);
  // Phiên hết hạn giữa chừng: kiểm tra lại để đưa về trang đăng nhập.
  useEffect(() => client.getQueryCache().subscribe(e => { if (e.type === 'updated' && e.action.type === 'error' && (e.action.error as { status?: number }).status === 401 && e.query.queryKey[0] !== 'me') void client.invalidateQueries({ queryKey: ['me'] }); }), [client]);
  if (error && !me) return <main className="mx-auto max-w-lg p-6 pt-24"><Failed error={error} retry={() => void refetch()} /></main>;
  if (!me) return <main className="mx-auto max-w-6xl p-6 pt-24"><Loading /></main>;
  return <ArenaProvider key={me.id}><Shell>{children}</Shell></ArenaProvider>;
}
