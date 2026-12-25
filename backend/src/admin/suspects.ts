import type { Db } from '../core/db.service.js';

// Dấu hiệu gian lận để quản trị viên xem lại, không tự khóa ai. Người thật cần thời gian đọc đề,
// nên trả lời đúng hầu hết các câu với trung vị dưới 1,5 giây là bất thường. Câu trí nhớ thì khác: người chơi đã nghĩ xong từ lúc ghi nhớ, nên không tính.
export const FAST_MS = 1500, FAST_MIN = 30, PAIR_MIN = 6;
export async function loadSuspects(db: Db) {
  const [fast, pairs] = await Promise.all([
    db.$queryRaw<{ username: string; displayName: string; answers: number; correct: number; medianMs: number }[]>`
      SELECT u.username, u."displayName", count(*)::int AS answers, count(*) FILTER (WHERE a.correct)::int AS correct, (percentile_cont(0.5) WITHIN GROUP (ORDER BY a."timeMs"))::int AS "medianMs"
      FROM "GameAnswer" a JOIN "User" u ON u.id = a."userId" JOIN "Question" q ON q.id = a."questionId"
      WHERE a."createdAt" > (now() AT TIME ZONE 'UTC') - interval '30 days' AND a.choice IS NOT NULL AND q."memorizeMs" IS NULL AND NOT u.banned
      GROUP BY u.id HAVING count(*) >= ${FAST_MIN} AND count(*) FILTER (WHERE a.correct) >= 0.9 * count(*) AND percentile_cont(0.5) WITHIN GROUP (ORDER BY a."timeMs") < ${FAST_MS}
      ORDER BY "medianMs" LIMIT 20`,
    // Hai người đấu hạng với nhau rất nhiều mà gần như chỉ một bên thắng: có thể đang nhường điểm.
    db.$queryRaw<{ winner: string; loser: string; matches: number; wins: number; forfeits: number }[]>`
      SELECT w.username AS winner, l.username AS loser, t.matches, t.wins, t.forfeits FROM (
        SELECT p."userId" AS a, r."userId" AS b, count(*)::int AS matches, count(*) FILTER (WHERE p.result = 'WIN')::int AS wins, count(*) FILTER (WHERE r.forfeited)::int AS forfeits
        FROM "Match" m JOIN "MatchParticipant" p ON p."matchId" = m.id JOIN "MatchParticipant" r ON r."matchId" = m.id AND r."userId" <> p."userId"
        WHERE m.type = 'RANKED' AND m.status = 'FINISHED' AND m."finishedAt" > (now() AT TIME ZONE 'UTC') - interval '7 days'
        GROUP BY 1, 2 HAVING count(*) >= ${PAIR_MIN} AND count(*) FILTER (WHERE p.result = 'WIN') >= 0.9 * count(*)) t
      JOIN "User" w ON w.id = t.a JOIN "User" l ON l.id = t.b ORDER BY t.matches DESC LIMIT 20`,
  ]);
  return { fast, pairs };
}
