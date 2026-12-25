'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import type { ArenaState } from './types';

type Reply = { ok: true; data?: unknown } | { ok: false; error: string };
interface Arena { state: ArenaState | null; receivedAt: number; online: boolean; send: (event: string, body?: unknown) => Promise<boolean>; clear: () => void }
const Context = createContext<Arena | null>(null);

// Một kết nối thời gian thực cho cả ứng dụng, nên đang tìm trận vẫn xem được trang khác.
export function ArenaProvider({ children }: { children: React.ReactNode }) {
  const [{ state, receivedAt }, setState] = useState<{ state: ArenaState | null; receivedAt: number }>({ state: null, receivedAt: 0 });
  const [online, setOnline] = useState(false), socket = useRef<Socket | null>(null);
  useEffect(() => {
    const s = io({ path: '/api/socket', addTrailingSlash: false });
    socket.current = s;
    s.on('connect', () => setOnline(true));
    s.on('disconnect', reason => { setOnline(false); if (reason === 'io server disconnect') toast.error('Bạn đã bị ngắt khỏi đấu trường'); });
    s.on('arena:state', (next: ArenaState) => setState({ state: next, receivedAt: performance.now() }));
    return () => { s.disconnect(); };
  }, []);
  const send = useCallback(async (event: string, body?: unknown) => {
    try {
      const reply = await socket.current!.timeout(6000).emitWithAck(event, body ?? null) as Reply;
      if (!reply.ok) toast.error(reply.error);
      return reply.ok;
    } catch { toast.error('Mất kết nối với đấu trường, đang thử lại'); return false; }
  }, []);
  const clear = useCallback(() => setState(s => ({ ...s, state: { searching: null, match: null } })), []);
  const value = useMemo(() => ({ state, receivedAt, online, send, clear }), [state, receivedAt, online, send, clear]);
  return <Context value={value}>{children}</Context>;
}
export const useArena = () => useContext(Context)!;
