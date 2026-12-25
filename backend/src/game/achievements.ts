import type { User } from '../generated/prisma/client.js';
import { levelOf } from './scoring.js';

// Mỗi thành tựu trong database trỏ tới một số liệu dưới đây và một mốc cần đạt.
export const METRICS = {
  games: (u: User) => u.gamesPlayed, correct: (u: User) => u.correctAnswers, combo: (u: User) => u.bestCombo, wins: (u: User) => u.wins,
  streak: (u: User) => u.longestStreak, level: (u: User) => levelOf(u.xp), perfect: (u: User) => u.perfectGames, daily: (u: User) => u.dailyCompleted,
  endless: (u: User) => u.bestEndless, rating: (u: User) => u.rating,
};
export const metricValue = (metric: string, u: User) => METRICS[metric as keyof typeof METRICS]?.(u) ?? 0;
