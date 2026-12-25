import { Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, type OnGatewayConnection, type OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { AuthService, readCookie } from '../auth/auth.service.js';
import { BOT_LEVELS } from './bot.js';
import { ArenaError, ArenaService } from './arena.service.js';

type Ack = (reply: { ok: true; data?: unknown } | { ok: false; error: string }) => void;
const answer = z.object({ index: z.number().int().min(0).max(50), choice: z.number().int().min(0).max(5) });
const practice = z.object({ level: z.enum(BOT_LEVELS).default('NORMAL') });
const invite = z.object({ username: z.string().trim().min(1).max(20) });
const rematch = z.object({ matchId: z.uuid() });
const join = z.object({ code: z.string().trim().min(4).max(10) });

@WebSocketGateway()
export class ArenaGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly log = new Logger('Gateway');
  constructor(private readonly auth: AuthService, private readonly arena: ArenaService) {}

  afterInit(server: Server) {
    server.use((socket, next) => {
      this.auth.userFrom(readCookie(socket.handshake.headers.cookie)).then(user => {
        if (!user) return next(new Error('Bạn cần đăng nhập'));
        socket.data.userId = user.id;
        next();
      }, () => next(new Error('Máy chủ gặp lỗi')));
    });
    this.auth.onRevoked = userId => { server.in(userId).disconnectSockets(true); };
    this.arena.send = (userId, event, payload) => { server.to(userId).emit(event, payload); };
    this.arena.onlineCount = () => new Set([...server.of('/').sockets.values()].map(s => s.data.userId as string)).size;
    this.arena.isOnline = userId => (server.of('/').adapter.rooms.get(userId)?.size ?? 0) > 0;
  }
  handleConnection(socket: Socket) {
    const userId = socket.data.userId as string, arena = this.arena;
    void socket.join(userId); // mỗi người có thể mở nhiều tab
    let tokens = 20, filled = Date.now();
    const on = (event: string, run: (body: unknown) => unknown) => socket.on(event, async (...args: unknown[]) => {
      const last = args.at(-1), reply: Ack = typeof last === 'function' ? last as Ack : () => {};
      tokens = Math.min(20, tokens + (Date.now() - filled) / 250); filled = Date.now();
      if (tokens < 1) return reply({ ok: false, error: 'Bạn thao tác quá nhanh' });
      tokens--;
      try { reply({ ok: true, data: await run(args[0]) }); }
      catch (e) {
        if (e instanceof ArenaError) return reply({ ok: false, error: e.message });
        if (e instanceof z.ZodError) return reply({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ' });
        this.log.error(e); reply({ ok: false, error: 'Máy chủ gặp lỗi' });
      }
    });
    on('arena:sync', () => arena.sync(userId));
    on('queue:join', () => arena.joinQueue(userId));
    on('queue:leave', () => arena.leaveQueue(userId));
    on('room:create', () => arena.createRoom(userId));
    on('room:join', body => arena.joinRoom(userId, join.parse(body).code));
    on('practice:start', body => arena.startPractice(userId, practice.parse(body ?? {}).level));
    let invitedAt = 0;
    on('room:invite', async body => {
      const { username } = invite.parse(body);
      if (Date.now() - invitedAt < 3000) throw new ArenaError('Bạn mời quá nhanh, chờ vài giây nhé');
      invitedAt = Date.now(); await arena.invite(userId, username);
    });
    on('match:rematch', body => arena.rematch(userId, rematch.parse(body).matchId));
    on('room:leave', () => arena.leaveRoom(userId));
    on('match:answer', body => { const { index, choice } = answer.parse(body); arena.answer(userId, index, choice); });
    socket.on('disconnect', () => { if (!arena.isOnline(userId)) arena.disconnected(userId); });
    arena.connected(userId);
  }
  kick(userId: string) { this.arena.leaveRoom(userId); this.server.in(userId).disconnectSockets(true); }
}
