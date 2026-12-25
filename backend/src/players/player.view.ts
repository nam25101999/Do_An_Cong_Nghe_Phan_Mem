import type { User } from '../generated/prisma/client.js';
import { levelOf, tierOf, xpForLevel } from '../game/scoring.js';

// Chỉ trả về những gì người khác được phép thấy.
export function publicPlayer(u: Pick<User, 'username' | 'displayName' | 'avatar' | 'frame' | 'xp' | 'rating'>) {
  return { username: u.username, displayName: u.displayName, avatar: u.avatar, frame: u.frame, level: levelOf(u.xp), rating: u.rating, tier: tierOf(u.rating).name };
}
export function publicMe(u: User) {
  const level = levelOf(u.xp);
  return { ...publicPlayer(u), id: u.id, email: u.email, role: u.role, xp: u.xp, levelXp: xpForLevel(level), nextLevelXp: xpForLevel(level + 1), streak: u.streak };
}
