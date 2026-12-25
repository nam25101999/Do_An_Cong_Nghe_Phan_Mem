import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ArenaService } from '../arena/arena.service.js';
import { Attempts } from '../auth/attempts.js';
import { Db } from '../core/db.service.js';
import type { User } from '../generated/prisma/client.js';
import { publicPlayer } from '../players/player.view.js';

const MAX_FRIENDS = 200, WEEK = 7 * 86_400_000;
// Mỗi cặp chỉ có một dòng: mã nhỏ hơn luôn đứng trước, nên hai người mời nhau cùng lúc vẫn ra một lời mời.
export const pairOf = (x: string, y: string) => (x < y ? { userAId: x, userBId: y } : { userAId: y, userBId: x });

@Injectable()
export class FriendsService {
  constructor(private readonly db: Db, private readonly arena: ArenaService, private readonly attempts: Attempts) {}

  private changed(...ids: string[]) { for (const id of ids) this.arena.send(id, 'friends:changed', null); }
  // Chỉ đếm bạn bè và lời mời do chính mình gửi, để người lạ không làm đầy danh sách của người khác bằng lời mời.
  private async assertRoom(id: string) {
    if (await this.db.friendship.count({ where: { AND: [{ OR: [{ userAId: id }, { userBId: id }] }, { OR: [{ acceptedAt: { not: null } }, { requestedById: id }] }] } }) >= MAX_FRIENDS) throw new ConflictException(`Danh sách của bạn đã đủ ${MAX_FRIENDS} người, kể cả lời mời đang gửi`);
  }
  private async find(username: string) {
    const u = await this.db.user.findFirst({ where: { username: username.toLowerCase(), banned: false } });
    if (!u) throw new NotFoundException('Không tìm thấy người chơi này');
    return u;
  }
  async ids(userId: string) {
    const rows = await this.db.friendship.findMany({ where: { acceptedAt: { not: null }, OR: [{ userAId: userId }, { userBId: userId }] }, select: { userAId: true, userBId: true } });
    return rows.map(r => (r.userAId === userId ? r.userBId : r.userAId));
  }
  async list(me: User) {
    const rows = await this.db.friendship.findMany({ where: { OR: [{ userAId: me.id }, { userBId: me.id }] }, include: { userA: true, userB: true }, orderBy: { createdAt: 'desc' } });
    const all = rows.map(r => ({ row: r, user: r.userAId === me.id ? r.userB : r.userA })).filter(x => !x.user.banned);
    return {
      friends: all.filter(x => x.row.acceptedAt).map(x => ({ ...publicPlayer(x.user), online: this.arena.isOnline(x.user.id) })).sort((a, b) => Number(b.online) - Number(a.online) || a.displayName.localeCompare(b.displayName, 'vi')),
      incoming: all.filter(x => !x.row.acceptedAt && x.row.requestedById !== me.id).map(x => publicPlayer(x.user)),
      outgoing: all.filter(x => !x.row.acceptedAt && x.row.requestedById === me.id).map(x => publicPlayer(x.user)),
    };
  }
  async relation(me: string, other: string) {
    if (me === other) return null;
    const row = await this.db.friendship.findUnique({ where: { userAId_userBId: pairOf(me, other) } });
    return !row ? 'none' as const : row.acceptedAt ? 'friends' as const : row.requestedById === me ? 'sent' as const : 'received' as const;
  }
  // Gửi lời mời. Nếu người kia đã mời mình trước thì thành bạn luôn.
  async add(me: User, username: string) {
    this.attempts.take(`friend:${me.id}`, 30, 10 * 60_000);
    const other = await this.find(username), pair = pairOf(me.id, other.id);
    if (other.id === me.id) throw new BadRequestException('Bạn không thể kết bạn với chính mình');
    await this.assertRoom(me.id);
    await this.db.friendship.createMany({ data: [{ ...pair, requestedById: me.id }], skipDuplicates: true });
    await this.db.friendship.updateMany({ where: { ...pair, requestedById: other.id, acceptedAt: null }, data: { acceptedAt: new Date() } });
    this.changed(me.id, other.id);
    return { relation: await this.relation(me.id, other.id) };
  }
  async accept(me: User, username: string) {
    const other = await this.find(username);
    await this.assertRoom(me.id);
    const done = await this.db.friendship.updateMany({ where: { ...pairOf(me.id, other.id), requestedById: other.id, acceptedAt: null }, data: { acceptedAt: new Date() } });
    if (!done.count) throw new NotFoundException('Lời mời này không còn nữa');
    this.changed(me.id, other.id);
    return { relation: 'friends' as const };
  }
  // Hủy kết bạn, từ chối hoặc rút lời mời.
  async remove(me: User, username: string) {
    const other = await this.find(username);
    await this.db.friendship.deleteMany({ where: pairOf(me.id, other.id) });
    this.changed(me.id, other.id);
    return { relation: 'none' as const };
  }
  // Ván, trận và thành tựu của bạn bè trong bảy ngày qua. Chỉ người đã là bạn mới thấy.
  async activity(me: User) {
    const ids = await this.ids(me.id), since = new Date(Date.now() - WEEK), take = 15;
    if (!ids.length) return [];
    const user = { id: { in: ids }, banned: false };
    const [games, matches, unlocked] = await Promise.all([
      this.db.gameSession.findMany({ where: { user, status: 'FINISHED', finishedAt: { gte: since } }, orderBy: { finishedAt: 'desc' }, take, include: { user: true } }),
      this.db.matchParticipant.findMany({ where: { user, match: { status: 'FINISHED', type: { not: 'PRACTICE' }, finishedAt: { gte: since } } }, orderBy: { match: { finishedAt: 'desc' } }, take, include: { user: true, match: { include: { participants: { include: { user: true } } } } } }),
      this.db.userAchievement.findMany({ where: { user, unlockedAt: { gte: since } }, orderBy: { unlockedAt: 'desc' }, take, include: { user: true, achievement: true } }),
    ]);
    return [
      ...games.map(g => ({ id: `game:${g.id}`, kind: 'game' as const, player: publicPlayer(g.user), mode: g.mode as string, score: g.score, result: null, detail: null, at: g.finishedAt! })),
      ...matches.map(p => ({ id: `match:${p.matchId}:${p.user.username}`, kind: 'match' as const, player: publicPlayer(p.user), mode: p.match.type as string, score: p.score, result: p.result, detail: p.match.participants.find(x => x.userId !== p.userId)?.user.displayName ?? null, at: p.match.finishedAt! })),
      ...unlocked.map(a => ({ id: `achievement:${a.user.username}:${a.code}`, kind: 'achievement' as const, player: publicPlayer(a.user), mode: null, score: null, result: null, detail: a.achievement.name, at: a.unlockedAt })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take);
  }
}
