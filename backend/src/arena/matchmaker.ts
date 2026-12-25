// Hàng chờ ghép trận: ưu tiên điểm hạng gần nhau, chờ càng lâu thì chấp nhận chênh lệch càng lớn.
export interface Waiting { userId: string; rating: number; since: number }

export class Matchmaker {
  private readonly queue = new Map<string, Waiting>();
  add(userId: string, rating: number, now = Date.now()) { if (!this.queue.has(userId)) this.queue.set(userId, { userId, rating, since: now }); }
  remove(userId: string) { return this.queue.delete(userId); }
  get(userId: string) { return this.queue.get(userId); }
  get size() { return this.queue.size; }

  static window(waitedMs: number) { return 150 + Math.floor(waitedMs / 1000) * 25; }
  // Lấy ra các cặp ghép được, người chờ lâu nhất được xét trước.
  takePairs(now = Date.now()): [Waiting, Waiting][] {
    const pairs: [Waiting, Waiting][] = [];
    for (const a of [...this.queue.values()].sort((x, y) => x.since - y.since)) {
      if (!this.queue.has(a.userId)) continue;
      const best = [...this.queue.values()].filter(b => b.userId !== a.userId && Math.abs(a.rating - b.rating) <= Matchmaker.window(now - Math.min(a.since, b.since)))
        .sort((x, y) => Math.abs(a.rating - x.rating) - Math.abs(a.rating - y.rating))[0];
      if (!best) continue;
      this.queue.delete(a.userId); this.queue.delete(best.userId);
      pairs.push([a, best]);
    }
    return pairs;
  }
}
