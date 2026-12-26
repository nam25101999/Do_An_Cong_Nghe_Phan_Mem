import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { api, ApiError } from './api';
import { SERVER } from './server';
import { getToken } from './session';
import { isWeb } from './theme';
import { toast } from './toast';
import type { ArenaState } from './types';

type Reply = { ok: true; data?: unknown } | { ok: false; error: string };
interface Arena { state: ArenaState | null; receivedAt: number; online: boolean; send: (event: string, body?: unknown) => Promise<boolean>; clear: () => void; offer: string | null }
export type BotLevel = 'EASY' | 'NORMAL' | 'HARD';
let level: BotLevel = 'NORMAL';
export const lastLevel = () => level;
export const keepLevel = (next: BotLevel) => { level = next; };
const Context = createContext<Arena | null>(null);
const headers = () => ({ authorization: `Bearer ${getToken()}` });

// Một kết nối thời gian thực cho cả ứng dụng, nên đang tìm trận vẫn xem được trang khác. Luồng xử lý giống frontend/src/lib/arena.tsx.
export function ArenaProvider({ children }: { children: React.ReactNode }) {
  const [{ state, receivedAt }, setState] = useState<{ state: ArenaState | null; receivedAt: number }>({ state: null, receivedAt: 0 });
  const client = useQueryClient(), router = useRouter(), live = useRef<string | null>(null); // mã trận đang đấu
  const [offer, setOffer] = useState<string | null>(null), [online, setOnline] = useState(false), socket = useRef<Socket | null>(null);
  const send = useCallback(async (event: string, body?: unknown) => {
    try {
      const reply = await socket.current!.timeout(6000).emitWithAck(event, body ?? null) as Reply;
      if (!reply.ok) toast.error(reply.error);
      return reply.ok;
    } catch { toast.error('Mất kết nối với đấu trường, đang thử lại'); return false; }
  }, []);
  useEffect(() => {
    // Trình duyệt không cho WebSocket gửi kèm header, nên bản xem thử dùng polling.
    const s = io(SERVER || undefined, { path: '/api/socket', addTrailingSlash: false, transports: [isWeb ? 'polling' : 'websocket'], extraHeaders: headers(), forceNew: true });
    let kicked = false, retry: ReturnType<typeof setTimeout>, expire: ReturnType<typeof setTimeout>;
    socket.current = s;
    s.on('connect', () => { kicked = false; setOnline(true); });
    s.on('disconnect', reason => {
      setOnline(false);
      // Máy chủ chủ động ngắt: vừa đổi mật khẩu thì nối lại được bằng token mới, bị khóa hoặc phiên cũ thì không.
      if (reason === 'io server disconnect') { kicked = true; retry = setTimeout(() => { s.io.opts.extraHeaders = headers(); s.connect(); }, 1500); }
    });
    s.on('connect_error', () => { if (kicked) { toast.error('Phiên đăng nhập đã hết, hãy đăng nhập lại'); void client.invalidateQueries({ queryKey: ['me'] }); } kicked = false; });
    s.on('arena:state', (next: ArenaState) => {
      setState({ state: next, receivedAt: performance.now() });
      // Trận biến mất khi đang đấu: đã xong lúc mình mất kết nối thì mở kết quả, không có kết quả tức là trận đã bị hủy.
      const lost = next.match ? null : live.current;
      live.current = next.match && ['countdown', 'question', 'reveal', 'saving'].includes(next.match.phase) ? next.match.id : null;
      if (lost) void api(`/matches/${lost}/result`).then(() => { toast('Trận đấu đã kết thúc khi bạn mất kết nối'); router.replace(`/arena/results/${lost}`); }, e => toast.error(e instanceof ApiError && e.status === 404 ? 'Trận đấu bị hủy khi bạn mất kết nối. Trận này không tính điểm.' : 'Trận đấu đã kết thúc khi bạn mất kết nối. Bạn xem kết quả ở trang hồ sơ nhé.'));
      if (next.match?.phase === 'countdown') { setOffer(null); toast.dismiss('rematch'); }
    });
    s.on('arena:rematch', ({ matchId, from }: { matchId: string; from: string }) => {
      clearTimeout(expire); setOffer(matchId); expire = setTimeout(() => setOffer(null), 28_000);
      toast(`${from} muốn đấu lại với bạn`, { id: 'rematch', ms: 28_000, action: { label: 'Đấu luôn', run: () => void send('match:rematch', { matchId }) } });
    });
    s.on('arena:invite', ({ code, from }: { code: string; from: string }) => { toast(`${from} mời bạn đấu 1v1`, { id: `invite-${code}`, ms: 25_000, action: { label: 'Vào phòng', run: () => void send('room:join', { code }) } }); });
    s.on('friends:changed', () => { for (const key of ['friends', 'notifications', 'profile']) void client.invalidateQueries({ queryKey: [key] }); });
    // Hệ điều hành ngắt mạng khi app chạy nền: mở lại là nối ngay, không chờ hết nhịp thử lại.
    const app = AppState.addEventListener('change', status => { if (status === 'active' && !s.connected && !kicked) s.connect(); });
    return () => { clearTimeout(retry); clearTimeout(expire); app.remove(); s.disconnect(); };
  }, [send, client, router]);
  const clear = useCallback(() => setState(s => ({ ...s, state: { searching: null, match: null } })), []);
  const value = useMemo(() => ({ state, receivedAt, online, send, clear, offer }), [state, receivedAt, online, send, clear, offer]);
  return <Context value={value}>{children}</Context>;
}
export const useArena = () => useContext(Context)!;
