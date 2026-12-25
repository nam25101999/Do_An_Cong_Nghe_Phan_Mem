import './setup.js';
import type { AddressInfo } from 'node:net';
import { seedContent } from '../prisma/seed.js';
import { createApp } from '../src/bootstrap.js';
import { Db } from '../src/core/db.service.js';

export async function startApp() {
  const app = await createApp();
  const db = app.get(Db);
  await db.$executeRaw`TRUNCATE "User", "LoginSession", "Category", "Question", "DailyChallenge", "GameSession", "GameAnswer", "Match", "MatchParticipant", "Ranking", "Achievement", "UserAchievement", "MissionProgress", "Season", "SeasonResult", "Tournament", "TournamentEntry", "TournamentMatch", "QuestionReport", "ErrorLog", "AuditLog" RESTART IDENTITY CASCADE`;
  const questionCount = await seedContent(db);
  // Test trả lời ngay lập tức nên bỏ thời gian ghi nhớ; phần trí nhớ có test riêng tự đặt lại.
  await db.question.updateMany({ data: { memorizeMs: null } });
  await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;

  class Client {
    cookie = '';
    async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
      const res = await fetch(`${base}/api${path}`, { method, headers: { cookie: this.cookie, ...(body !== undefined && { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
      const set = res.headers.get('set-cookie');
      if (set) this.cookie = set.split(';')[0]!;
      return { status: res.status, body: await res.json() };
    }
    get(path: string) { return this.call('GET', path); }
    post(path: string, body: unknown = {}) { return this.call('POST', path, body); }
  }
  const player = async (username: string) => {
    const c = new Client(), r = await c.post('/auth/register', { username, displayName: `Người ${username}`, email: `${username}@test.local`, password: 'mat-khau-test' });
    if (r.status !== 201) throw new Error(JSON.stringify(r));
    return Object.assign(c, { id: r.body.user.id as string });
  };
  // Tra đáp án trong database để giả làm người chơi giỏi; API không hề gửi đáp án.
  const pick = async (q: { text: string; options: string[] }, right = true) => {
    const row = await db.question.findFirstOrThrow({ where: { text: q.text } }), i = q.options.indexOf(row.options[row.answerIndex]!);
    return right ? i : (i + 1) % q.options.length;
  };
  return { app, db, base, questionCount, player, pick, anonymous: () => new Client() };
}
