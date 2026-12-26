import type { Tone } from './theme';

// Rút gọn từ frontend/src/lib/modes.ts. Số liệu theo backend/src/game: scoring.ts, selection.ts và match-room.ts.
export const MODES: { href: string; title: string; text: string; icon: string; tone: Tone }[] = [
  { href: '/arena', title: 'Đấu 1v1', text: '7 câu, hai người cùng đề. Đúng và nhanh hơn thì thắng.', icon: 'swords', tone: 'electric' },
  { href: '/daily', title: 'Thử thách ngày', text: '10 câu giống nhau cho mọi người, mỗi ngày một lượt.', icon: 'calendar', tone: 'gold' },
  { href: '/endless', title: 'Sinh tồn', text: 'Ba mạng, càng đi xa câu càng khó.', icon: 'heart', tone: 'bad' },
  { href: '/tournaments', title: 'Giải đấu', text: 'Loại trực tiếp. Vô địch nhận 500 XP.', icon: 'crown', tone: 'cyan' },
];
export const RULES = {
  daily: ['10 câu giống nhau cho mọi người, đổi đề lúc nửa đêm.', 'Mỗi ngày một lượt. Rời trang thì đồng hồ vẫn chạy.', 'Bỏ dở thì được tính số điểm đang có.'],
  ranked: ['7 câu, hai người cùng đề, trả lời cùng lúc.', 'Đúng và nhanh hơn thì nhiều điểm hơn. Đúng liên tiếp được nhân điểm.', 'Rời trận quá 20 giây thì bị xử thua.'],
  endless: ['Bạn có ba mạng. Sai hoặc hết giờ thì mất một mạng.', 'Càng đi xa câu càng khó, không giới hạn số câu.', 'Dừng lúc nào cũng được, điểm được chốt ngay.'],
};
