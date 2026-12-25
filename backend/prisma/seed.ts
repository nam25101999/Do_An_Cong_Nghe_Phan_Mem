import { hashPassword } from '../src/auth/password.js';
import { config } from '../src/core/config.js';
import { Db } from '../src/core/db.service.js';
import { LEVELS } from '../src/game/selection.js';
import { ACHIEVEMENTS, BANK } from './questions.js';

// Chạy lại nhiều lần vẫn an toàn: câu hỏi đã có thì giữ nguyên, kể cả khi quản trị viên đã sửa.
export async function seedContent(db: Db) {
  let n = 0;
  for (const { slug, name, description, icon, ...levels } of BANK) {
    const category = await db.category.upsert({ where: { slug }, update: {}, create: { slug, name, description, icon } });
    const data = LEVELS.flatMap(difficulty => levels[difficulty].map(([text, [right, ...wrong], explanation, figure, memorizeMs]) => {
      const answerIndex = n++ % 4, options: string[] = [...wrong];
      options.splice(answerIndex, 0, right);
      return { categoryId: category.id, difficulty, text, options, answerIndex, explanation, figure: figure ?? null, memorizeMs: memorizeMs ?? null };
    }));
    await db.question.createMany({ data, skipDuplicates: true });
  }
  await db.achievement.createMany({
    data: ACHIEVEMENTS.map(([code, name, description, icon, metric, threshold, xpReward], sortOrder) => ({ code, name, description, icon, metric, threshold, xpReward, sortOrder })), skipDuplicates: true,
  });
  return n;
}

const DEMO = [['admin', 'Quản trị viên', 'ADMIN', 'owl'], ['minhanh', 'Minh Anh', 'USER', 'fox'], ['quocbao', 'Quốc Bảo', 'USER', 'tiger']] as const;

async function main() {
  const db = new Db();
  console.log(`Đã có ${await seedContent(db)} câu hỏi mẫu trong ngân hàng, tổng cộng ${await db.question.count()} câu.`);
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password) console.log('Không đặt SEED_DEMO_PASSWORD nên không tạo tài khoản demo.');
  else if (config.NODE_ENV === 'production') console.log('Đang ở chế độ production nên không tạo tài khoản demo.');
  else {
    for (const [username, displayName, role, avatar] of DEMO)
      await db.user.upsert({ where: { username }, update: {}, create: { username, displayName, role, avatar, email: `${username}@brainarena.local`, passwordHash: await hashPassword(password) } });
    console.log(`Tài khoản demo: ${DEMO.map(d => `${d[0]}@brainarena.local`).join(', ')}. Mật khẩu là SEED_DEMO_PASSWORD trong backend/.env.`);
  }
  await db.$disconnect();
}
if (process.argv[1]?.endsWith('seed.js')) await main();
