import { serverNow } from './clock';
import type { Tone } from './theme';
import type { Difficulty, Result, TournamentStatus } from '../../../frontend/src/lib/types';

// Kiểu dữ liệu dùng chung với web. Chỉ lấy kiểu: dòng này biến mất khi đóng gói app.
export type * from '../../../frontend/src/lib/types';

// Từ đây trở xuống chép từ frontend/src/lib/types.ts, sửa bên này thì sửa cả bên kia.
export const DIFFICULTY: Record<Difficulty, { label: string; tone: Tone }> = { EASY: { label: 'Dễ', tone: 'good' }, MEDIUM: { label: 'Vừa', tone: 'electric' }, HARD: { label: 'Khó', tone: 'gold' }, EXPERT: { label: 'Chuyên gia', tone: 'bad' } };
export const MODE: Record<string, string> = { SOLO: 'Chơi đơn', DAILY: 'Thử thách ngày', ENDLESS: 'Sinh tồn', RANKED: 'Đấu hạng 1v1', PRIVATE: 'Phòng riêng', TOURNAMENT: 'Giải đấu', PRACTICE: 'Luyện tập với máy' };
export const RESULT: Record<Result, { label: string; tone: Tone }> = { WIN: { label: 'Thắng', tone: 'good' }, LOSE: { label: 'Thua', tone: 'bad' }, DRAW: { label: 'Hòa', tone: 'gold' } };
export const TOURNAMENT_STATUS: Record<TournamentStatus, { label: string; tone: Tone }> = { OPEN: { label: 'Đang nhận đăng ký', tone: 'good' }, RUNNING: { label: 'Đang diễn ra', tone: 'gold' }, FINISHED: { label: 'Đã kết thúc', tone: 'muted' }, CANCELLED: { label: 'Đã hủy', tone: 'bad' } };
export const REASON = { WRONG_ANSWER: 'Đáp án sai', UNCLEAR: 'Đề khó hiểu', TYPO: 'Lỗi chính tả', OFFENSIVE: 'Nội dung không phù hợp' } as const;
export const num = (n: number) => n.toLocaleString('vi-VN');
export const percent = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
export const when = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export function timeLeft(iso: string) {
  const m = Math.max(0, Math.ceil((Date.parse(iso) - serverNow()) / 60_000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m % 60} phút` : `${m} phút`;
}
