import { serverNow } from './clock';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
export type Result = 'WIN' | 'LOSE' | 'DRAW';
export interface Player { username: string; displayName: string; avatar: string; frame: string; level: number; rating: number; tier: string }
export interface Me extends Player { id: string; email: string; role: 'USER' | 'ADMIN'; xp: number; levelXp: number; nextLevelXp: number; streak: number }
export interface Category { slug: string; name: string; description: string; icon: string; questions: number }
export interface Question { text: string; figure: string | null; options: string[]; difficulty: Difficulty; category: string; limitMs: number; memory: boolean; memorizeMs: number }
export interface Reveal { correctChoice: number; explanation: string }
export interface Game {
  id: string; mode: 'SOLO' | 'DAILY' | 'ENDLESS'; status: 'ACTIVE' | 'FINISHED' | 'ABANDONED'; index: number; total: number | null; score: number; combo: number; lives: number; correctCount: number;
  question: (Question & { remainingMs: number }) | null; reveal: (Reveal & { choice: number | null; correct: boolean; points: number }) | null;
}
export interface Unlocked { code: string; name: string; description: string; icon: string; xpReward: number }
export interface Review { id: number; text: string; figure: string | null; options: string[]; answerIndex: number; explanation: string; difficulty: Difficulty; category: string; choice: number | null; correct: boolean; points: number; timeMs: number }
export interface GameResult { id: string; mode: Game['mode']; score: number; correctCount: number; total: number; maxCombo: number; xpEarned: number; unlocked: Unlocked[]; answers: Review[] }
export interface Side { player: Player; score: number; correctCount: number; maxCombo: number; result: Result; forfeited: boolean; ratingBefore: number; ratingAfter: number; xpEarned: number }
export interface MatchResult { id: string; type: 'RANKED' | 'PRIVATE' | 'TOURNAMENT' | 'PRACTICE'; total: number; me: Side; rival: Side; unlocked: Unlocked[]; answers: Review[] }
export interface MatchPlayer extends Player { score: number; correct: number; combo: number; answered: boolean; online: boolean; reconnectMs: number | null; last: { choice: number | null; correct: boolean; points: number } | null }
export interface MatchState {
  id: string; type: 'RANKED' | 'PRIVATE' | 'TOURNAMENT' | 'PRACTICE'; code: string | null; phase: 'waiting' | 'countdown' | 'question' | 'reveal' | 'saving' | 'ended' | 'cancelled'; note: string | null; index: number; total: number;
  remainingMs: number | null; question: Question | null; myChoice: number | null; reveal: Reveal | null; me: MatchPlayer; rival: MatchPlayer | null;
}
export interface ArenaState { searching: { waitedMs: number; players: number } | null; match: MatchState | null }
export interface Daily { day: string; total: number; players: number; nextAt: string; mine: { id: string; status: Game['status']; score: number; correctCount: number } | null; top: { rank: number; username: string; displayName: string; avatar: string; score: number; correctCount: number }[] }
export interface Achievement { code: string; name: string; description: string; icon: string; threshold: number; xpReward: number; progress: number; unlockedAt: string | null }
export interface HistoryItem { kind: 'game' | 'match'; id: string; mode: string; score: number; correctCount: number; xpEarned: number; at: string; result: Result | null; rival: string | null }
export interface Board { entries: (Player & { rank: number; score: number })[]; me: { rank: number; score: number } | null }
export type Relation = 'none' | 'friends' | 'sent' | 'received';
export interface Friends { friends: (Player & { online: boolean })[]; incoming: Player[]; outgoing: Player[] }
export interface Activity { id: string; kind: 'game' | 'match' | 'achievement'; player: Player; mode: string | null; score: number | null; result: Result | null; detail: string | null; at: string }
export interface Frame { code: string; name: string; hint: string; threshold: number; progress: number; unlocked: boolean }
export interface Profile extends Player {
  isMe: boolean; relation: Relation | null; joinedAt: string; xp: number; tierInfo: { name: string; min: number; next: { name: string; at: number } | null }; byCategory: { name: string; total: number; correct: number }[];
  stats: Record<'gamesPlayed' | 'correctAnswers' | 'totalAnswers' | 'bestCombo' | 'bestEndless' | 'perfectGames' | 'dailyCompleted' | 'wins' | 'losses' | 'draws' | 'streak' | 'longestStreak', number>;
  achievements: { code: string; name: string; icon: string; unlockedAt: string }[];
}
export interface Notice { id: string; kind: 'mission' | 'achievement' | 'season' | 'tournament' | 'friend'; title: string; text: string; href: string; at: string | null }
export interface DayStat { day: string; xp: number; games: number; answers: number; correct: number }
export interface Unfinished { id: string; mode: 'SOLO' | 'ENDLESS'; score: number; index: number; total: number | null; lives: number; startedAt: string }
export const DIFFICULTY: Record<Difficulty, { label: string; className: string }> = {
  EASY: { label: 'Dễ', className: 'text-good border-good/40' }, MEDIUM: { label: 'Vừa', className: 'text-electric border-electric/40' },
  HARD: { label: 'Khó', className: 'text-warn border-warn/40' }, EXPERT: { label: 'Chuyên gia', className: 'text-bad border-bad/40' },
};
export const MODE: Record<string, string> = { SOLO: 'Chơi đơn', DAILY: 'Thử thách ngày', ENDLESS: 'Sinh tồn', RANKED: 'Đấu hạng 1v1', PRIVATE: 'Phòng riêng', TOURNAMENT: 'Giải đấu', PRACTICE: 'Luyện tập với máy' };
export const RESULT: Record<Result, { label: string; className: string }> = { WIN: { label: 'Thắng', className: 'text-good' }, LOSE: { label: 'Thua', className: 'text-bad' }, DRAW: { label: 'Hòa', className: 'text-warn' } };
export const num = (n: number) => n.toLocaleString('vi-VN');
export const percent = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
export const when = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export interface MissionGroup { scope: 'DAILY' | 'WEEKLY'; resetsAt: string; missions: { code: string; name: string; target: number; xp: number; progress: number; claimed: boolean }[] }
export interface Season { key: string; endsAt: string; rewards: { tier: string; xp: number }[]; past: { key: string; rank: number; rating: number; tier: string; xpReward: number }[] }
export type TournamentStatus = 'OPEN' | 'RUNNING' | 'FINISHED' | 'CANCELLED';
export interface TournamentRow { id: string; name: string; size: number; status: TournamentStatus; startsAt: string; players: number; joined: boolean; winner: string | null }
export interface Tournament { id: string; name: string; size: number; status: TournamentStatus; startsAt: string; joined: boolean; prizes: { place: number; xp: number }[]; players: (Player & { seed: number | null; place: number | null })[]; matches: { round: number; slot: number; a: string | null; b: string | null; winner: string | null; live: boolean }[] }
export const TOURNAMENT_STATUS: Record<TournamentStatus, { label: string; className: string }> = { OPEN: { label: 'Đang nhận đăng ký', className: 'text-good' }, RUNNING: { label: 'Đang diễn ra', className: 'text-warn' }, FINISHED: { label: 'Đã kết thúc', className: 'text-muted-foreground' }, CANCELLED: { label: 'Đã hủy', className: 'text-bad' } };
export const REASON = { WRONG_ANSWER: 'Đáp án sai', UNCLEAR: 'Đề khó hiểu', TYPO: 'Lỗi chính tả', OFFENSIVE: 'Nội dung không phù hợp' } as const;
export const seasonName = (key: string) => `Mùa tháng ${Number(key.slice(6))}/${key.slice(1, 5)}`;
export function timeLeft(iso: string) {
  const m = Math.max(0, Math.ceil((Date.parse(iso) - serverNow()) / 60_000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m % 60} phút` : `${m} phút`;
}
