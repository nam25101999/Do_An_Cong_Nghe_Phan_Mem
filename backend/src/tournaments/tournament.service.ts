import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ArenaService } from '../arena/arena.service.js';
import { Db } from '../core/db.service.js';
import { ProgressService } from '../game/progress.service.js';
import type { User } from '../generated/prisma/client.js';
import { publicPlayer } from '../players/player.view.js';
import { buildBracket, placeOfLoser, PRIZES } from './bracket.js';

// Toàn bộ trạng thái giải nằm trong database, nên máy chủ khởi động lại thì trận dở được mở lại.
@Injectable()
export class TournamentService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Tournament');
  private timer?: NodeJS.Timeout;
  private busy = false;
  constructor(private readonly db: Db, private readonly arena: ArenaService, private readonly progress: ProgressService) {}

  onModuleInit() {
    this.arena.onTournamentResult = (matchId, winnerId) => { this.advance(matchId, winnerId).catch(e => this.log.error(e)); };
    this.timer = setInterval(() => void this.tick(), 2000);
  }
  onModuleDestroy() { clearInterval(this.timer); }
  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (const t of await this.db.tournament.findMany({ where: { status: 'OPEN', startsAt: { lte: new Date() } } })) await this.start(t.id);
      for (const t of await this.db.tournament.findMany({ where: { status: 'RUNNING' }, select: { id: true } })) await this.openRooms(t.id);
    } catch (e) { this.log.error(e); } finally { this.busy = false; }
  }

  async list(me: User) {
    // Giải đang đấu và sắp mở xếp trước, gần ngày nhất ở trên. Giải đã hủy chỉ hiện với quản trị viên và người từng đăng ký.
    const include = { entries: { include: { user: true } } } as const;
    const [current, past] = await Promise.all([
      this.db.tournament.findMany({ where: { status: { in: ['OPEN', 'RUNNING'] } }, orderBy: { startsAt: 'asc' }, take: 30, include }),
      this.db.tournament.findMany({ where: { OR: [{ status: 'FINISHED' }, { status: 'CANCELLED', ...(me.role !== 'ADMIN' && { entries: { some: { userId: me.id } } }) }] }, orderBy: { startsAt: 'desc' }, take: 20, include }),
    ]);
    return [...current, ...past].map(t => ({ id: t.id, name: t.name, size: t.size, status: t.status, startsAt: t.startsAt, players: t.entries.length, joined: t.entries.some(e => e.userId === me.id), winner: t.entries.find(e => e.place === 1)?.user.displayName ?? null }));
  }
  async detail(me: User, id: string) {
    const t = await this.db.tournament.findUnique({ where: { id }, include: { entries: { include: { user: true }, orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }] }, matches: { orderBy: [{ round: 'asc' }, { slot: 'asc' }] } } });
    if (!t) throw new NotFoundException('Không tìm thấy giải đấu');
    const live = (m: { matchId: string | null; winnerId: string | null }) => !m.winnerId && !!m.matchId && this.arena.isLive(m.matchId);
    const name = new Map(t.entries.map(e => [e.userId, e.user.username]));
    return {
      id: t.id, name: t.name, size: t.size, status: t.status, startsAt: t.startsAt, joined: t.entries.some(e => e.userId === me.id), prizes: Object.entries(PRIZES).map(([place, xp]) => ({ place: Number(place), xp })),
      players: t.entries.map(e => ({ ...publicPlayer(e.user), seed: e.seed, place: e.place })),
      matches: t.matches.map(m => ({ round: m.round, slot: m.slot, a: m.playerAId && name.get(m.playerAId), b: m.playerBId && name.get(m.playerBId), winner: m.winnerId && name.get(m.winnerId), live: live(m) })),
    };
  }
  async join(me: User, id: string) {
    await this.db.$transaction(async tx => {
      // Khóa giải đấu để không nhận quá số chỗ khi nhiều người bấm cùng lúc.
      await tx.$queryRaw`SELECT 1 FROM "Tournament" WHERE id = ${id}::uuid FOR UPDATE`;
      const t = await tx.tournament.findUnique({ where: { id }, include: { _count: { select: { entries: true } } } });
      if (!t) throw new NotFoundException('Không tìm thấy giải đấu');
      if (t.status !== 'OPEN' || t.startsAt <= new Date()) throw new ConflictException('Giải đấu đã đóng đăng ký');
      if (await tx.tournamentEntry.findUnique({ where: { tournamentId_userId: { tournamentId: id, userId: me.id } } })) return;
      if (t._count.entries >= t.size) throw new ConflictException('Giải đấu đã đủ người');
      await tx.tournamentEntry.create({ data: { tournamentId: id, userId: me.id } });
    });
    return this.detail(me, id);
  }
  async leave(me: User, id: string) {
    await this.db.$transaction(async tx => {
      // Cùng khóa với lúc bắt đầu giải, để không ai rút tên khi nhánh đấu đang được xếp.
      await tx.$queryRaw`SELECT 1 FROM "Tournament" WHERE id = ${id}::uuid FOR UPDATE`;
      const gone = await tx.tournamentEntry.deleteMany({ where: { tournamentId: id, userId: me.id, tournament: { status: 'OPEN', startsAt: { gt: new Date() } } } });
      if (!gone.count) throw new ConflictException('Giải đã bắt đầu nên không rút tên được nữa');
    });
    return this.detail(me, id);
  }
  create(data: { name: string; size: number; startsAt: Date }) {
    if (data.startsAt.getTime() < Date.now() + 30_000) throw new BadRequestException('Giờ bắt đầu phải ở tương lai');
    return this.db.tournament.create({ data });
  }
  async cancel(id: string) {
    const done = await this.db.tournament.updateMany({ where: { id, status: 'OPEN' }, data: { status: 'CANCELLED', finishedAt: new Date() } });
    if (!done.count) throw new ConflictException('Chỉ hủy được giải chưa bắt đầu');
    return this.db.tournament.findUniqueOrThrow({ where: { id } });
  }

  private async start(id: string) {
    await this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 FROM "Tournament" WHERE id = ${id}::uuid FOR UPDATE`;
      const t = await tx.tournament.findUniqueOrThrow({ where: { id }, include: { entries: { include: { user: true } } } });
      if (t.status !== 'OPEN') return;
      const players = t.entries.filter(e => !e.user.banned).sort((a, b) => b.user.rating - a.user.rating || a.createdAt.getTime() - b.createdAt.getTime()).map(e => e.userId);
      if (players.length < 2) { await tx.tournament.update({ where: { id }, data: { status: 'CANCELLED', finishedAt: new Date() } }); return; }
      for (const [i, userId] of players.entries()) await tx.tournamentEntry.update({ where: { tournamentId_userId: { tournamentId: id, userId } }, data: { seed: i + 1 } });
      await tx.tournamentMatch.createMany({ data: buildBracket(players).map(m => ({ ...m, tournamentId: id })) });
      await tx.tournament.update({ where: { id }, data: { status: 'RUNNING' } });
    });
  }
  private async openRooms(tournamentId: string) {
    const ready = await this.db.tournamentMatch.findMany({ where: { tournamentId, winnerId: null, playerAId: { not: null }, playerBId: { not: null } } });
    for (const m of ready) {
      if (m.matchId) {
        if (this.arena.isLive(m.matchId)) continue;
        // Kết quả đã lưu mà chưa kịp đi tiếp (ví dụ máy chủ vừa khởi động lại): đi tiếp từ kết quả đó.
        const won = await this.db.matchParticipant.findFirst({ where: { matchId: m.matchId, result: 'WIN' } });
        if (won) { await this.advance(m.matchId, won.userId); continue; }
      }
      const matchId = await this.arena.openTournamentRoom([m.playerAId!, m.playerBId!]);
      if (matchId) await this.db.tournamentMatch.update({ where: { tournamentId_round_slot: { tournamentId, round: m.round, slot: m.slot } }, data: { matchId } });
    }
  }
  private async advance(matchId: string, winnerId: string) {
    await this.db.$transaction(async tx => {
      const m = await tx.tournamentMatch.findFirst({ where: { matchId } });
      if (!m) return;
      const key = { tournamentId: m.tournamentId, round: m.round, slot: m.slot }, claimed = await tx.tournamentMatch.updateMany({ where: { ...key, winnerId: null }, data: { winnerId } });
      if (!claimed.count) return;
      const loserId = m.playerAId === winnerId ? m.playerBId! : m.playerAId!, rounds = 1 + (await tx.tournamentMatch.aggregate({ where: { tournamentId: m.tournamentId }, _max: { round: true } }))._max.round!;
      const reward = async (userId: string, place: number) => {
        await tx.tournamentEntry.update({ where: { tournamentId_userId: { tournamentId: m.tournamentId, userId } }, data: { place } });
        if (PRIZES[place]) await this.progress.grantXp(tx, userId, PRIZES[place]);
      };
      await reward(loserId, placeOfLoser(m.round, rounds));
      if (m.round === rounds - 1) {
        await reward(winnerId, 1);
        await tx.tournament.update({ where: { id: m.tournamentId }, data: { status: 'FINISHED', finishedAt: new Date() } });
      } else await tx.tournamentMatch.update({ where: { tournamentId_round_slot: { tournamentId: m.tournamentId, round: m.round + 1, slot: m.slot >> 1 } }, data: m.slot % 2 ? { playerBId: winnerId } : { playerAId: winnerId } });
    });
  }
}
