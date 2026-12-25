// Luật, độ khó và phần thưởng của từng chế độ. Số liệu theo backend/src/game: scoring.ts, selection.ts và match-room.ts.
export type ModeKey = 'daily' | 'ranked' | 'endless' | 'room';
export const MODE_INFO: Record<ModeKey, { rules: string[]; level: string; reward: string; short: string }> = {
  daily: { rules: ['10 câu giống nhau cho mọi người, đổi đề lúc nửa đêm.', 'Mỗi ngày một lượt. Rời trang thì đồng hồ vẫn chạy.', 'Bỏ dở thì được tính số điểm đang có.'], level: 'Dễ đến Chuyên gia', reward: 'Điểm chia 10, cộng 20 XP. Điểm vào bảng xếp hạng.', short: 'Điểm ÷ 10 + 20 XP' },
  ranked: { rules: ['7 câu, hai người cùng đề, trả lời cùng lúc.', 'Đúng và nhanh hơn thì nhiều điểm hơn. Đúng liên tiếp được nhân điểm.', 'Rời trận quá 20 giây thì bị xử thua.'], level: 'Dễ đến Chuyên gia', reward: 'Điểm chia 10, cộng 20 XP. Thắng thêm 50 XP, hòa thêm 20 XP. Điểm hạng thay đổi theo trình độ đối thủ.', short: 'Thắng thêm 50 XP' },
  endless: { rules: ['Bạn có ba mạng. Sai hoặc hết giờ thì mất một mạng.', 'Càng đi xa câu càng khó, không giới hạn số câu.', 'Dừng lúc nào cũng được, điểm được chốt ngay.'], level: 'Tăng dần', reward: 'Điểm chia 10, cộng 20 XP. Điểm vào bảng xếp hạng.', short: 'Điểm ÷ 10 + 20 XP' },
  room: { rules: ['Tạo phòng rồi gửi mã, hoặc mời bạn đang trực tuyến.', '7 câu, luật tính điểm giống đấu hạng.', 'Xong trận có thể đấu lại ngay.'], level: 'Dễ đến Chuyên gia', reward: 'XP như đấu hạng. Không đổi điểm hạng và không vào bảng xếp hạng.', short: 'Thắng thêm 50 XP' },
};
export const ENDLESS_STEPS = [{ from: 1, to: 5, level: 'EASY' }, { from: 6, to: 11, level: 'MEDIUM' }, { from: 12, to: 19, level: 'HARD' }, { from: 20, to: null, level: 'EXPERT' }] as const;
