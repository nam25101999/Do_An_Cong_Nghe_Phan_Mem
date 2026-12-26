'use client';
import { useQuery } from '@tanstack/react-query';
import { Award, Bell, Crown, Gift, Trophy, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { api } from '@/lib/api';
import { when, type Notice } from '@/lib/types';
import { cn } from '@/lib/utils';

const ICON = { mission: Gift, achievement: Award, season: Trophy, tournament: Crown, friend: UserPlus }, KEY = 'brain-arena:da-xem';
const read = (user: string): string[] => { try { return JSON.parse(localStorage.getItem(`${KEY}:${user}`) ?? '[]') as string[]; } catch { return []; } };

// Thông báo lấy từ dữ liệu thật trên máy chủ; “đã xem” chỉ nhớ trên trình duyệt này.
export function Notifications({ user }: { user: string }) {
  const { data, error } = useQuery({ queryKey: ['notifications'], queryFn: () => api<Notice[]>('/notifications'), refetchInterval: 60_000 }), [seen, setSeen] = useState(() => read(user));
  const [fresh, setFresh] = useState<string[]>([]), unread = data?.filter(n => !seen.includes(n.id)) ?? [];
  const open = (on: boolean) => { if (!on || !data) return; const ids = data.map(n => n.id); setFresh(unread.map(n => n.id)); setSeen(ids); try { localStorage.setItem(`${KEY}:${user}`, JSON.stringify(ids)); } catch { /* trình duyệt chặn lưu trữ */ } };
  return <DropdownMenu onOpenChange={open}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-lg" className="relative" aria-label={unread.length ? `Thông báo, ${unread.length} mục mới` : 'Thông báo'}><Bell className="size-5!" />{unread.length > 0 && <span aria-hidden className="absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 animate-pop place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-background">{unread.length}</span>}</Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="max-h-[70dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto"><DropdownMenuLabel className="title text-2xl">Thông báo</DropdownMenuLabel><DropdownMenuSeparator />
      {error ? <p className="p-3 text-sm text-muted-foreground">{error.message}</p> : !data?.length ? <p className="p-3 text-sm text-muted-foreground">Chưa có gì mới. Thành tựu, phần thưởng và giải đấu của bạn sẽ hiện ở đây.</p> : data.map(n => { const I = ICON[n.kind]; return <DropdownMenuItem key={n.id} asChild className={cn('items-start gap-3 p-2.5', fresh.includes(n.id) && 'bg-primary/15')}><Link href={n.href}><span aria-hidden className={cn('hex grid h-10 w-9 shrink-0 place-items-center', n.kind === 'mission' ? 'bg-good/20' : 'bg-gold/20')}><I className={cn('size-4.5', n.kind === 'mission' ? 'text-good' : 'text-gold')} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{n.title}</span><span className="block text-muted-foreground">{n.text}</span>{n.at && <span className="block text-xs text-muted-foreground">{when(n.at)}</span>}</span></Link></DropdownMenuItem>; })}</DropdownMenuContent></DropdownMenu>;
}
