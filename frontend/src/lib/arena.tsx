'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { api, ApiError } from './api';
import type { ArenaState } from './types';

type Reply = { ok: true; data?: unknown } | { ok: false; error: string };
interface Arena { state: ArenaState | null; receivedAt: number; online: boolean; send: (event: string, body?: unknown) => Promise<boolean>; clear: () => void; offer: string | null }
const LEVEL_KEY = 'brain-arena:trinh-do-may';
export type BotLevel = 'EASY' | 'NORMAL' | 'HARD';
export const lastLevel = (): BotLevel => { try { const v = sessionStorage.getItem(LEVEL_KEY); return v === 'EASY' || v === 'HARD' ? v : 'NORMAL'; } catch { return 'NORMAL'; } };
export const keepLevel = (level: BotLevel) => { try { sessionStorage.setItem(LEVEL_KEY, level); } catch { /* trình duyệt chặn lưu trữ */ } };
const Context = createContext<Arena | null>(null);

// Một kết nối thời gian thực cho cả ứng dụng, nên đang tìm trận vẫn xem được trang khác.
export function ArenaProvider({ children }: { children: React.ReactNode }) {
  const [{ state, receivedAt }, setState] = useState<{ state: ArenaState | null; receivedAt: number }>({ state: null, receivedAt: 0 });
  const client = useQueryClient(), router = useRouter(), live = useRef<string | null>(null); // mã trận đang đấu
  const [offer, setOffer] = useState<string | null>(null); // mã trận mà đối thủ vừa mời đấu lại
  const [online, setOnline] = useState(false), socket = useRef<Socket | null>(null);
  const send = useCallback(async (event: string, body?: unknown) => {
    try {
      const reply = await socket.current!.timeout(6000).emitWithAck(event, body ?? null) as Reply;
      if (!reply.ok) toast.error(reply.error);
      return reply.ok;
    } catch { toast.error('Mất kết nối với đấu trường, đang thử lại'); return false; }
  }, []);
  useEffect(() => {
    const s = io({ path: '/api/socket', addTrailingSlash: false });
    let kicked = false, retry: ReturnType<typeof setTimeout>, expire: ReturnType<typeof setTimeout>;
    socket.current = s;
    s.on('connect', () => { kicked = false; setOnline(true); });
    s.on('disconnect', reason => { setOnline(false); 
      // Máy chủ chủ động ngắt: vừa đổi mật khẩu thì nối lại được bằng phiên mới, bị khóa hoặc phiên cũ thì không.
      if (reason === 'io server disconnect') { kicked = true; retry = setTimeout(() => s.connect(), 1500); }
    });
    s.on('connect_error', () => { if (kicked) toast.error('Phiên đăng nhập đã hết, hãy đăng nhập lại'); kicked = false; });
    s.on('arena:state', (next: ArenaState) => { setState({ state: next, receivedAt: performance.now() });
      // Trận biến mất khi đang đấu: đã xong lúc mình mất kết nối thì mở kết quả, không có kết quả tức là trận đã bị hủy (máy chủ khởi động lại hoặc cả hai rớt mạng).
      const lost = next.match ? null : live.current;
      live.current = next.match && ['countdown', 'question', 'reveal', 'saving'].includes(next.match.phase) ? next.match.id : null;
      if (lost) void api(`/matches/${lost}/result`).then(() => { toast('Trận đấu đã kết thúc khi bạn mất kết nối'); router.push(`/arena/results/${lost}`); }, e => toast.error(e instanceof ApiError && e.status === 404 ? 'Trận đấu bị hủy khi bạn mất kết nối. Trận này không tính điểm.' : 'Trận đấu đã kết thúc khi bạn mất kết nối. Bạn xem kết quả ở trang hồ sơ nhé.'));
      if (next.match?.phase === 'countdown') { setOffer(null); toast.dismiss('rematch'); } });
    s.on('arena:rematch', ({ matchId, from }: { matchId: string; from: string }) => {
      clearTimeout(expire); setOffer(matchId); expire = setTimeout(() => setOffer(null), 28_000);
      toast(`${from} muốn đấu lại với bạn`, { id: 'rematch', duration: 28_000, action: { label: 'Đấu luôn', onClick: () => void send('match:rematch', { matchId }) } });
    });
    s.on('arena:invite', ({ code, from }: { code: string; from: string }) => { toast(`${from} mời bạn đấu 1v1`, { id: `invite-${code}`, duration: 25_000, position: 'bottom-right', action: { label: 'Vào phòng', onClick: () => void send('room:join', { code }) } }); });
    s.on('friends:changed', () => { for (const key of ['friends', 'notifications', 'profile']) void client.invalidateQueries({ queryKey: [key] }); });
    return () => { clearTimeout(retry); clearTimeout(expire); s.disconnect(); };
  }, [send, client, router]);
  const clear = useCallback(() => setState(s => ({ ...s, state: { searching: null, match: null } })), []);
  const value = useMemo(() => ({ state, receivedAt, online, send, clear, offer }), [state, receivedAt, online, send, clear, offer]);
  return <Context value={value}>{children}</Context>;
}
export const useArena = () => useContext(Context)!;
