let offset = 0; // giờ máy chủ trừ giờ máy người chơi

// Lấy giờ máy chủ từ đầu mục Date của mỗi phản hồi, vì đồng hồ trên máy người chơi có thể sai.
export function syncClock(date: string | null) { const at = date ? Date.parse(date) : NaN; if (!Number.isNaN(at) && Math.abs(at - Date.now() - offset) > 1500) offset = at - Date.now(); }
export const serverNow = () => Date.now() + offset;
